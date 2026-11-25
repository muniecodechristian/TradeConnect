import { env } from '../../../config/env';
import {
  MarketCandle,
  MarketCandleRange,
  MarketDataProviderPort,
  MarketTimeframe,
} from '../../../application/ports/output/MarketDataProviderPort';
import { retryWithLog } from '../../../utils/retryWithLog';

const FINNHUB_CANDLES_URL = 'https://finnhub.io/api/v1/forex/candle';
const FOUR_HOURS_SECONDS = 4 * 60 * 60;

const finnhubSymbols: Record<string, string> = {
  AUDUSD: 'OANDA:AUD_USD',
  EURUSD: 'OANDA:EUR_USD',
  GBPUSD: 'OANDA:GBP_USD',
  NZDUSD: 'OANDA:NZD_USD',
  USDCAD: 'OANDA:USD_CAD',
  USDCHF: 'OANDA:USD_CHF',
  USDJPY: 'OANDA:USD_JPY',
  XAGUSD: 'OANDA:XAG_USD',
  XAUUSD: 'OANDA:XAU_USD',
};

const resolutions: Partial<Record<MarketTimeframe, string>> = {
  '1m': '1',
  '5m': '5',
  '15m': '15',
  '1h': '60',
  '1d': 'D',
};

interface FinnhubCandleResponse {
  c?: unknown;
  h?: unknown;
  l?: unknown;
  o?: unknown;
  s?: unknown;
  t?: unknown;
  v?: unknown;
}

interface ValidFinnhubCandleResponse extends FinnhubCandleResponse {
  s: 'ok';
  t: number[];
  o: number[];
  h: number[];
  l: number[];
  c: number[];
  v?: number[];
}

export class FinnhubMarketDataError extends Error {
  constructor(message: string, public readonly status = 502) {
    super(message);
    this.name = 'FinnhubMarketDataError';
  }
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number' && Number.isFinite(item));
}

function isValidCandleResponse(value: FinnhubCandleResponse): value is ValidFinnhubCandleResponse {
  return value.s === 'ok'
    && Array.isArray(value.t)
    && isNumberArray(value.o)
    && isNumberArray(value.h)
    && isNumberArray(value.l)
    && isNumberArray(value.c)
    && value.t.length === value.o.length
    && value.t.length === value.h.length
    && value.t.length === value.l.length
    && value.t.length === value.c.length
    && (value.v === undefined || isNumberArray(value.v))
    && (!Array.isArray(value.v) || value.v.length === value.t.length);
}

function aggregateFourHourCandles(candles: MarketCandle[], range: MarketCandleRange): MarketCandle[] {
  const grouped = new Map<number, MarketCandle>();

  for (const candle of candles) {
    const bucket = Math.floor(candle.time / FOUR_HOURS_SECONDS) * FOUR_HOURS_SECONDS;
    if (bucket < range.from || bucket > range.to) continue;

    const existing = grouped.get(bucket);
    if (existing) {
      existing.high = Math.max(existing.high, candle.high);
      existing.low = Math.min(existing.low, candle.low);
      existing.close = candle.close;
      existing.volume += candle.volume;
    } else {
      grouped.set(bucket, { ...candle, timeframe: '4h', time: bucket });
    }
  }

  return [...grouped.values()].sort((left, right) => left.time - right.time);
}

export class FinnhubMarketDataAdapter implements MarketDataProviderPort {
  constructor(
    private readonly apiKey: string | undefined = env.finnhubApiKey,
    private readonly request: typeof fetch = globalThis.fetch,
  ) {}

  public supportsSymbol(symbol: string): boolean {
    return Object.prototype.hasOwnProperty.call(finnhubSymbols, symbol);
  }

  public async getCandles(range: MarketCandleRange): Promise<MarketCandle[]> {
    const instrument = finnhubSymbols[range.symbol];
    if (!instrument) {
      throw new FinnhubMarketDataError(`Finnhub does not support ${range.symbol}.`, 400);
    }
    if (!this.apiKey) {
      throw new FinnhubMarketDataError('Configure FINNHUB_API_KEY to load Forex and metals candles.', 503);
    }

    const resolution = range.timeframe === '4h' ? '60' : resolutions[range.timeframe];
    if (!resolution) {
      throw new FinnhubMarketDataError(`Finnhub does not support the ${range.timeframe} timeframe.`, 400);
    }

    const url = new URL(FINNHUB_CANDLES_URL);
    url.searchParams.set('symbol', instrument);
    url.searchParams.set('resolution', resolution);
    url.searchParams.set('from', String(range.from));
    url.searchParams.set(
      'to',
      String(range.timeframe === '4h' ? range.to + 3 * 60 * 60 : range.to),
    );
    url.searchParams.set('token', this.apiKey);

    let payload: unknown;
    try {
      payload = await retryWithLog(
        async () => {
          const response = await this.request(url, { signal: AbortSignal.timeout(15_000) });
          if (!response.ok) {
            throw new FinnhubMarketDataError(`Finnhub returned HTTP ${response.status}.`, response.status);
          }
          return await response.json();
        },
        {
          taskName: `Finnhub:fetchCandles:${range.symbol}:${range.timeframe}`,
          maxAttempts: 3,
          initialDelayMs: 300,
          context: { symbol: range.symbol, timeframe: range.timeframe },
        },
      );
    } catch (error) {
      if (error instanceof FinnhubMarketDataError) {
        throw error;
      }
      const detail = error instanceof Error ? error.message : 'Unknown network error.';
      throw new FinnhubMarketDataError(`Finnhub candle request failed: ${detail}`);
    }

    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
      throw new FinnhubMarketDataError('Finnhub returned an invalid candle response.');
    }
    const data = payload as FinnhubCandleResponse;
    if (data.s === 'no_data') return [];
    if (!isValidCandleResponse(data)) {
      throw new FinnhubMarketDataError('Finnhub returned malformed candle data.');
    }

    const candles = data.t.map((time, index) => {
      const open = data.o![index];
      const high = data.h![index];
      const low = data.l![index];
      const close = data.c![index];
      const volume = Array.isArray(data.v) ? data.v[index] : 0;
      if (
        !Number.isSafeInteger(time)
        || open <= 0
        || high <= 0
        || low <= 0
        || close <= 0
        || volume < 0
      ) {
        throw new FinnhubMarketDataError('Finnhub returned invalid candle values.');
      }

      return {
        symbol: range.symbol,
        timeframe: range.timeframe === '4h' ? '1h' as const : range.timeframe,
        provider: 'finnhub' as const,
        time,
        open,
        high,
        low,
        close,
        volume,
      };
    });

    return range.timeframe === '4h'
      ? aggregateFourHourCandles(candles, range)
      : candles;
  }
}

export class MarketDataProviderRouter implements MarketDataProviderPort {
  constructor(
    private readonly binance: MarketDataProviderPort,
    private readonly finnhub: FinnhubMarketDataAdapter,
  ) {}

  public getCandles(range: MarketCandleRange): Promise<MarketCandle[]> {
    return this.finnhub.supportsSymbol(range.symbol)
      ? this.finnhub.getCandles(range)
      : this.binance.getCandles(range);
  }
}
