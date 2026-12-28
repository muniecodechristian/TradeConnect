import { Router } from 'express';
import { BacktestController } from '../controllers/BacktestController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { BacktestService } from '../services/backtest.service';

const router = Router();
const controller = new BacktestController(new BacktestService());

router.use(authMiddleware);
router.get('/sessions', controller.list);
router.post('/sessions', controller.create);
router.get('/sessions/:id', controller.get);
router.delete('/sessions/:id', controller.remove);
router.post('/sessions/:id/step', controller.step);
router.post('/sessions/:id/orders', controller.placeOrder);
router.post('/sessions/:id/complete', controller.complete);

export default router;
