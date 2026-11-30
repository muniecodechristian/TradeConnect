import { Router } from 'express';
import { portfolioController } from '../controllers/PortfolioController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);
router.get('/', (req, res, next) => portfolioController.list(req, res, next));
router.post('/', (req, res, next) => portfolioController.create(req, res, next));

export default router;
