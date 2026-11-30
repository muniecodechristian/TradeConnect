import { MetaTraderWebhookPayload } from '../types/recordMetaTraderTrade.input';
import { TradeRepository } from '../types/tradeRepository.types';
import { EventBus } from '../types/eventBus.types';
import { TradeRecord, TradeSide } from '../models/TradeRecord';
import { NetPnL } from '../models/NetPnL';
import { UserNotes } from '../models/UserNotes';

export class RecordMetaTraderTradeService {
  constructor(
    private readonly tradeRepository: TradeRepository,
    private readonly eventBus?: EventBus,
  ) {}

  public async record(payload: MetaTraderWebhookPayload): Promise<TradeRecord | null> {
    // Only process position closing events as per PRD specifications (entry: "OUT")
    if (payload.entry && payload.entry.toUpperCase() !== 'OUT') {
      return null;
    }

    const side: TradeSide =
      typeof payload.type === 'string' && payload.type.toUpperCase().includes('SELL')
        ? 'sell'
        : typeof payload.type === 'number' && payload.type === 1
        ? 'sell'
        : 'buy';

    const netPnL = new NetPnL(
      payload.profit ?? 0,
      payload.commission ?? 0,
      payload.swap ?? 0,
    );

    const userNotes = new UserNotes({
      notes: payload.comment || `MT Webhook Trade #${payload.ticket || ''}`.trim(),
      setup: payload.setup || 'MetaTrader Auto-Sync',
      emotion: 'calm',
      followedPlan: true,
    });

    const openedAt = payload.openTime
      ? typeof payload.openTime === 'number'
        ? new Date(payload.openTime * 1000)
        : new Date(payload.openTime)
      : new Date();

    const closedAt = payload.closeTime
      ? typeof payload.closeTime === 'number'
        ? new Date(payload.closeTime * 1000)
        : new Date(payload.closeTime)
      : new Date();

    const trade = new TradeRecord({
      userId: payload.userId,
      symbol: payload.symbol,
      side,
      entryPrice: payload.openPrice ?? 0,
      exitPrice: payload.closePrice,
      quantity: payload.volume ?? 1,
      netPnL,
      userNotes,
      openedAt,
      closedAt,
      source: 'webhook',
    });

    const savedTrade = await this.tradeRepository.save(trade);

    if (this.eventBus) {
      void this.eventBus.publish('trade.webhook', {
        tradeId: savedTrade.id,
        userId: savedTrade.userId,
        symbol: savedTrade.symbol,
        source: savedTrade.source,
        netPnL: savedTrade.netPnL.value,
        recordedAt: new Date().toISOString(),
      });
    }

    return savedTrade;
  }
}
