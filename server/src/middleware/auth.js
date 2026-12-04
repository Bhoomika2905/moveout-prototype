import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models/User.js';

export const COOKIE = 'moveout_session';

export function setSessionCookie(res, user) {
  const token = jwt.sign({ sub: String(user._id) }, config.jwtSecret, { expiresIn: config.jwtTtlSeconds });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: config.jwtTtlSeconds * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', secure: config.isProd, path: '/' });
}

// Reads the session cookie if present and attaches req.user. Never rejects.
// Renews the cookie once it is past half its lifetime, so active users stay signed in.
export async function loadUser(req, res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub);
    if (user && !user.isSample) {
      req.user = user;
      const age = Date.now() / 1000 - payload.iat;
      if (age > config.jwtTtlSeconds / 2) setSessionCookie(res, user);
    }
  } catch {
    clearSessionCookie(res);
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Log in to do that.' });
  next();
}

// Admin-only routes answer 404 to everyone else, so the admin API isn't advertised.
export function requireAdmin(req, res, next) {
  if (!req.user?.isAdmin) return res.status(404).json({ error: 'Not found.' });
  next();
}

// Kept as a separate name so routes that post or message read clearly; any signed-in .edu account may do both.
export const requireVerified = requireAuth;
