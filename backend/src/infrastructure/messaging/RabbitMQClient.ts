import amqp, { Channel, ChannelModel } from 'amqplib';
import { env } from '../../config/env';
import { logger } from '../web/middlewares/logger';
import { retryWithLog } from '../../utils/retryWithLog';

export const RABBITMQ_TOPOLOGY = {
  EXCHANGES: {
    EVENTS: 'tradeconnect.events',
    DLX: 'tradeconnect.dlx',
  },
  QUEUES: {
    DLQ: 'tradeconnect.dlq',
    TRADES_INGESTION: 'tradeconnect.trades.ingestion',
    AI_ANALYSIS: 'tradeconnect.ai.analysis',
    MARKET_SYNC: 'tradeconnect.market.sync',
    NOTIFICATIONS: 'tradeconnect.notifications',
  },
  ROUTING_KEYS: {
    TRADE_RECORDED: 'trade.recorded',
    TRADE_WEBHOOK: 'trade.webhook',
    AI_REQUESTED: 'ai.analysis.requested',
    MARKET_SYNC: 'market.sync',
    NOTIFICATION: 'notification.send',
    DLQ_PREFIX: 'dlq.#',
  },
} as const;

export class RabbitMQClient {
  private static instance: RabbitMQClient;
  private connection: ChannelModel | null = null;
  private publisherChannel: Channel | null = null;
  private consumerChannel: Channel | null = null;
  private isConnecting = false;
  private isConnected = false;

  private constructor() {}

  public static getInstance(): RabbitMQClient {
    if (!RabbitMQClient.instance) {
      RabbitMQClient.instance = new RabbitMQClient();
    }
    return RabbitMQClient.instance;
  }

  public isReady(): boolean {
    return this.isConnected && this.connection !== null;
  }

  public async connect(): Promise<void> {
    if (this.isConnected || this.isConnecting) return;
    this.isConnecting = true;

    try {
      await retryWithLog(
        async () => {
          logger.info('[RABBITMQ] Connecting to broker at ' + env.rabbitMqUrl.replace(/:\/\/.*@/, '://***@'));
          this.connection = await amqp.connect(env.rabbitMqUrl);

          this.connection.on('error', (err) => {
            logger.error('[RABBITMQ:CONN_ERROR] Connection error:', err);
            this.handleDisconnect();
          });

          this.connection.on('close', () => {
            logger.warn('[RABBITMQ:CONN_CLOSED] Connection was closed.');
            this.handleDisconnect();
          });

          this.publisherChannel = await this.connection.createChannel();
          this.consumerChannel = await this.connection.createChannel();

          // Set prefetch for fair distribution among workers
          await this.consumerChannel.prefetch(5);

          await this.setupTopology();

          this.isConnected = true;
          this.isConnecting = false;
          logger.info('[RABBITMQ] Topology initialized and channels ready.');
        },
        {
          taskName: 'RabbitMQ:InitialConnect',
          maxAttempts: 5,
          initialDelayMs: 1000,
          maxDelayMs: 10000,
        },
      );
    } catch (err) {
      this.isConnecting = false;
      this.isConnected = false;
      logger.warn('[RABBITMQ:CONNECT_FAILED] RabbitMQ is currently unreachable. Operating in degraded mode:', err);
    }
  }

