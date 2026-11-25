import assert from 'node:assert/strict';
import test from 'node:test';
import { CandleRepositoryPort } from '../src/application/ports/output/CandleRepositoryPort';
import {
  MarketCandle,
  MarketCandleRange,
  MarketDataProviderPort,
} from '../src/application/ports/output/MarketDataProviderPort';
import { GetMarketCandlesUseCase } from '../src/application/use-cases/GetMarketCandlesUseCase';
import { BinanceMarketDataAdapter } from '../src/infrastructure/adapters/external-apis/BinanceMarketDataAdapter';
import { FinnhubMarketDataAdapter } from '../src/infrastructure/adapters/external-apis/FinnhubMarketDataAdapter';

class MemoryCandleRepository implements CandleRepositoryPort {
  public readonly saved: MarketCandle[] = [];

  constructor(private readonly candles: MarketCandle[] = []) {}

  public async findRange(range: MarketCandleRange): Promise<MarketCandle[]> {
    return this.candles.filter((candle) => (
      candle.symbol === range.symbol
      && candle.timeframe === range.timeframe
      && candle.time >= range.from
      && candle.time <= range.to
    ));
  }

  public async upsertMany(candles: MarketCandle[]): Promise<void> {
    this.saved.push(...candles);
    this.candles.push(...candles);
  }
}

class RecordingMarketProvider implements MarketDataProviderPort {
  public readonly requests: MarketCandleRange[] = [];

  public async getCandles(range: MarketCandleRange): Promise<MarketCandle[]> {
    this.requests.push(range);
    const candles: MarketCandle[] = [];
    for (let time = range.from; time <= range.to; time += 60) {
      candles.push({
        symbol: range.symbol,
        timeframe: range.timeframe,
        provider: 'binance',
        time,
        open: 1,
        high: 2,
        low: 0.5,
        close: 1.5,
        volume: 10,
      });
    }
    return candles;
  }
}

test('the market candle use case fetches and caches only missing closed candles', async () => {
  const from = 1_704_067_200;
  const cached: MarketCandle = {
    symbol: 'BTCUSDT',
    timeframe: '1m',
    provider: 'binance',
    time: from + 60,
    open: 1,
    high: 2,
    low: 0.5,
    close: 1.5,
    volume: 10,
  };
  const repository = new MemoryCandleRepository([cached]);
  const provider = new RecordingMarketProvider();
  const useCase = new GetMarketCandlesUseCase(repository, provider, () => (from + 600) * 1000);

  const candles = await useCase.execute({
    symbol: 'BTCUSDT',
    timeframe: '1m',
    from,
    to: from + 180,
  });

  assert.deepEqual(candles.map((candle) => candle.time), [from, from + 60, from + 120, from + 180]);
  assert.deepEqual(provider.requests, [
    { symbol: 'BTCUSDT', timeframe: '1m', from, to: from },
    { symbol: 'BTCUSDT', timeframe: '1m', from: from + 120, to: from + 180 },
  ]);
  assert.equal(repository.saved.length, 3);
});

test('the Binance adapter paginates, normalizes timestamps, sorts and deduplicates candles', async () => {
  const requestedStarts: number[] = [];
  const adapter = new BinanceMarketDataAdapter(async (input) => {
    const url = new URL(String(input));
    const startTime = Number(url.searchParams.get('startTime'));
    requestedStarts.push(startTime);
    const first = startTime / 60_000;
    const last = first === 0 ? 999 : 1001;
    const rows = Array.from({ length: last - first + 1 }, (_, index) => {
      const time = (first + index) * 60_000;
      return [time, '10', '12', '9', '11', '5'];
    }).reverse();
    if (first === 1000) rows.push([999 * 60_000, '10', '12', '9', '11', '5']);
    return new Response(JSON.stringify(rows), { status: 200 });
  });

  const candles = await adapter.getCandles({
    symbol: 'BTCUSDT',
    timeframe: '1m',
    from: 0,
    to: 1001 * 60,
  });

  assert.deepEqual(requestedStarts, [0, 1000 * 60_000]);
  assert.equal(candles.length, 1002);
  assert.equal(candles[0].time, 0);
  assert.equal(candles.at(-1)?.time, 1001 * 60);
  assert.equal(candles[1000].open, 10);
  assert.equal(candles[0].provider, 'binance');
});

