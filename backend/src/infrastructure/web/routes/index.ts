import { Router } from 'express';
import authRoutes from './auth.routes';
import tradeRoutes from './trade.routes';
import macroRoutes from './macro.routes';
import webhookRoutes from './webhook.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/trades', tradeRoutes);
router.use('/macro', macroRoutes);
router.use('/webhooks', webhookRoutes);

export default router;
