import { TradeAggregate, TradeSide, TradeSource } from '../../../domain/aggregates/TradeAggregate';
import { TradingEmotion } from '../../../domain/value-objects/UserNotes';

export interface RecordTradeCommand {
  userId: string;
  portfolioId?: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  profit?: number;
  commission?: number;
  swap?: number;
  emotion?: TradingEmotion | null;
  followedPlan?: boolean | null;
  notes?: string;
  setup?: string;
  timeframe?: string;
  openedAt?: Date;
  closedAt?: Date;
  source?: TradeSource;
}

export interface RecordTradeInputPort {
  execute(command: RecordTradeCommand): Promise<TradeAggregate>;
}
