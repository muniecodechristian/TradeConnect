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
});
