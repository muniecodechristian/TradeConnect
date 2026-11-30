import { TradeRecord } from '../models/TradeRecord';
import { AiAnalysis } from '../models/AiAnalysis';

export interface TradeFilterCriteria {
  userId: string;
  portfolioId?: string;
  symbol?: string;
  emotion?: string;
  source?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  skip?: number;
}

export interface TradeRepository {
  save(trade: TradeRecord): Promise<TradeRecord>;
  findById(id: string): Promise<TradeRecord | null>;
  findByUserId(criteria: TradeFilterCriteria): Promise<{ trades: TradeRecord[]; total: number }>;
  update(trade: TradeRecord): Promise<TradeRecord>;
  delete(id: string, userId: string): Promise<boolean>;
  saveAiAnalysis(tradeId: string, analysis: AiAnalysis): Promise<TradeRecord>;
}
