import mongoose from 'mongoose';
import { env } from './env';
import { WebhookNonceModel } from '../models/WebhookNonce';
import { CandleModel } from '../models/Candle';
import PortfolioModel from '../models/Portfolio';
import { UserModel } from '../models/User';
import { StrategyModel } from '../models/Strategy';
import {
  BacktestEquityPointModel,
  BacktestExecutionModel,
  BacktestOrderModel,
  BacktestPositionModel,
  BacktestResultModel,
  BacktestSessionModel,
} from '../models/Backtest';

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
  await BacktestSessionModel.createIndexes();
  await BacktestPositionModel.createIndexes();
  await BacktestOrderModel.createIndexes();
  await BacktestExecutionModel.createIndexes();
  await BacktestEquityPointModel.createIndexes();
  await BacktestResultModel.createIndexes();
  console.info('Connected to MongoDB');
}
