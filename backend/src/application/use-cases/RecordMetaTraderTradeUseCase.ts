import { MetaTraderWebhookPayload, RecordMetaTraderTradeInputPort } from '../ports/input/RecordMetaTraderTradeInputPort';
import { TradeRepositoryPort } from '../ports/output/TradeRepositoryPort';
import { EventBusPort } from '../ports/output/EventBusPort';
import { TradeAggregate, TradeSide } from '../../domain/aggregates/TradeAggregate';
import { NetPnL } from '../../domain/value-objects/NetPnL';
import { UserNotes } from '../../domain/value-objects/UserNotes';

export class RecordMetaTraderTradeUseCase implements RecordMetaTraderTradeInputPort {
  constructor(
    private readonly tradeRepository: TradeRepositoryPort,
    private readonly eventBus?: EventBusPort,
  ) {}

  public async execute(payload: MetaTraderWebhookPayload): Promise<TradeAggregate | null> {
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

    const trade = new TradeAggregate({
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
