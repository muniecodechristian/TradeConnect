import { TradeRecord } from '../models/TradeRecord';
import { UserAccount } from '../models/UserAccount';
import { AiAnalysis } from '../models/AiAnalysis';

export interface AiCoachingProvider {
  analyzeTrade(trade: TradeRecord, user: UserAccount): Promise<AiAnalysis>;
}
