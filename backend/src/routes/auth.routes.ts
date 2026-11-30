import { Router } from 'express';
import { authController } from '../controllers/AuthController';
import { authMiddleware, syncClerkProfileMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.get('/me', syncClerkProfileMiddleware, (req, res, next) => authController.me(req, res, next));
router.post('/webhook-secret', authMiddleware, (req, res, next) =>
  authController.rotateWebhookSecret(req, res, next));

export default router;
