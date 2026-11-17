import mongoose from 'mongoose';
import { env } from './env';
import { WebhookNonceModel } from '../models/WebhookNonce';
import { CandleModel } from '../models/Candle';

export async function connectToDatabase(): Promise<void> {
  await mongoose.connect('mongodb+srv://tradeconnect590_db_user:nTRIiS3jtzjOmraJ@cluster0.qemulzj.mongodb.net/tradeconnect590?retryWrites=true&w=majority');
  await WebhookNonceModel.createIndexes();
  await CandleModel.createIndexes();
  console.info('Connected to MongoDB');
}
