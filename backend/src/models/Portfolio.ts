import { Schema, model, Types } from 'mongoose';

export interface Portfolio {
  userId: Types.ObjectId;
  name: string;
  baseCurrency: string;
}

const portfolioSchema = new Schema<Portfolio>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    baseCurrency: { type: String, required: true, default: 'USD', uppercase: true },
  },
  { timestamps: true },
);

export default model<Portfolio>('Portfolio', portfolioSchema);
