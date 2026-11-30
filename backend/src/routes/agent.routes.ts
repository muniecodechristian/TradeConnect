import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { guestAssistantPreviewEnabled } from '../config/env';
import { AgentController } from '../controllers/AgentController';
import { agentService } from '../services/agent.service';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();
const controller = new AgentController(agentService);

const agentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Trop de requêtes à l’agent. Réessayez dans quelques minutes.',
  },
});

const localAgentTestOnly: RequestHandler = (req, res, next) => {
  const remoteAddress = req.socket.remoteAddress;
  const isLoopback = remoteAddress === '127.0.0.1'
    || remoteAddress === '::1'
    || remoteAddress === '::ffff:127.0.0.1';

  if (!guestAssistantPreviewEnabled || process.env.NODE_ENV === 'production' || !isLoopback) {
    res.status(404).json({ message: 'Ce test est disponible uniquement en local.' });
    return;
  }

  next();
};

if (process.env.NODE_ENV !== 'production') {
  router.post('/test-tool', localAgentTestOnly, agentLimiter, (req, res, next) => {
    void controller.testTool(req, res, next);
  });
  router.post('/test', localAgentTestOnly, agentLimiter, (req, res, next) => {
    void controller.test(req, res, next);
  });
}

router.use(authMiddleware, agentLimiter);
router.post('/chat', (req, res, next) => {
  void controller.chat(req, res, next);
});

export default router;
