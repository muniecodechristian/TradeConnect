import { Document, Schema, Types, model } from 'mongoose';

export interface IStrategyDocument extends Document {
  userId: Types.ObjectId;
  name: string;
  normalizedName: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const strategySchema = new Schema<IStrategyDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    normalizedName: { type: String, required: true, select: false },
    description: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

strategySchema.index({ userId: 1, normalizedName: 1 }, { unique: true });

export const StrategyModel = model<IStrategyDocument>('Strategy', strategySchema);
export default StrategyModel;
