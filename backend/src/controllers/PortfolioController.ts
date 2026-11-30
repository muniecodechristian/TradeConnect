import { NextFunction, Response } from 'express';
import { z } from 'zod';
import { portfolioService } from '../config/dependencies';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { PortfolioLimitError } from '../utils/errors/PortfolioLimitError';

const optionalText = (max: number) => z.string().trim().max(max).regex(/^[^\u0000-\u001F\u007F]*$/).optional();
const nonNegativeAmount = z.number().finite().min(0).max(1_000_000_000_000);

const createPortfolioSchema = z.strictObject({
  name: z.string().trim().min(1).max(80).regex(/^[^\u0000-\u001F\u007F]*$/),
  broker: optionalText(100),
  accountNumber: z.string().trim().max(80).regex(/^[A-Za-z0-9_-]*$/).optional(),
  accountType: z.enum(['Demo', 'Live', 'Prop Firm']).default('Demo'),
  platform: z.enum(['MT4', 'MT5', 'cTrader', 'TradingView', 'Manual']).default('Manual'),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/).transform((currency) => currency.toUpperCase()).default('USD'),
  market: z.enum(['Forex', 'Indices', 'Commodities', 'Crypto']).default('Forex'),
  initialBalance: nonNegativeAmount.default(0),
  currentBalance: nonNegativeAmount.optional(),
  equity: nonNegativeAmount.optional(),
  availableMargin: nonNegativeAmount.default(0),
  usedMargin: nonNegativeAmount.default(0),
  leverage: z.number().finite().min(0.01).max(10_000).default(1),
  profitTarget: nonNegativeAmount.default(0),
  maxDailyLoss: nonNegativeAmount.default(0),
  maxTotalDrawdown: nonNegativeAmount.default(0),
});

export class PortfolioController {
  public async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const portfolios = await portfolioService.listForUser(req.userId!);
      res.status(200).json({ portfolios });
    } catch (error) {
      next(error);
    }
  }

  public async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createPortfolioSchema.parse(req.body);
      const portfolio = await portfolioService.createForUser(req.userId!, input);
      res.status(201).json(portfolio);
    } catch (error) {
      if (error instanceof PortfolioLimitError) {
        res.status(403).json({
          error: 'Forbidden',
          code: 'PORTFOLIO_LIMIT_REACHED',
          message: error.message,
        });
        return;
      }
      next(error);
    }
  }
}

export const portfolioController = new PortfolioController();
