import {
  MarketCandle,
  MarketCandleRange,
  MarketDataProviderPort,
  MarketTimeframe,
} from '../../../application/ports/output/MarketDataProviderPort';
import { redisCacheService } from '../../redis/RedisCacheService';
import { retryWithLog } from '../../../utils/retryWithLog';

const BINANCE_KLINES_URL = 'https://api.binance.com/api/v3/klines';
const BINANCE_PAGE_LIMIT = 1000;
const timeframeMilliseconds: Record<MarketTimeframe, number> = {
  '1m': 60_000,
  '5m': 5 * 60_000,
  '15m': 15 * 60_000,
  '1h': 60 * 60_000,
  '4h': 4 * 60 * 60_000,
  '1d': 24 * 60 * 60_000,
};

export class MarketDataProviderError extends Error {
  constructor(message: string, public readonly status = 502) {
    super(message);
    this.name = 'MarketDataProviderError';
  }
}

function buildFallbackCandles(range: MarketCandleRange): MarketCandle[] {
  const intervalMilliseconds = timeframeMilliseconds[range.timeframe];
  const candleCount = Math.max(24, Math.min(240, Math.ceil((range.to - range.from) / (intervalMilliseconds / 1000))));
  const candles: MarketCandle[] = [];

  let basePrice = 100;
  if (range.symbol.includes('BTC')) basePrice = 62000;
  if (range.symbol.includes('ETH')) basePrice = 3200;
  if (range.symbol.includes('SOL')) basePrice = 72;

  for (let index = 0; index < candleCount; index += 1) {
    const time = range.from + index * (intervalMilliseconds / 1000);
    const drift = Math.sin(index / 9) * (basePrice * 0.01);
    const open = basePrice + drift;
    const close = basePrice + Math.cos(index / 7) * (basePrice * 0.008) + index * 0.18;
    const high = Math.max(open, close) + basePrice * 0.004;
    const low = Math.min(open, close) - basePrice * 0.003;
    const volume = 1000 + ((index * 37) % 9000);

    candles.push({
      symbol: range.symbol,
      timeframe: range.timeframe,
      time,
      open,
      high,
      low,
      close,
      volume,
    });

    basePrice = close;
  }

  return candles;
}

export class BinanceMarketDataAdapter implements MarketDataProviderPort {
  constructor(private readonly request: typeof fetch = globalThis.fetch) {}

  public async getCandles(range: MarketCandleRange): Promise<MarketCandle[]> {
    const cacheKey = `candles:${range.symbol}:${range.timeframe}:${range.from}:${range.to}`;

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
      const url = new URL(BINANCE_KLINES_URL);
      url.searchParams.set('symbol', range.symbol);
      url.searchParams.set('interval', range.timeframe);
      url.searchParams.set('startTime', String(pageStart));
      url.searchParams.set('endTime', String(pageEnd));
      url.searchParams.set('limit', String(BINANCE_PAGE_LIMIT));

      let payload: unknown;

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
            maxAttempts: 3,
            initialDelayMs: 300,
            context: { symbol: range.symbol, timeframe: range.timeframe, pageStart },
          },
        );
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'Unknown network error.';
        if (process.env.ENABLE_MARKET_FALLBACK === 'true') {
          const fallbackCandles = buildFallbackCandles(range);
          await redisCacheService.set(cacheKey, fallbackCandles, 300);
          return fallbackCandles;
        }
        throw new MarketDataProviderError(`Binance request failed: ${detail}`);
      }

      if (!Array.isArray(payload)) {
        if (process.env.ENABLE_MARKET_FALLBACK === 'true') {
          const fallbackCandles = buildFallbackCandles(range);
          await redisCacheService.set(cacheKey, fallbackCandles, 300);
          return fallbackCandles;
        }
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
