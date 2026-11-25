import { Schema, model } from 'mongoose';
import {
  MARKET_DATA_PROVIDERS,
  MARKET_TIMEFRAMES,
  MarketCandle,
} from '../application/ports/output/MarketDataProviderPort';

const candleSchema = new Schema<MarketCandle>(
  {
    symbol: { type: String, required: true, uppercase: true, trim: true },
    timeframe: { type: String, required: true, enum: MARKET_TIMEFRAMES },
    time: { type: Number, required: true, min: 0 },
    open: { type: Number, required: true },
    high: { type: Number, required: true },
    low: { type: Number, required: true },
    close: { type: Number, required: true },
    volume: { type: Number, required: true, min: 0 },
    provider: { type: String, required: true, enum: MARKET_DATA_PROVIDERS },
  },
  { versionKey: false, collection: 'candles' },
);

candleSchema.index({ symbol: 1, timeframe: 1, time: 1 }, { unique: true });

export const CandleModel = model<MarketCandle>('Candle', candleSchema);
