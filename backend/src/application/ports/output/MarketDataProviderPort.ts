export const MARKET_TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1d'] as const;

export type MarketTimeframe = typeof MARKET_TIMEFRAMES[number];

export const MARKET_DATA_PROVIDERS = ['binance', 'finnhub'] as const;

export type MarketDataProviderName = typeof MARKET_DATA_PROVIDERS[number];

export interface MarketCandle {
  symbol: string;
  timeframe: MarketTimeframe;
  provider: MarketDataProviderName;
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
