import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { tradeAssistantService } from '../../../config/container';
import { guestAssistantPreviewEnabled } from '../../../config/env';
import { TradeAssistantController } from '../controllers/TradeAssistantController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();
const assistantController = new TradeAssistantController(tradeAssistantService);

const assistantLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Trop de demandes à l’assistant. Réessayez dans quelques minutes.',
  },
});

const guestAssistantLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Désolé, la limite de test est atteinte. Réessayez dans quelques minutes.',
  },
});

const localGuestPreviewOnly: RequestHandler = (req, res, next) => {
  const remoteAddress = req.socket.remoteAddress;
  const isLoopback = remoteAddress === '127.0.0.1'
    || remoteAddress === '::1'
    || remoteAddress === '::ffff:127.0.0.1';

  if (!guestAssistantPreviewEnabled || process.env.NODE_ENV === 'production' || !isLoopback) {
    res.status(404).json({ message: 'Cette prévisualisation est disponible uniquement en local.' });
    return;
  }

  next();
};

router.post('/stream', assistantLimiter, authMiddleware, (req, res, next) => {
  void assistantController.stream(req, res, next);
});

router.post('/guest-stream', localGuestPreviewOnly, guestAssistantLimiter, (req, res, next) => {
  void assistantController.streamGuest(req, res, next);
});

export default router;
