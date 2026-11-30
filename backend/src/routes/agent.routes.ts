import { Router } from 'express';
import rateLimit from 'express-rate-limit';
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

if (process.env.NODE_ENV !== 'production') {
  router.post('/test-tool', agentLimiter, (req, res, next) => {
    void controller.testTool(req, res, next);
  });
}

router.use(authMiddleware, agentLimiter);
router.post('/chat', (req, res, next) => {
  void controller.chat(req, res, next);
});

export default router;
