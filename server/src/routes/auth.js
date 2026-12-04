import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { config } from '../config.js';
import { ILLINOIS_EMAIL } from '../lib/constants.js';
import { sendVerificationEmail, mailConfigured } from '../lib/mailer.js';
import { setSessionCookie, clearSessionCookie, requireAuth } from '../middleware/auth.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Wait a few minutes and try again.' } });

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

async function issueVerification(user) {
  const token = crypto.randomBytes(32).toString('hex');
  user.verifyTokenHash = sha256(token);
  user.verifyExpires = new Date(Date.now() + config.verifyTtlHours * 3600 * 1000);
  await user.save();
  const link = `${config.clientUrl}/verify?token=${token}`;
  await sendVerificationEmail(user, link);
  // In development without SMTP, hand the link back so the sign-up flow can be tested.
  return !config.isProd && !mailConfigured ? link : undefined;
}

router.post('/signup', limiter, async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const errors = {};
  if (!name) errors.name = 'Add your name.';
  if (!ILLINOIS_EMAIL.test(email)) errors.email = 'Use your @illinois.edu email address.';
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Check the highlighted fields.', fields: errors });

  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'An account with that email already exists. Log in instead.', fields: { email: 'Already registered.' } });
  }
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  const devVerifyUrl = await issueVerification(user);
  setSessionCookie(res, user);
  res.status(201).json({ user: user.toSelf(), devVerifyUrl });
});

router.post('/verify', limiter, async (req, res) => {
  const token = String(req.body.token || '');
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ error: 'That verification link is not valid.' });
  const user = await User.findOne({ verifyTokenHash: sha256(token) });
  if (!user) return res.status(400).json({ error: 'That verification link is not valid or was already used.' });
  if (user.verifyExpires < new Date()) {
    return res.status(400).json({ error: 'That verification link has expired. Log in and send a new one.', code: 'EXPIRED' });
  }
  user.verified = true;
  user.verifyTokenHash = undefined;
  user.verifyExpires = undefined;
  await user.save();
  setSessionCookie(res, user);
  res.json({ user: user.toSelf() });
});

router.post('/resend', limiter, requireAuth, async (req, res) => {
  if (req.user.verified) return res.json({ ok: true, alreadyVerified: true });
  const devVerifyUrl = await issueVerification(req.user);
  res.json({ ok: true, devVerifyUrl });
});

router.post('/login', limiter, async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email, isSample: false });
  // Compare against a dummy hash when the user is missing, so timing doesn't reveal which emails exist.
  const ok = await bcrypt.compare(password, user?.passwordHash || '$2a$12$C6UzMDM.H6dfI/f/IKcEeO6VbT1y2Q6s6m9Zr8bYbJbS1q8Xb7nO.');
  if (!user || !ok) return res.status(401).json({ error: 'Email or password is incorrect.' });
  setSessionCookie(res, user);
  res.json({ user: user.toSelf() });
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user ? req.user.toSelf() : null });
});

export default router;
