import { ConsumeMessage } from 'amqplib';
import { rabbitMQClient, RABBITMQ_TOPOLOGY } from '../RabbitMQClient';
import { analyzeTradeUseCase } from '../../../config/container';
import { logger } from '../../web/middlewares/logger';
import { retryWithLog } from '../../../utils/retryWithLog';

export interface AiAnalysisJobEvent {
  tradeId: string;
  userId: string;
  requestedAt: string;
}

export class AiAnalysisConsumer {
  public async start(): Promise<void> {
    const channel = rabbitMQClient.getConsumerChannel();
    if (!channel) {
      logger.warn('[CONSUMER:AI] RabbitMQ consumer channel not available.');
      return;
    }

    const queue = RABBITMQ_TOPOLOGY.QUEUES.AI_ANALYSIS;

    logger.info(`[CONSUMER:AI] Starting consumer on queue "${queue}"...`);

    await channel.consume(
      queue,
      async (msg: ConsumeMessage | null) => {
        if (!msg) return;

        const messageId = msg.properties.messageId || 'unknown';

        try {
          const payload = JSON.parse(msg.content.toString('utf-8')) as AiAnalysisJobEvent;
          logger.info(`[CONSUMER:AI] Processing AI analysis for trade ${payload.tradeId} (User: ${payload.userId})`);

          // Execute AI analysis using retryWithLog with exponential backoff
          await retryWithLog(
            async () => {
              await analyzeTradeUseCase.execute({
                tradeId: payload.tradeId,
                userId: payload.userId,
              });
            },
            {
              taskName: `AiAnalysis:trade:${payload.tradeId}`,
              maxAttempts: 3,
              initialDelayMs: 1000,
              maxDelayMs: 8000,
              context: { tradeId: payload.tradeId, userId: payload.userId },
              retryIf: (err) => {
                // Abort immediately on InsufficientCreditsError or 4xx errors
                if (typeof err === 'object' && err !== null) {
                  const errorObj = err as Record<string, unknown>;
                  if (errorObj.name === 'InsufficientCreditsError' || errorObj.name === 'TradeNotFoundError') {
                    return false;
                  }
                }
                return true;
              },
            },
          );

          channel.ack(msg);
          logger.info(`[CONSUMER:AI] AI analysis completed & ACKed for trade ${payload.tradeId} [Msg: ${messageId}]`);
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : String(error);
          logger.error(`[CONSUMER:AI:FAILED] Permanent failure for message [ID: ${messageId}]. Routing to DLQ. Error: ${errMsg}`);
          // Send to DLQ without requeuing
          channel.nack(msg, false, false);
        }
      },
      { noAck: false },
    );
  }
}

export const aiAnalysisConsumer = new AiAnalysisConsumer();

