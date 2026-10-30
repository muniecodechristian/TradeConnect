import { Schema, model, Document } from 'mongoose';

export interface IMacroCacheDocument extends Document {
  cacheKey: string;
  data: any;
  createdAt: Date;
}

const macroCacheSchema = new Schema<IMacroCacheDocument>(
  {
    cacheKey: { type: String, required: true, unique: true, index: true },
    data: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: Date, default: Date.now, expires: 86400 }, // Default TTL: 24h (86400 seconds)
  },
  { timestamps: false },
);

export const MacroCacheModel = model<IMacroCacheDocument>('MacroCache', macroCacheSchema);
export default MacroCacheModel;