  /**
   * Declare exchanges, queues, DLX, DLQ, and bindings in a senior, production-ready topology.
   */
  private async setupTopology(): Promise<void> {
    if (!this.publisherChannel) return;

    const channel = this.publisherChannel;

    // 1. Declare Main Topic Exchange & Dead-Letter Direct Exchange
    await channel.assertExchange(RABBITMQ_TOPOLOGY.EXCHANGES.EVENTS, 'topic', { durable: true });
    await channel.assertExchange(RABBITMQ_TOPOLOGY.EXCHANGES.DLX, 'direct', { durable: true });

    // 2. Declare Dead Letter Queue (DLQ)
    await channel.assertQueue(RABBITMQ_TOPOLOGY.QUEUES.DLQ, {
      durable: true,
      arguments: {
        'x-queue-type': 'classic',
      },
    });
    await channel.bindQueue(RABBITMQ_TOPOLOGY.QUEUES.DLQ, RABBITMQ_TOPOLOGY.EXCHANGES.DLX, 'dlq.trade.ingestion');
    await channel.bindQueue(RABBITMQ_TOPOLOGY.QUEUES.DLQ, RABBITMQ_TOPOLOGY.EXCHANGES.DLX, 'dlq.ai.analysis');
    await channel.bindQueue(RABBITMQ_TOPOLOGY.QUEUES.DLQ, RABBITMQ_TOPOLOGY.EXCHANGES.DLX, 'dlq.market.sync');
    await channel.bindQueue(RABBITMQ_TOPOLOGY.QUEUES.DLQ, RABBITMQ_TOPOLOGY.EXCHANGES.DLX, 'dlq.notifications');

    // 3. Trade Ingestion Queue (with DLX routing)
    await channel.assertQueue(RABBITMQ_TOPOLOGY.QUEUES.TRADES_INGESTION, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RABBITMQ_TOPOLOGY.EXCHANGES.DLX,
        'x-dead-letter-routing-key': 'dlq.trade.ingestion',
      },
    });
    await channel.bindQueue(
      RABBITMQ_TOPOLOGY.QUEUES.TRADES_INGESTION,
      RABBITMQ_TOPOLOGY.EXCHANGES.EVENTS,
      'trade.#',
    );

    // 4. AI Coaching Analysis Queue (with DLX routing)
    await channel.assertQueue(RABBITMQ_TOPOLOGY.QUEUES.AI_ANALYSIS, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RABBITMQ_TOPOLOGY.EXCHANGES.DLX,
        'x-dead-letter-routing-key': 'dlq.ai.analysis',
      },
    });
    await channel.bindQueue(
      RABBITMQ_TOPOLOGY.QUEUES.AI_ANALYSIS,
      RABBITMQ_TOPOLOGY.EXCHANGES.EVENTS,
      'ai.analysis.#',
    );

    // 5. Market Candle Sync Queue
    await channel.assertQueue(RABBITMQ_TOPOLOGY.QUEUES.MARKET_SYNC, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RABBITMQ_TOPOLOGY.EXCHANGES.DLX,
        'x-dead-letter-routing-key': 'dlq.market.sync',
      },
    });
    await channel.bindQueue(
      RABBITMQ_TOPOLOGY.QUEUES.MARKET_SYNC,
      RABBITMQ_TOPOLOGY.EXCHANGES.EVENTS,
      'market.sync.#',
    );

    // 6. User Notifications Queue
    await channel.assertQueue(RABBITMQ_TOPOLOGY.QUEUES.NOTIFICATIONS, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RABBITMQ_TOPOLOGY.EXCHANGES.DLX,
        'x-dead-letter-routing-key': 'dlq.notifications',
      },
    });
    await channel.bindQueue(
      RABBITMQ_TOPOLOGY.QUEUES.NOTIFICATIONS,
      RABBITMQ_TOPOLOGY.EXCHANGES.EVENTS,
      'notification.#',
    );
  }

  public getPublisherChannel(): Channel | null {
    return this.publisherChannel;
  }

  public getConsumerChannel(): Channel | null {
    return this.consumerChannel;
  }

  private handleDisconnect(): void {
    this.isConnected = false;
    this.connection = null;
    this.publisherChannel = null;
    this.consumerChannel = null;

    if (!this.isConnecting) {
      logger.info('[RABBITMQ] Attempting reconnection in 5s...');
      setTimeout(() => {
        void this.connect();
      }, 5000);
    }
  }

  public async shutdown(): Promise<void> {
    try {
      if (this.publisherChannel) await this.publisherChannel.close();
      if (this.consumerChannel) await this.consumerChannel.close();
      if (this.connection) await this.connection.close();
      logger.info('[RABBITMQ] Gracefully disconnected.');
    } catch (err) {
      logger.warn('[RABBITMQ] Error during shutdown:', err);
    }
  }
}

export const rabbitMQClient = RabbitMQClient.getInstance();

