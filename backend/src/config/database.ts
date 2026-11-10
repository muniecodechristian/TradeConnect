import mongoose from 'mongoose';
import { env } from './env';
import { WebhookNonceModel } from '../models/WebhookNonce';
import { CandleModel } from '../models/Candle';

export async function connectToDatabase(): Promise<void> {
  await mongoose.connect(env.mongoUri);
  await WebhookNonceModel.createIndexes();
  await CandleModel.createIndexes();
  console.info('Connected to MongoDB');
}
