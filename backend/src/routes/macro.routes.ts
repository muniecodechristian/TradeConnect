import { Router } from 'express';
import { macroController } from '../controllers/MacroController';

const router = Router();

router.get('/overview', (req, res, next) => macroController.getOverview(req, res, next));
router.get('/rates', (req, res, next) => macroController.getRates(req, res, next));
router.get('/calendar', (req, res, next) => macroController.getCalendar(req, res, next));

export default router;
