import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/error.middleware';
import apiRouter from './routes';
import { AppError } from './utils/AppError';

/**
 * Builds the Express application. Kept separate from server.ts so the app can
 * be imported by tests without starting a listener or connecting to MongoDB.
 */
export function createApp(): Express {
  const app = express();

  // Security headers (helmet sets sensible defaults incl. X-Frame-Options,
  // X-Content-Type-Options, HSTS in production, etc.)
  app.use(helmet());

  // CORS policy:
  // - Requests with no Origin header (curl, server-to-server) are always allowed.
  // - In development/test any origin is reflected: the app is often served
  //   behind sandbox/preview proxies whose hostnames are dynamic (e.g.
  //   https://5173-xxxx.e2b.app), and the Vite dev proxy forwards the browser's
  //   Origin header through to the API on same-origin /api calls.
  // - In production a strict allow-list (CORS_ORIGIN) is enforced. Requests
  //   from non-listed origins are processed normally but receive NO CORS
  //   headers, so browsers refuse to expose the response cross-origin —
  //   without breaking same-origin traffic that merely carries an Origin
  //   header (e.g. proxied deployments).
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (!env.isProduction) {
          callback(null, true);
          return;
        }
        const allowed =
          env.corsOrigins.includes('*') || env.corsOrigins.includes(origin);
        callback(null, allowed);
      },
      credentials: true,
    }),
  );

  // Body parsing with a small limit to reduce abuse surface.
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  // Remove framework fingerprint.
  app.disable('x-powered-by');

  // API routes under /api.
  app.use('/api', apiRouter);

  // Unknown API routes -> 404 envelope; unknown non-API routes too.
  app.use((req, _res, next) => {
    next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
  });

  // Central error handler (must be registered last).
  app.use(errorHandler);

  return app;
}
