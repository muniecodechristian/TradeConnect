import { TradeSide, TradeSource, TradeType } from '../models/TradeRecord';
import { TradingEmotion } from '../models/UserNotes';

export interface RecordTradeInput {
  userId: string;
  portfolioId?: string;
  accountName?: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  plannedEntryPrice?: number;
  exitPrice?: number;
  quantity: number;
  contractSize?: number;
  stopLoss?: number;
  takeProfit?: number;
  strategy?: string;
  tradeType?: TradeType;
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
