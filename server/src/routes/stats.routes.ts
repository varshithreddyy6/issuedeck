import { Router } from 'express';
import * as statsController from '../controllers/stats.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.get('/dashboard', requireAuth, statsController.getDashboardStats);

export default router;
