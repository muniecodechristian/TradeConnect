import { RecordTradeInput } from '../types/recordTrade.input';
import { TradeRepository } from '../types/tradeRepository.types';
import { EventBus } from '../types/eventBus.types';
import { TradeRecord } from '../models/TradeRecord';
import { NetPnL } from '../models/NetPnL';
import { UserNotes } from '../models/UserNotes';
import { calculateTradeMetrics } from '../utils/tradeCalculations';

export class RecordTradeService {
  constructor(
    private readonly tradeRepository: TradeRepository,
    private readonly eventBus?: EventBus,
  ) {}

  public async create(command: RecordTradeInput): Promise<TradeRecord> {
    const metrics = calculateTradeMetrics(command);
    const netPnL = new NetPnL(
      metrics.profit ?? command.profit ?? 0,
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

    const trade = new TradeRecord({
      userId: command.userId,
      portfolioId: command.portfolioId,
      accountName: command.accountName,
      symbol: command.symbol,
      side: command.side,
      entryPrice: command.entryPrice,
      plannedEntryPrice: command.plannedEntryPrice,
      exitPrice: command.exitPrice,
      quantity: command.quantity,
      contractSize: command.contractSize,
      stopLoss: command.stopLoss,
      takeProfit: command.takeProfit,
      riskRewardRatio: metrics.riskRewardRatio,
      slippage: metrics.slippage,
      strategy: command.strategy,
      tradeType: command.tradeType,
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
