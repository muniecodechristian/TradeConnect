import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { clerkMiddleware } from '@clerk/express';
import { env, hasClerkConfiguration } from './config/env';
import routes from './routes/index';
import { errorHandler } from './middlewares/errorHandler';
import { requestLogger } from './middlewares/logger';
import { apiLimiter } from './middlewares/rateLimiter';
import { rabbitMQClient } from './messaging/RabbitMQClient';

const app = express();

// Security middlewares
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  }),
);
if (env.authProvider === 'clerk' && hasClerkConfiguration) {
  app.use(clerkMiddleware({
    publishableKey: env.clerkPublishableKey,
    secretKey: env.clerkSecretKey,
    authorizedParties: [env.frontendUrl, ...env.clerkAuthorizedParties],
  }));
}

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
