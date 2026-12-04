import crypto from 'node:crypto';

const isProd = process.env.NODE_ENV === 'production';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProd) throw new Error('JWT_SECRET must be set in production');
  // Development only: a random secret means everyone is logged out when the server restarts.
  jwtSecret = crypto.randomBytes(48).toString('hex');
  console.warn('[config] JWT_SECRET is not set; using a random one for this run.');
}

export const config = {
  isProd,
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/moveout',
  // Atlas connection strings often name no database; this keeps every environment on "moveout".
  mongoDb: process.env.MONGODB_DB || 'moveout',
  jwtSecret,
  jwtTtlSeconds: 2 * 60 * 60, // short-lived session, renewed while the user is active
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  geminiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.1-flash-lite',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'MoveOut <no-reply@moveout.local>',
  },
  newAccountDailyMessageLimit: 40,
  reportHideThreshold: 3,
  // Accounts that can open the admin page: comma-separated emails in ADMIN_EMAILS (server/.env).
  adminEmails: (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean),
};
