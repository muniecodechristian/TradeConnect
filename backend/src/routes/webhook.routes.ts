import { Router } from 'express';
import { webhookController } from '../controllers/WebhookController';

const router = Router();

router.post('/metatrader', (req, res, next) => webhookController.handleMetaTrader(req, res, next));

export default router;
