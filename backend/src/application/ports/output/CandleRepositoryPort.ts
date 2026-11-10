import { MarketCandle, MarketCandleRange } from './MarketDataProviderPort';

export interface CandleRepositoryPort {
  findRange(range: MarketCandleRange): Promise<MarketCandle[]>;
  upsertMany(candles: MarketCandle[]): Promise<void>;
}
