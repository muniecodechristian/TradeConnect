import app from './app';
import { connectToDatabase } from './config/database';
import { env, hasClerkConfiguration } from './config/env';
import { redisManager } from './infrastructure/redis/redisClient';
import { rabbitMQClient } from './infrastructure/messaging/RabbitMQClient';
import { tradeIngestionConsumer } from './infrastructure/messaging/consumers/TradeIngestionConsumer';
import { aiAnalysisConsumer } from './infrastructure/messaging/consumers/AiAnalysisConsumer';
import { logger } from './infrastructure/web/middlewares/logger';

async function startServer(): Promise<void> {
  // 1. Primary Database
  if (hasClerkConfiguration) {
    await connectToDatabase();
  }

  // 2. Redis Connection Check
  const redisHealthy = await redisManager.ping();
  if (redisHealthy) {
    logger.info('[INIT] Redis distributed cache & rate-limiter connected successfully.');
  } else {
    logger.warn('[INIT] Redis is offline. Running in degraded cache mode (in-memory rate limiting).');
  }

  // 3. RabbitMQ Event Bus & Consumer Workers
  try {
    await rabbitMQClient.connect();
    if (rabbitMQClient.isReady()) {
      await tradeIngestionConsumer.start();
      await aiAnalysisConsumer.start();
      logger.info('[INIT] RabbitMQ queues, dead-letter exchanges and consumers initialized.');
    }
  } catch (err) {
    logger.warn('[INIT] RabbitMQ initialization failed. Async event processing in fallback mode:', err);
  }

  // 4. Start HTTP Server
  const server = app.listen(env.port, () => {
    logger.info(`TradeConnect API listening on port ${env.port}`);
  });

  // 5. Senior Graceful Shutdown
  const gracefulShutdown = async (signal: string) => {
    logger.info(`[SHUTDOWN] Received ${signal}. Closing server resources gracefully...`);

    server.close(async () => {
      logger.info('[SHUTDOWN] HTTP server closed.');
      await rabbitMQClient.shutdown();
      await redisManager.shutdown();
      process.exit(0);
    });

    // Force exit after timeout if shutdown hangs
    setTimeout(() => {
      logger.error('[SHUTDOWN:TIMEOUT] Forcefully terminating process after 10s timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
}

startServer().catch((error: unknown) => {
  logger.error('Failed to start the TradeConnect API:', error);
  process.exitCode = 1;
});
