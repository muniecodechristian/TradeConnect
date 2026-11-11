import { Router } from 'express';
import { marketController } from '../../../config/container';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);
router.get('/candles', (req, res, next) => marketController.getCandles(req, res, next));

export default router;
