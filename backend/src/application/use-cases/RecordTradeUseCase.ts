import { RecordTradeCommand, RecordTradeInputPort } from '../ports/input/RecordTradeInputPort';
import { TradeRepositoryPort } from '../ports/output/TradeRepositoryPort';
import { EventBusPort } from '../ports/output/EventBusPort';
import { TradeAggregate } from '../../domain/aggregates/TradeAggregate';
import { NetPnL } from '../../domain/value-objects/NetPnL';
import { UserNotes } from '../../domain/value-objects/UserNotes';

export class RecordTradeUseCase implements RecordTradeInputPort {
  constructor(
    private readonly tradeRepository: TradeRepositoryPort,
    private readonly eventBus?: EventBusPort,
  ) {}

  public async execute(command: RecordTradeCommand): Promise<TradeAggregate> {
    const netPnL = new NetPnL(
      command.profit ?? 0,
      command.commission ?? 0,
      command.swap ?? 0,
    );

    const userNotes = new UserNotes({
      emotion: command.emotion,
      followedPlan: command.followedPlan,
      notes: command.notes,
      setup: command.setup,
      timeframe: command.timeframe,
    });

    const trade = new TradeAggregate({
      userId: command.userId,
      portfolioId: command.portfolioId,
      symbol: command.symbol,
      side: command.side,
      entryPrice: command.entryPrice,
      exitPrice: command.exitPrice,
      quantity: command.quantity,
      netPnL,
      userNotes,
      openedAt: command.openedAt || new Date(),
      closedAt: command.closedAt,
      source: command.source || 'manual',
    });

    const savedTrade = await this.tradeRepository.save(trade);

    if (this.eventBus) {
      void this.eventBus.publish('trade.recorded', {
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
