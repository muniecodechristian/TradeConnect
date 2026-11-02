import mongoose from 'mongoose';
import { env } from './env';
import { WebhookNonceModel } from '../models/WebhookNonce';

export async function connectToDatabase(): Promise<void> {
  await mongoose.connect(env.mongoUri);
  await WebhookNonceModel.createIndexes();
  console.info('Connected to MongoDB');
}
