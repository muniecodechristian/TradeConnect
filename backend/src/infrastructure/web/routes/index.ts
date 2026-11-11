import { Router } from 'express';
import authRoutes from './auth.routes';
import tradeRoutes from './trade.routes';
import macroRoutes from './macro.routes';
import webhookRoutes from './webhook.routes';
import assistantRoutes from './assistant.routes';
import marketRoutes from './market.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/trades', tradeRoutes);
router.use('/macro', macroRoutes);
router.use('/assistant', assistantRoutes);
router.use('/market', marketRoutes);
router.use('/webhooks', webhookRoutes);

export default router;
