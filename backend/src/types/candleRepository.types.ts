import { MarketCandle, MarketCandleRange } from './marketDataProvider.types';

export interface CandleRepository {
  findRange(range: MarketCandleRange): Promise<MarketCandle[]>;
  upsertMany(candles: MarketCandle[]): Promise<void>;
}
