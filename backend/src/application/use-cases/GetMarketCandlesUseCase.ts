import { CandleRepositoryPort } from '../ports/output/CandleRepositoryPort';
import {
  MARKET_TIMEFRAMES,
  MarketCandle,
  MarketCandleRange,
  MarketDataProviderPort,
  MarketTimeframe,
} from '../ports/output/MarketDataProviderPort';

const timeframeSeconds: Record<MarketTimeframe, number> = {
  '1m': 60,
  '5m': 5 * 60,
  '15m': 15 * 60,
  '1h': 60 * 60,
  '4h': 4 * 60 * 60,
  '1d': 24 * 60 * 60,
};

export const MAX_MARKET_CANDLES_PER_REQUEST = 100_000;

export class MarketCandleRangeTooLargeError extends Error {
  public readonly status = 413;

  constructor() {
    super(`A candle request cannot exceed ${MAX_MARKET_CANDLES_PER_REQUEST} candles.`);
    this.name = 'MarketCandleRangeTooLargeError';
  }
}

export interface GetMarketCandlesInput {
  symbol: string;
  timeframe: MarketTimeframe;
  from: number;
  to: number;
}

export class GetMarketCandlesUseCase {
  constructor(
    private readonly candleRepository: CandleRepositoryPort,
    private readonly marketDataProvider: MarketDataProviderPort,
    private readonly now: () => number = Date.now,
  ) {}

  public async execute(input: GetMarketCandlesInput): Promise<MarketCandle[]> {
    const interval = timeframeSeconds[input.timeframe];
    const from = Math.ceil(input.from / interval) * interval;
    const requestedTo = Math.floor(input.to / interval) * interval;
    const lastClosedCandle = Math.floor(this.now() / (interval * 1000)) * interval - interval;
    const to = Math.min(requestedTo, lastClosedCandle);

    if (from > to) return [];

    const count = Math.floor((to - from) / interval) + 1;
    if (count > MAX_MARKET_CANDLES_PER_REQUEST) {
      throw new MarketCandleRangeTooLargeError();
    }

    const range: MarketCandleRange = {
      symbol: input.symbol,
      timeframe: input.timeframe,
      from,
      to,
    };
    const cachedCandles = await this.candleRepository.findRange(range);
    const candlesByTime = new Map(cachedCandles.map((candle) => [candle.time, candle]));
    let cursor = from;

    while (cursor <= to) {
      if (candlesByTime.has(cursor)) {
        cursor += interval;
        continue;
      }

      const missingFrom = cursor;
      while (cursor <= to && !candlesByTime.has(cursor)) cursor += interval;
      const missingCandles = await this.marketDataProvider.getCandles({
        ...range,
        from: missingFrom,
        to: cursor - interval,
      });

      const missingTimes = new Set<number>();
      for (let time = missingFrom; time < cursor; time += interval) {
        missingTimes.add(time);
      }

      const validCandles = missingCandles.filter((candle) => (
        candle.symbol === range.symbol
        && candle.timeframe === range.timeframe
        && missingTimes.has(candle.time)
      ));
      await this.candleRepository.upsertMany(validCandles);
      for (const candle of validCandles) candlesByTime.set(candle.time, candle);
    }

    return [...candlesByTime.values()]
      .filter((candle) => candle.time >= from && candle.time <= to)
      .sort((left, right) => left.time - right.time);
  }
}
