import { TradeAggregate } from '../../../domain/aggregates/TradeAggregate';
import { AiAnalysis } from '../../../domain/value-objects/AiAnalysis';

export interface TradeFilterCriteria {
  userId: string;
  symbol?: string;
  emotion?: string;
  source?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  skip?: number;
}

export interface TradeRepositoryPort {
  save(trade: TradeAggregate): Promise<TradeAggregate>;
  findById(id: string): Promise<TradeAggregate | null>;
  findByUserId(criteria: TradeFilterCriteria): Promise<{ trades: TradeAggregate[]; total: number }>;
  update(trade: TradeAggregate): Promise<TradeAggregate>;
  delete(id: string, userId: string): Promise<boolean>;
  saveAiAnalysis(tradeId: string, analysis: AiAnalysis): Promise<TradeAggregate>;
}
