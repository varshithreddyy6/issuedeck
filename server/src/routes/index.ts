import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { databaseState } from '../config/database';
import { env } from '../config/env';
import authRoutes from './auth.routes';
import commentRoutes from './comment.routes';
import issueRoutes from './issue.routes';
import statsRoutes from './stats.routes';
import userRoutes from './user.routes';

const apiRouter = Router();

/** General API rate limit — generous for normal usage, protective against abuse. */
const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  // Automated tests make many requests quickly; skip limiting in test env.
  skip: () => env.isTest,
  message: {
    status: 'error',
    error: { message: 'Too many requests, please try again later', code: 'TOO_MANY_REQUESTS' },
  },
});

/** Health check — unauthenticated, unthrottled, no rate limit. */
apiRouter.get('/health', (_req, res) => {
  const db = databaseState();
  res.status(db.connected ? 200 : 503).json({
    status: db.connected ? 'success' : 'error',
    data: {
      service: 'issuedeck-api',
      version: '1.0.0',
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      database: {
        connected: db.connected,
        name: db.name ?? null,
      },
      timestamp: new Date().toISOString(),
    },
  });
});

apiRouter.use(apiLimiter);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/issues', issueRoutes);
apiRouter.use('/comments', commentRoutes);
apiRouter.use('/stats', statsRoutes);

export default apiRouter;
