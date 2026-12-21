import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/auth.controller';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { loginSchema, registerSchema } from '../validators/auth.validators';

/**
 * Auth routes are rate limited more aggressively than the rest of the API
 * to slow down credential stuffing and brute-force attempts.
 */
const authLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  max: env.AUTH_RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  // Automated tests exercise auth heavily; skip limiting in the test env only.
  skip: () => env.isTest,
  message: {
    status: 'error',
    error: {
      message: 'Too many authentication attempts, please try again later',
      code: 'TOO_MANY_REQUESTS',
    },
  },
});

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.get('/me', requireAuth, authController.me);

export default router;
