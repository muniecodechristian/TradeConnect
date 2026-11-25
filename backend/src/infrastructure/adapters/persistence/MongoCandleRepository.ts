import { CandleRepositoryPort } from '../../../application/ports/output/CandleRepositoryPort';
import { MarketCandle, MarketCandleRange } from '../../../application/ports/output/MarketDataProviderPort';
import { CandleModel } from '../../../models/Candle';

export class MongoCandleRepository implements CandleRepositoryPort {
  public async findRange(range: MarketCandleRange): Promise<MarketCandle[]> {
    const docs = await CandleModel.find({
      symbol: range.symbol,
      timeframe: range.timeframe,
      time: { $gte: range.from, $lte: range.to },
      provider: { $in: ['binance', 'finnhub'] },
    })
      .sort({ time: 1 })
      .lean()
      .exec();

    return docs.map((doc) => ({
      symbol: doc.symbol,
      timeframe: doc.timeframe,
      provider: doc.provider,
      time: doc.time,
      open: doc.open,
      high: doc.high,
      low: doc.low,
      close: doc.close,
      volume: doc.volume,
    }));
  }

  public async upsertMany(candles: MarketCandle[]): Promise<void> {
    if (candles.length === 0) return;

    await CandleModel.bulkWrite(
      candles.map((candle) => ({
        updateOne: {
          filter: {
            symbol: candle.symbol,
            timeframe: candle.timeframe,
            time: candle.time,
          },
          update: { $set: candle },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }
}
