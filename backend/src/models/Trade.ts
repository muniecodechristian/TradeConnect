import { Schema, model, Types } from 'mongoose';

export interface Trade {
  userId: Types.ObjectId;
  portfolioId?: Types.ObjectId;
  symbol: string;
  side: 'buy' | 'sell';
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  profitLoss?: number;
  openedAt: Date;
  closedAt?: Date;
  source: 'manual' | 'metaapi' | 'screenshot';
  aiAnalysis?: {
    summary?: string;
    setup?: string;
    confidence?: number;
    riskRewardRatio?: number;
    analyzedAt?: Date;
  };
}

const tradeSchema = new Schema<Trade>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    portfolioId: { type: Schema.Types.ObjectId, ref: 'Portfolio' },
    symbol: { type: String, required: true, trim: true, uppercase: true },
    side: { type: String, enum: ['buy', 'sell'], required: true },
    entryPrice: { type: Number, required: true, min: 0 },
    exitPrice: { type: Number, min: 0 },
    quantity: { type: Number, required: true, min: 0 },
    profitLoss: { type: Number },
    openedAt: { type: Date, required: true },
    closedAt: { type: Date },
    source: {
      type: String,
      enum: ['manual', 'metaapi', 'screenshot'],
      default: 'manual',
      required: true,
    },
    aiAnalysis: {
      summary: { type: String },
      setup: { type: String },
      confidence: { type: Number, min: 0, max: 1 },
      riskRewardRatio: { type: Number, min: 0 },
      analyzedAt: { type: Date },
    },
  },
  { timestamps: true },
);

export default model<Trade>('Trade', tradeSchema);
