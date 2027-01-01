import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getBetterAuthBundle } from './config/auth';
import { env } from './config/env';
import routes from './routes/index';
import { errorHandler } from './middlewares/errorHandler';
import { requestLogger } from './middlewares/logger';
import { apiLimiter } from './middlewares/rateLimiter';
import { rabbitMQClient } from './messaging/RabbitMQClient';

const app = express();

// Trust first reverse proxy (Render/Vercel/Nginx) so rate limiting & secure cookies use real client IP/protocol.
app.set('trust proxy', 1);

// Security middlewares
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  }),
);

// Mount Better Auth handler BEFORE express.json() so it reads the raw request body stream.
// Custom TradeConnect endpoints (/api/auth/me, /api/auth/webhook-secret) pass through to Express routes.
const CUSTOM_AUTH_PATHS = new Set(['/api/auth/me', '/api/auth/webhook-secret']);
app.all('/api/auth/*', (req, res, next) => {
  const pathOnly = req.originalUrl.split('?')[0];
  if (CUSTOM_AUTH_PATHS.has(pathOnly)) {
    next();
    return;
  }

  void getBetterAuthBundle()
    .then(({ handler }) => handler(req, res))
    .catch(next);
});

app.use(
  '/api/webhooks/metatrader',
  express.raw({ type: 'application/json', limit: '64kb' }),
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging & Rate Limiting
app.use(requestLogger);
app.use('/api', apiLimiter);

// Health check endpoint
app.get('/api/health', async (_req, res) => {
  const rabbitHealthy = rabbitMQClient.isReady();

  res.status(200).json({
    status: 'ok',
    service: 'TradeConnect API',
    version: '1.0.0',
    architecture: 'Express MVC (routes/controllers/services/models)',
    services: {
      redis: 'disabled',
      rabbitmq: rabbitHealthy ? 'connected' : 'disconnected',
    },
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api', routes);

// Centralized error handler
app.use(errorHandler);

export default app;
