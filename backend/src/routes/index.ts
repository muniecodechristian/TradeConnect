import { Router } from 'express';
import assistantRoutes from './assistant.routes';
import authRoutes from './auth.routes';
import agentRoutes from './agent.routes';
import macroRoutes from './macro.routes';
import marketRoutes from './market.routes';
import portfolioRoutes from './portfolio.routes';
import strategyRoutes from './strategy.routes';
import tradeRoutes from './trade.routes';
import webhookRoutes from './webhook.routes';
import backtestRoutes from './backtest.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/trades', tradeRoutes);
router.use('/macro', macroRoutes);
router.use('/assistant', assistantRoutes);
router.use('/market', marketRoutes);
router.use('/portfolios', portfolioRoutes);
router.use('/strategies', strategyRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/agent', agentRoutes);
router.use('/backtest', backtestRoutes);

export default router;
