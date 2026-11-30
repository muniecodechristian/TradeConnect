import mongoose from 'mongoose';
import { env } from './env';
import { WebhookNonceModel } from '../models/WebhookNonce';
import { CandleModel } from '../models/Candle';
import PortfolioModel from '../models/Portfolio';
import { UserModel } from '../models/User';
import { StrategyModel } from '../models/Strategy';

export async function connectToDatabase(): Promise<void> {
  await mongoose.connect(env.mongoUri);
  await WebhookNonceModel.createIndexes();
  await CandleModel.createIndexes();
  await UserModel.createIndexes();
  await StrategyModel.createIndexes();
  await PortfolioModel.updateMany(
    {
      defaultPortfolioOwner: { $exists: true },
      freePlanOwner: { $exists: true },
    },
    { $unset: { freePlanOwner: 1 } },
  );
  await PortfolioModel.createIndexes();
  console.info('Connected to MongoDB');
}
