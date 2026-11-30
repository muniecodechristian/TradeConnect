import { ConsumeMessage } from 'amqplib';
import { rabbitMQClient, RABBITMQ_TOPOLOGY } from '../RabbitMQClient';
import { redisCacheService } from '../../services/cache/RedisCacheService';
import { logger } from '../../middlewares/logger';
import { retryWithLog } from '../../utils/retryWithLog';

export interface TradeIngestionEvent {
  tradeId: string;
  userId: string;
  symbol: string;
  source: string;
  netPnL?: number;
  recordedAt: string;
}

export class TradeIngestionConsumer {
  public async start(): Promise<void> {
    const channel = rabbitMQClient.getConsumerChannel();
    if (!channel) {
      logger.warn('[CONSUMER:TRADE] RabbitMQ consumer channel not available.');
      return;
    }

    const queue = RABBITMQ_TOPOLOGY.QUEUES.TRADES_INGESTION;

    logger.info(`[CONSUMER:TRADE] Starting consumer on queue "${queue}"...`);

    await channel.consume(
      queue,
      async (msg: ConsumeMessage | null) => {
        if (!msg) return;

        const messageId = msg.properties.messageId || 'unknown';
        const routingKey = msg.fields.routingKey;

        try {
          const content = JSON.parse(msg.content.toString('utf-8')) as TradeIngestionEvent;
          logger.info(`[CONSUMER:TRADE] Processing message [ID: ${messageId}] (Key: ${routingKey}) for user ${content.userId}`);

          // Process trade ingestion with senior retry strategy
          await retryWithLog(
            async () => {
              // 1. Invalidate caches related to this user and symbol
              await redisCacheService.del(`portfolio:summary:${content.userId}`);
              await redisCacheService.del(`trades:recent:${content.userId}`);
              await redisCacheService.delPattern(`analytics:${content.userId}:*`);

              logger.info(`[CONSUMER:TRADE] Cache invalidated for user ${content.userId} and trade ${content.tradeId}`);
            },
            {
              taskName: `TradeConsumer:process:${content.tradeId}`,
              maxAttempts: 3,
              initialDelayMs: 300,
              context: { tradeId: content.tradeId, userId: content.userId },
            },
          );

          // Acknowledge upon successful processing
          channel.ack(msg);
          logger.info(`[CONSUMER:TRADE] Message [ID: ${messageId}] successfully ACKed.`);
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : String(error);
          logger.error(`[CONSUMER:TRADE:FATAL] Failed processing message [ID: ${messageId}]. Routing to DLQ. Error: ${errMsg}`);
          // Send to Dead Letter Queue (requeue: false)
          channel.nack(msg, false, false);
        }
      },
      { noAck: false }, // Manual ACK required for reliability
    );
  }
}

export const tradeIngestionConsumer = new TradeIngestionConsumer();

