export const MARKET_TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1d'] as const;

export type MarketTimeframe = typeof MARKET_TIMEFRAMES[number];

export interface MarketCandle {
  symbol: string;
  timeframe: MarketTimeframe;
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketCandleRange {
  symbol: string;
  timeframe: MarketTimeframe;
  from: number;
  to: number;
}

export interface MarketDataProviderPort {
  getCandles(range: MarketCandleRange): Promise<MarketCandle[]>;
}
