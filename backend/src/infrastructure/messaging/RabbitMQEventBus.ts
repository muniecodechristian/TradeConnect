import { randomUUID } from 'crypto';
import { Options } from 'amqplib';
import { rabbitMQClient, RABBITMQ_TOPOLOGY } from './RabbitMQClient';
import { logger } from '../web/middlewares/logger';
import { retryWithLog } from '../../utils/retryWithLog';
import { EventBusPort } from '../../application/ports/output/EventBusPort';

export class RabbitMQEventBus implements EventBusPort {
  /**
   * Publish a strongly-typed event message to the RabbitMQ events topic exchange.
   */
  public async publish<T>(
    routingKey: string,
    payload: T,
    options: Options.Publish = {},
  ): Promise<boolean> {
    if (!rabbitMQClient.isReady()) {
      logger.warn(`[EVENT_BUS:UNAVAILABLE] RabbitMQ not ready. Skipping message on "${routingKey}".`);
      return false;
    }

    const channel = rabbitMQClient.getPublisherChannel();
    if (!channel) {
      logger.warn(`[EVENT_BUS:NO_CHANNEL] Publisher channel unavailable.`);
      return false;
    }

    const messageBuffer = Buffer.from(JSON.stringify(payload));
    const messageId = options.messageId || randomUUID();

    const publishOptions: Options.Publish = {
      persistent: true,
      contentType: 'application/json',
      contentEncoding: 'utf-8',
      messageId,
      timestamp: Date.now(),
      ...options,
    };

    return await retryWithLog(
      async () => {
        const published = channel.publish(
          RABBITMQ_TOPOLOGY.EXCHANGES.EVENTS,
          routingKey,
          messageBuffer,
          publishOptions,
        );

        if (!published) {
          throw new Error(`Buffer full when publishing event "${routingKey}" [ID: ${messageId}]`);
        }

        logger.info(`[EVENT_BUS:PUBLISHED] Event "${routingKey}" [ID: ${messageId}] emitted.`);
        return true;
      },
      {
        taskName: `RabbitMQ:publish:${routingKey}`,
        maxAttempts: 3,
        initialDelayMs: 200,
        context: { routingKey, messageId },
      },
    );
  }
}

export const rabbitMQEventBus = new RabbitMQEventBus();
