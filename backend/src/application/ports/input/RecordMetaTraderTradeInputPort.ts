import { TradeAggregate } from '../../../domain/aggregates/TradeAggregate';

export interface MetaTraderWebhookPayload {
  userId: string;
  entry?: string; // e.g. "OUT"
  ticket?: number | string;
  symbol: string;
  type?: string | number; // "BUY" | "SELL" | 0 | 1
  openPrice?: number;
  closePrice?: number;
  volume?: number; // lots
  profit: number;
  commission?: number;
  swap?: number;
  openTime?: string | number;
  closeTime?: string | number;
  comment?: string;
  setup?: string;
}

export interface RecordMetaTraderTradeInputPort {
  execute(payload: MetaTraderWebhookPayload): Promise<TradeAggregate | null>;
}
