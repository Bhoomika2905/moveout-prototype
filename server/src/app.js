import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { config } from './config.js';
import { loadUser } from './middleware/auth.js';
import { CLIENT_DIST } from './paths.js';
import authRoutes from './routes/auth.js';
import listingRoutes from './routes/listings.js';
import conversationRoutes from './routes/conversations.js';
import aiRoutes, { uploadRouter, photoRouter } from './routes/ai.js';
import safetyRoutes from './routes/safety.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: false, // the React build sets its own; uploaded images are same-origin
    crossOriginResourcePolicy: { policy: 'same-site' },
  }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Reject cross-site state-changing requests (cookies are SameSite=Lax, this is a second check).
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin && origin !== config.clientUrl && origin !== `${req.protocol}://${req.get('host')}`) {
      return res.status(403).json({ error: 'Cross-site request blocked.' });
    }
    next();
  });

  app.use('/api', loadUser);
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/listings', listingRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/uploads', uploadRouter);
  app.use('/api/ai', aiRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', safetyRoutes);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  app.use('/uploads', photoRouter);

  // In production the API also serves the built React app.
  if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST, { index: false }));
    app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
    if (err.status === 404) return res.status(404).json({ error: 'Not found.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on our side. Try again.' });
  });
  return app;
}
