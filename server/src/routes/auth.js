import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { EDU_EMAIL } from '../lib/constants.js';
import { setSessionCookie, clearSessionCookie } from '../middleware/auth.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Wait a few minutes and try again.' } });


router.post('/signup', limiter, async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const errors = {};
  if (!name) errors.name = 'Add your name.';
  if (!EDU_EMAIL.test(email)) errors.email = 'Use your student email address ending in .edu.';
  if (password.length < 8) errors.password = 'Use at least 8 characters.';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Check the highlighted fields.', fields: errors });

  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'An account with that email already exists. Log in instead.', fields: { email: 'Already registered.' } });
  }
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  setSessionCookie(res, user);
  res.status(201).json({ user: user.toSelf() });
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
