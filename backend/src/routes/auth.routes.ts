import { Router } from 'express';
import { authController } from '../controllers/AuthController';
import { requireAuth } from '../middlewares/authMiddleware';

const router = Router();

// All sign-in / sign-up / sign-out / session / OAuth routes are handled by Better Auth
// mounted before express.json() in app.ts. Only TradeConnect business auth routes live here.
router.get('/me', requireAuth, (req, res, next) => authController.me(req, res, next));
router.post('/webhook-secret', requireAuth, (req, res, next) =>
  authController.rotateWebhookSecret(req, res, next));

export default router;
