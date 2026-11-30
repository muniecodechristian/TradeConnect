import { Schema, model, Types, Document } from 'mongoose';

export interface ITradeDocument extends Document {
  userId: Types.ObjectId;
  portfolioId?: Types.ObjectId;
  accountName?: string;
  symbol: string;
  side: 'buy' | 'sell';
  entryPrice: number;
  plannedEntryPrice?: number;
  exitPrice?: number;
  quantity: number;
  contractSize?: number;
  stopLoss?: number;
  takeProfit?: number;
  riskRewardRatio?: number;
  slippage?: number;
  strategy?: string;
  tradeType?: 'scalping' | 'day' | 'swing';
  profit: number;
  commission: number;
  swap: number;
  netPnL: number;
  emotion?: 'calm' | 'fomo' | 'revenge' | 'greed' | 'fear' | 'anxious' | 'confident';
  followedPlan?: boolean;
  notes?: string;
  setup?: string;
  timeframe?: string;
  openedAt: Date;
  closedAt?: Date;
  source: 'manual' | 'metaapi' | 'webhook' | 'screenshot';
  aiAnalysis?: {
    summary: string;
    psychologicalInsight: string;
    patternDetected?: string;
    recommendation: string;
    setup?: string;
    confidence?: number;
    riskRewardRatio?: number;
    analyzedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const tradeSchema = new Schema<ITradeDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    portfolioId: { type: Schema.Types.ObjectId, ref: 'Portfolio' },
    accountName: { type: String, trim: true, maxlength: 120 },
    symbol: { type: String, required: true, trim: true, uppercase: true, index: true },
    side: { type: String, enum: ['buy', 'sell'], required: true },
    entryPrice: { type: Number, required: true, min: 0 },
    plannedEntryPrice: { type: Number, min: 0 },
    exitPrice: { type: Number, min: 0 },
    quantity: { type: Number, required: true, min: 0 },
    contractSize: { type: Number, min: 0 },
    stopLoss: { type: Number, min: 0 },
    takeProfit: { type: Number, min: 0 },
    riskRewardRatio: { type: Number, min: 0 },
    slippage: { type: Number },
    strategy: { type: String, trim: true, maxlength: 120 },
    tradeType: { type: String, enum: ['scalping', 'day', 'swing'] },
    profit: { type: Number, default: 0 },
    commission: { type: Number, default: 0 },
    swap: { type: Number, default: 0 },
    netPnL: { type: Number, default: 0, index: true },
    emotion: {
      type: String,
      enum: ['calm', 'fomo', 'revenge', 'greed', 'fear', 'anxious', 'confident'],
    },
    followedPlan: { type: Boolean },
    notes: { type: String, trim: true, default: '' },
    setup: { type: String, trim: true, default: '' },
    timeframe: { type: String, trim: true, default: '' },
    openedAt: { type: Date, required: true, default: Date.now, index: true },
    closedAt: { type: Date },
    source: {
      type: String,
      enum: ['manual', 'metaapi', 'webhook', 'screenshot'],
      default: 'manual',
      required: true,
    },
    aiAnalysis: {
      summary: { type: String },
      psychologicalInsight: { type: String },
      patternDetected: { type: String },
      recommendation: { type: String },
      setup: { type: String },
      confidence: { type: Number, min: 0, max: 1 },
      riskRewardRatio: { type: Number, min: 0 },
      analyzedAt: { type: Date },
    },
  },
  { timestamps: true },
);

export const TradeModel = model<ITradeDocument>('Trade', tradeSchema);
export default TradeModel;
