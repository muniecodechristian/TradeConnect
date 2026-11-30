import { Types } from 'mongoose';
import { UserRepository } from '../types/userRepository.types';
import PortfolioModel from '../models/Portfolio';
import { PortfolioLimitError } from '../utils/errors/PortfolioLimitError';

export interface PortfolioInput {
  name: string;
  broker?: string;
  accountNumber?: string;
  accountType: 'Demo' | 'Live' | 'Prop Firm';
  platform: 'MT4' | 'MT5' | 'cTrader' | 'TradingView' | 'Manual';
  currency: string;
  market: 'Forex' | 'Indices' | 'Commodities' | 'Crypto';
  initialBalance: number;
  currentBalance?: number;
  equity?: number;
  availableMargin: number;
  usedMargin: number;
  leverage: number;
  profitTarget: number;
  maxDailyLoss: number;
  maxTotalDrawdown: number;
}

export interface PortfolioSummary {
  id: string;
  isDefault: boolean;
  name: string;
  broker?: string;
  accountNumber?: string;
  accountType: PortfolioInput['accountType'];
  platform: PortfolioInput['platform'];
  currency: string;
  market: PortfolioInput['market'];
  initialBalance: number;
  currentBalance: number;
  equity: number;
  availableMargin: number;
  usedMargin: number;
  leverage: number;
  profitTarget: number;
  maxDailyLoss: number;
  maxTotalDrawdown: number;
}

export function assertPortfolioCreationAllowed(
  plan: 'free' | 'pro',
  existingAdditionalPortfolioCount: number,
): void {
  if (plan === 'free' && existingAdditionalPortfolioCount >= 1) {
    throw new PortfolioLimitError();
  }
}

export class PortfolioService {
  constructor(private readonly userRepository: UserRepository) {}

  private toSummary(portfolio: {
    _id: Types.ObjectId;
    defaultPortfolioOwner?: Types.ObjectId;
    name: string;
    broker?: string;
    accountNumber?: string;
    accountType: PortfolioInput['accountType'];
    platform: PortfolioInput['platform'];
    currency?: string;
    baseCurrency?: string;
    market: PortfolioInput['market'];
    initialBalance: number;
    currentBalance: number;
    equity: number;
    availableMargin: number;
    usedMargin: number;
    leverage: number;
    profitTarget: number;
    maxDailyLoss: number;
    maxTotalDrawdown: number;
  }): PortfolioSummary {
    return {
      id: portfolio._id.toString(),
      isDefault: Boolean(portfolio.defaultPortfolioOwner),
      name: portfolio.name,
      broker: portfolio.broker,
      accountNumber: portfolio.accountNumber,
      accountType: portfolio.accountType,
      platform: portfolio.platform,
      currency: portfolio.currency ?? portfolio.baseCurrency ?? 'USD',
      market: portfolio.market,
      initialBalance: portfolio.initialBalance,
      currentBalance: portfolio.currentBalance,
      equity: portfolio.equity,
      availableMargin: portfolio.availableMargin,
      usedMargin: portfolio.usedMargin,
      leverage: portfolio.leverage,
      profitTarget: portfolio.profitTarget,
      maxDailyLoss: portfolio.maxDailyLoss,
      maxTotalDrawdown: portfolio.maxTotalDrawdown,
    };
  }

  public async listForUser(userId: string): Promise<PortfolioSummary[]> {
    const portfolios = await PortfolioModel.find({ userId: new Types.ObjectId(userId) }).sort({ name: 1 });
    return portfolios.map((portfolio) => this.toSummary(portfolio));
  }

  public async ensureDefaultDemoPortfolio(userId: string): Promise<PortfolioSummary> {
    const ownerId = new Types.ObjectId(userId);
    const existingDefault = await PortfolioModel.findOne({
      userId: ownerId,
      defaultPortfolioOwner: ownerId,
    });
    if (existingDefault) return this.toSummary(existingDefault);

    const user = await this.userRepository.findById(userId);
    if (!user) {
      const error = new Error('Utilisateur introuvable.');
      Object.assign(error, { status: 404 });
      throw error;
    }

    try {
      const portfolio = await PortfolioModel.create({
        userId: ownerId,
        defaultPortfolioOwner: ownerId,
        name: 'Portefeuille démo',
        accountType: 'Demo',
        platform: 'Manual',
        currency: 'USD',
        market: 'Forex',
        initialBalance: 10_000,
        currentBalance: 10_000,
        equity: 10_000,
        availableMargin: 10_000,
        usedMargin: 0,
        leverage: 100,
        profitTarget: 0,
        maxDailyLoss: 0,
        maxTotalDrawdown: 0,
      });
      return this.toSummary(portfolio);
    } catch (error) {
      if (
        typeof error === 'object'
        && error !== null
        && 'code' in error
        && error.code === 11000
      ) {
        const createdConcurrently = await PortfolioModel.findOne({
          userId: ownerId,
          defaultPortfolioOwner: ownerId,
        });
        if (createdConcurrently) return this.toSummary(createdConcurrently);
      }
      throw error;
    }
  }

  public async createForUser(
    userId: string,
    input: PortfolioInput,
  ): Promise<PortfolioSummary> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      const error = new Error('Utilisateur introuvable.');
      Object.assign(error, { status: 404 });
      throw error;
    }

    const ownerId = new Types.ObjectId(userId);
    const existingAdditionalPortfolioCount = await PortfolioModel.countDocuments({
      userId: ownerId,
      defaultPortfolioOwner: { $ne: ownerId },
    });
    assertPortfolioCreationAllowed(user.plan, existingAdditionalPortfolioCount);

    try {
      const portfolio = await PortfolioModel.create({
        userId: ownerId,
        freePlanOwner: user.plan === 'free' ? ownerId : undefined,
        name: input.name.trim(),
        broker: input.broker?.trim() || undefined,
        accountNumber: input.accountNumber?.trim() || undefined,
        accountType: input.accountType,
        platform: input.platform,
        currency: input.currency.toUpperCase(),
        market: input.market,
        initialBalance: input.initialBalance,
        currentBalance: input.currentBalance ?? input.initialBalance,
        equity: input.equity ?? input.currentBalance ?? input.initialBalance,
        availableMargin: input.availableMargin,
        usedMargin: input.usedMargin,
        leverage: input.leverage,
        profitTarget: input.profitTarget,
        maxDailyLoss: input.maxDailyLoss,
        maxTotalDrawdown: input.maxTotalDrawdown,
      });

      return this.toSummary(portfolio);
    } catch (error) {
      if (
        user.plan === 'free'
        && typeof error === 'object'
        && error !== null
        && 'code' in error
        && error.code === 11000
      ) {
        throw new PortfolioLimitError();
      }
      throw error;
    }
  }

  public async findForUser(userId: string, portfolioId: string): Promise<PortfolioSummary | null> {
    if (!Types.ObjectId.isValid(portfolioId)) return null;
    const portfolio = await PortfolioModel.findOne({
      _id: new Types.ObjectId(portfolioId),
      userId: new Types.ObjectId(userId),
    });

    return portfolio ? this.toSummary(portfolio) : null;
  }
}
