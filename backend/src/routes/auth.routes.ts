import { Router } from 'express';
import { authController } from '../controllers/AuthController';
import { localAuthController } from '../controllers/LocalAuthController';
import { authMiddleware, syncClerkProfileMiddleware } from '../middlewares/authMiddleware';
import { authLimiter } from '../middlewares/rateLimiter';

const router = Router();

router.post('/register', authLimiter, (req, res, next) => localAuthController.register(req, res, next));
router.post('/login', authLimiter, (req, res, next) => localAuthController.login(req, res, next));
router.post('/logout', (req, res) => localAuthController.logout(req, res));
router.get('/me', syncClerkProfileMiddleware, (req, res, next) => authController.me(req, res, next));
router.post('/webhook-secret', authMiddleware, (req, res, next) =>
  authController.rotateWebhookSecret(req, res, next));

export default router;
