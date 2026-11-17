import { NextFunction, Request, Response } from 'express';
import { recordMetaTraderTradeUseCase, userRepository } from '../../../config/container';
import { MetaTraderWebhookPayload } from '../../../application/ports/input/RecordMetaTraderTradeInputPort';
import {
  decryptWebhookSecret,
  verifyWebhookSignature,
} from '../security/webhookCrypto';
import { redisCacheService } from '../../redis/RedisCacheService';
import { rabbitMQEventBus } from '../../messaging/RabbitMQEventBus';
import { RABBITMQ_TOPOLOGY } from '../../messaging/RabbitMQClient';

const WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS = 5 * 60;
const WEBHOOK_NONCE_TTL_SECONDS = 10 * 60;

function firstValue(...values: unknown[]): unknown {
  return values.find((value) => value !== undefined && value !== null && value !== '');
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') throw new Error(`${field} must be a string.`);
  return value;
}

function optionalScalar(value: unknown, field: string): string | number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error(`${field} must be a string or number.`);
  }
  return value;
}

function numberValue(value: unknown, field: string, fallback: number): number {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new Error(`${field} must be a number.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${field} must be a finite number.`);
  return parsed;
}

function parseTradePayload(userId: string, body: Record<string, unknown>): MetaTraderWebhookPayload {
  const entry = optionalString(firstValue(body.entry, body.action), 'entry');
  const ticket = optionalScalar(firstValue(body.ticket, body.orderId, body.deal), 'ticket');
  const typeValue = firstValue(body.type, body.cmd, body.side);
  if (typeValue !== undefined && typeof typeValue !== 'string' && typeof typeValue !== 'number') {
    throw new Error('type must be a string or number.');
  }

  return {
    userId,
    entry: entry ?? 'OUT',
    ticket,
    symbol: optionalString(body.symbol, 'symbol') ?? 'EURUSD',
    type: typeValue ?? 'BUY',
    openPrice: numberValue(
      firstValue(body.openPrice, body.entryPrice, body.price),
      'openPrice',
      0,
    ),
    closePrice: body.closePrice === undefined
      ? undefined
      : numberValue(body.closePrice, 'closePrice', 0),
    volume: numberValue(firstValue(body.volume, body.lots), 'volume', 0.1),
    profit: numberValue(body.profit, 'profit', 0),
    commission: numberValue(body.commission, 'commission', 0),
    swap: numberValue(body.swap, 'swap', 0),
    openTime: optionalScalar(firstValue(body.openTime, body.timeOpen), 'openTime'),
    closeTime: optionalScalar(firstValue(body.closeTime, body.timeClose), 'closeTime'),
    comment: optionalString(firstValue(body.comment, body.notes), 'comment'),
    setup: optionalString(body.setup, 'setup') ?? 'MetaTrader 4/5 EA Webhook',
  };
}

export class WebhookController {
  public async handleMetaTrader(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
      const timestamp = req.get('x-tradeconnect-timestamp') ?? '';
      const nonce = req.get('x-tradeconnect-nonce') ?? '';
      const signature = req.get('x-tradeconnect-signature') ?? '';
      const rawBody = req.body;

      if (
        !userId
        || !/^\d{10,11}$/.test(timestamp)
        || !/^[a-f\d]{32,64}$/i.test(nonce)
        || !Buffer.isBuffer(rawBody)
      ) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid webhook credentials.' });
        return;
      }

      const timestampSeconds = Number(timestamp);
      if (Math.abs(Math.floor(Date.now() / 1000) - timestampSeconds) > WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid webhook credentials.' });
        return;
      }

      const encryptedSecret = await userRepository.getWebhookSecret(userId);
      if (!encryptedSecret) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid webhook credentials.' });
        return;
      }

      const webhookSecret = decryptWebhookSecret(encryptedSecret);
      if (!verifyWebhookSignature(webhookSecret, timestamp, nonce, rawBody, signature)) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid webhook credentials.' });
        return;
      }

      // Redis O(1) Distributed Nonce Deduplication
      const redisNonceKey = `webhook:nonce:${userId}:${nonce}`;
      const isUniqueInRedis = await redisCacheService.setIfNotExists(
        redisNonceKey,
        '1',
        WEBHOOK_NONCE_TTL_SECONDS,
      );
      if (!isUniqueInRedis) {
        res.status(401).json({ error: 'Unauthorized', message: 'Replay detected (nonce already processed).' });
        return;
      }

      const nonceClaimed = await userRepository.claimWebhookNonce(
        userId,
        nonce,
        new Date(Date.now() + WEBHOOK_NONCE_TTL_SECONDS * 1000),
      );
      if (!nonceClaimed) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid webhook credentials.' });
        return;
      }

      let payload: MetaTraderWebhookPayload;
      try {
        const parsedBody: unknown = JSON.parse(rawBody.toString('utf8'));
        if (typeof parsedBody !== 'object' || parsedBody === null || Array.isArray(parsedBody)) {
          throw new Error('Webhook payload must be a JSON object.');
        }
        payload = parseTradePayload(userId, parsedBody as Record<string, unknown>);
      } catch {
        res.status(400).json({
          error: 'Bad Request',
          message: 'Webhook payload is invalid. Check that the signed JSON contains valid trade fields.',
        });
        return;
      }

      const trade = await recordMetaTraderTradeUseCase.execute(payload);

      if (!trade) {
        res.status(200).json({
          message: 'Webhook received. Position opening event ignored (only entry="OUT" is processed).',
        });
        return;
      }

      // Asynchronously publish trade event to RabbitMQ for portfolio recalculation and analytics
      void rabbitMQEventBus.publish(RABBITMQ_TOPOLOGY.ROUTING_KEYS.TRADE_WEBHOOK, {
        tradeId: trade.id,
        userId: trade.userId,
        symbol: trade.symbol,
        source: trade.source,
        netPnL: trade.netPnL.value,
        recordedAt: new Date().toISOString(),
      });

      res.status(201).json({
        message: 'MetaTrader trade position recorded successfully with Net PnL calculation.',
        trade: trade.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  }
}

export const webhookController = new WebhookController();
