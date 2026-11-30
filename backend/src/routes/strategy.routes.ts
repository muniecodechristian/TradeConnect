import { Router } from 'express';
import { strategyController } from '../controllers/StrategyController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);
router.get('/', (req, res, next) => strategyController.list(req, res, next));
router.post('/', (req, res, next) => strategyController.create(req, res, next));

export default router;
