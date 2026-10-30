import { TradeAggregate } from '../../../domain/aggregates/TradeAggregate';
import { UserAggregate } from '../../../domain/aggregates/UserAggregate';
import { AiAnalysis } from '../../../domain/value-objects/AiAnalysis';

export interface AiCoachingPort {
  analyzeTrade(trade: TradeAggregate, user: UserAggregate): Promise<AiAnalysis>;
}
