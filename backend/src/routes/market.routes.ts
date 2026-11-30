import { Router } from 'express';
import { marketController } from '../config/dependencies';

const router = Router();

router.get('/candles', (req, res, next) => marketController.getCandles(req, res, next));

export default router;
