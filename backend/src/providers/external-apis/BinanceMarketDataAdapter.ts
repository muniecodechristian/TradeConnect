import {
  MarketCandle,
  MarketCandleRange,
  MarketDataProvider,
  MarketTimeframe,
} from '../../types/marketDataProvider.types';
import { redisCacheService } from '../../services/cache/RedisCacheService';
import { retryWithLog } from '../../utils/retryWithLog';

const BINANCE_KLINES_URLS = [
  'https://api.binance.com/api/v3/klines',
  'https://api1.binance.com/api/v3/klines',
  'https://api2.binance.com/api/v3/klines',
  'https://data-api.binance.vision/api/v3/klines',
];
const BINANCE_PAGE_LIMIT = 1000;
const timeframeMilliseconds: Record<MarketTimeframe, number> = {
  '1m': 60_000,
  '5m': 5 * 60_000,
  '15m': 15 * 60_000,
  '1h': 60 * 60_000,
  '4h': 4 * 60 * 60_000,
  '1d': 24 * 60 * 60_000,
};

const MARKET_DATA_CACHE_VERSION = 'v2';

export class MarketDataProviderError extends Error {
  constructor(message: string, public readonly status = 503) {
    super(message);
    this.name = 'MarketDataProviderError';
  }
}

export class BinanceMarketDataAdapter implements MarketDataProvider {
  constructor(private readonly request: typeof fetch = globalThis.fetch) {}

  public async getCandles(range: MarketCandleRange): Promise<MarketCandle[]> {
    const cacheKey = `candles:${MARKET_DATA_CACHE_VERSION}:${range.symbol}:${range.timeframe}:${range.from}:${range.to}`;

    // 1. Check Redis Cache First (5 minutes TTL for real-time market data)
    const cachedCandles = await redisCacheService.get<MarketCandle[]>(cacheKey);
    if (cachedCandles && Array.isArray(cachedCandles)) {
      return cachedCandles;
    }

    const intervalMilliseconds = timeframeMilliseconds[range.timeframe];
    const fromMilliseconds = range.from * 1000;
    const toMilliseconds = range.to * 1000;
    const candles = new Map<number, MarketCandle>();

    for (
      let pageStart = fromMilliseconds;
      pageStart <= toMilliseconds;
    ) {
      const pageEnd = Math.min(
        toMilliseconds,
        pageStart + intervalMilliseconds * (BINANCE_PAGE_LIMIT - 1),
      );
      let payload: unknown;
      let lastError: unknown;

      for (const endpoint of BINANCE_KLINES_URLS) {
        const url = new URL(endpoint);
        url.searchParams.set('symbol', range.symbol);
        url.searchParams.set('interval', range.timeframe);
        url.searchParams.set('startTime', String(pageStart));
        url.searchParams.set('endTime', String(pageEnd));
        url.searchParams.set('limit', String(BINANCE_PAGE_LIMIT));

        try {
          payload = await retryWithLog(
            async () => {
              const response = await this.request(url, { signal: AbortSignal.timeout(15_000) });
              if (!response.ok) {
                throw new MarketDataProviderError(`Binance returned HTTP ${response.status}.`, response.status);
              }
              return await response.json();
            },
            {
              taskName: `Binance:fetchKlines:${range.symbol}:${range.timeframe}`,
              maxAttempts: 2,
              initialDelayMs: 250,
              context: { symbol: range.symbol, timeframe: range.timeframe, pageStart, endpoint },
            },
          );
          lastError = undefined;
          break;
        } catch (error) {
          lastError = error;
        }
      }

      if (lastError !== undefined) {
        const detail = lastError instanceof Error ? lastError.message : 'Unknown network error.';
        throw new MarketDataProviderError(`Binance request failed: ${detail}`);
      }

      if (!Array.isArray(payload)) {
        throw new MarketDataProviderError('Binance returned an invalid candle response.');
      }

      for (const row of payload) {
        if (!Array.isArray(row) || row.length < 6) {
          throw new MarketDataProviderError('Binance returned a malformed candle.');
        }

        const timeMilliseconds = Number(row[0]);
        const values = row.slice(1, 6).map(Number);
        if (
          !Number.isSafeInteger(timeMilliseconds)
          || !values.every(Number.isFinite)
          || values[4] < 0
        ) {
          throw new MarketDataProviderError('Binance returned non-numeric candle values.');
        }

        const [open, high, low, close, volume] = values;
        const time = Math.floor(timeMilliseconds / 1000);
        if (timeMilliseconds < fromMilliseconds || timeMilliseconds > toMilliseconds) continue;

        candles.set(time, {
          symbol: range.symbol,
          timeframe: range.timeframe,
          provider: 'binance',
          time,
          open,
          high,
          low,
          close,
          volume,
        });
      }

      if (pageEnd >= toMilliseconds) break;
      pageStart = pageEnd + intervalMilliseconds;
    }

    const result = [...candles.values()].sort((left, right) => left.time - right.time);

    // Cache in Redis (5 minutes = 300s)
    if (result.length > 0) {
      await redisCacheService.set(cacheKey, result, 300);
    }

    return result;
  }
}
