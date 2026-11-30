import { Schema, model, Types } from 'mongoose';

export interface Portfolio {
  userId: Types.ObjectId;
  freePlanOwner?: Types.ObjectId;
  defaultPortfolioOwner?: Types.ObjectId;
  name: string;
  broker?: string;
  accountNumber?: string;
  accountType: 'Demo' | 'Live' | 'Prop Firm';
  platform: 'MT4' | 'MT5' | 'cTrader' | 'TradingView' | 'Manual';
  currency: string;
  baseCurrency?: string;
  market: 'Forex' | 'Indices' | 'Commodities' | 'Crypto';
  initialBalance: number;
  currentBalance: number;
  equity: number;
  availableMargin: number;
  usedMargin: number;
  leverage: number;
  profitTarget: number;
  maxDailyLoss: number;
  maxTotalDrawdown: number;
}

const portfolioSchema = new Schema<Portfolio>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    freePlanOwner: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    defaultPortfolioOwner: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    broker: { type: String, trim: true, maxlength: 100 },
    accountNumber: { type: String, trim: true, maxlength: 80 },
    accountType: { type: String, enum: ['Demo', 'Live', 'Prop Firm'], required: true, default: 'Demo' },
    platform: { type: String, enum: ['MT4', 'MT5', 'cTrader', 'TradingView', 'Manual'], required: true, default: 'Manual' },
    currency: { type: String, required: true, uppercase: true, match: /^[A-Z]{3}$/ },
    baseCurrency: { type: String, uppercase: true },
    market: { type: String, enum: ['Forex', 'Indices', 'Commodities', 'Crypto'], required: true, default: 'Forex' },
    initialBalance: { type: Number, required: true, min: 0, default: 0 },
    currentBalance: { type: Number, required: true, min: 0, default: 0 },
    equity: { type: Number, required: true, min: 0, default: 0 },
    availableMargin: { type: Number, required: true, min: 0, default: 0 },
    usedMargin: { type: Number, required: true, min: 0, default: 0 },
    leverage: { type: Number, required: true, min: 0.01, default: 1 },
    profitTarget: { type: Number, required: true, min: 0, default: 0 },
    maxDailyLoss: { type: Number, required: true, min: 0, default: 0 },
    maxTotalDrawdown: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true },
);

export default model<Portfolio>('Portfolio', portfolioSchema);
