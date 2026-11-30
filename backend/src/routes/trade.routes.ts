import { Router } from 'express';
import { tradeController } from '../controllers/TradeController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.use(authMiddleware);

router.get('/', (req, res, next) => tradeController.list(req, res, next));
router.post('/', (req, res, next) => tradeController.create(req, res, next));
router.get('/stats', (req, res, next) => tradeController.getStats(req, res, next));
router.get('/:id', (req, res, next) => tradeController.getById(req, res, next));
router.put('/:id', (req, res, next) => tradeController.update(req, res, next));
router.delete('/:id', (req, res, next) => tradeController.delete(req, res, next));
router.post('/:id/analyze', (req, res, next) => tradeController.analyze(req, res, next));

export default router;