test('the Binance adapter fails instead of returning synthetic candles when fallback is enabled', async () => {
  const previousFallbackSetting = process.env.ENABLE_MARKET_FALLBACK;
  process.env.ENABLE_MARKET_FALLBACK = 'true';
  const adapter = new BinanceMarketDataAdapter(async () => (
    new Response('Invalid symbol', { status: 400 })
  ));

  try {
    await assert.rejects(
      adapter.getCandles({
        symbol: 'BTCUSDT',
        timeframe: '1h',
        from: 1_704_067_200,
        to: 1_704_070_800,
      }),
      /Binance request failed: Binance returned HTTP 400/,
    );
  } finally {
    if (previousFallbackSetting === undefined) {
      delete process.env.ENABLE_MARKET_FALLBACK;
    } else {
      process.env.ENABLE_MARKET_FALLBACK = previousFallbackSetting;
    }
  }
});

test('Finnhub maps FX symbols and returns real hourly candles', async () => {
  let requestedUrl: URL | undefined;
  const adapter = new FinnhubMarketDataAdapter('test-token', async (input) => {
    requestedUrl = new URL(String(input));
    return new Response(JSON.stringify({
      s: 'ok',
      t: [1_704_067_200],
      o: [1.1],
      h: [1.2],
      l: [1.05],
      c: [1.15],
      v: [0],
    }), { status: 200 });
  });

  const candles = await adapter.getCandles({
    symbol: 'EURUSD',
    timeframe: '1h',
    from: 1_704_067_200,
    to: 1_704_067_200,
  });

  assert.equal(requestedUrl?.pathname, '/api/v1/forex/candle');
  assert.equal(requestedUrl?.searchParams.get('symbol'), 'OANDA:EUR_USD');
  assert.equal(requestedUrl?.searchParams.get('resolution'), '60');
  assert.equal(requestedUrl?.searchParams.get('token'), 'test-token');
  assert.deepEqual(candles, [{
    symbol: 'EURUSD',
    timeframe: '1h',
    provider: 'finnhub',
    time: 1_704_067_200,
    open: 1.1,
    high: 1.2,
    low: 1.05,
    close: 1.15,
    volume: 0,
  }]);
});

test('Finnhub aggregates four hourly candles into one four-hour candle', async () => {
  const from = 1_704_067_200;
  const adapter = new FinnhubMarketDataAdapter('test-token', async (input) => {
    const url = new URL(String(input));
    assert.equal(url.searchParams.get('resolution'), '60');
    assert.equal(url.searchParams.get('to'), String(from + 3 * 60 * 60));
    return new Response(JSON.stringify({
      s: 'ok',
      t: [from, from + 3600, from + 7200, from + 10_800],
      o: [1, 1.1, 1.2, 1.15],
      h: [1.15, 1.25, 1.3, 1.2],
      l: [0.95, 1.05, 1.1, 1.08],
      c: [1.1, 1.2, 1.15, 1.18],
      v: [10, 20, 15, 5],
    }), { status: 200 });
  });

  const candles = await adapter.getCandles({
    symbol: 'XAUUSD',
    timeframe: '4h',
    from,
    to: from,
  });

  assert.deepEqual(candles, [{
    symbol: 'XAUUSD',
    timeframe: '4h',
    provider: 'finnhub',
    time: from,
    open: 1,
    high: 1.3,
    low: 0.95,
    close: 1.18,
    volume: 50,
  }]);
});

test('Finnhub returns a configuration error when the API key is missing', async () => {
  const adapter = new FinnhubMarketDataAdapter('', async () => {
    throw new Error('The request must not be sent.');
  });

  await assert.rejects(
    adapter.getCandles({
      symbol: 'XAUUSD',
      timeframe: '1h',
      from: 1_704_067_200,
      to: 1_704_067_200,
    }),
    /Configure FINNHUB_API_KEY/,
  );
});
