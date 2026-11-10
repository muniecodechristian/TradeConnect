import { NextFunction, Response } from 'express';
import { z } from 'zod';
import { MARKET_TIMEFRAMES } from '../../../application/ports/output/MarketDataProviderPort';
import { GetMarketCandlesUseCase } from '../../../application/use-cases/GetMarketCandlesUseCase';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

function parseTimestamp(value: string): number | undefined {
  if (/^\d+(?:\.\d+)?$/.test(value)) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return undefined;
    return Math.floor(numericValue > 100_000_000_000 ? numericValue / 1000 : numericValue);
  }

  const parsedMilliseconds = Date.parse(value);
  return Number.isFinite(parsedMilliseconds) ? Math.floor(parsedMilliseconds / 1000) : undefined;
}

const timestampSchema = z.string().trim().min(1).transform((value, context) => {
  const timestamp = parseTimestamp(value);
  if (timestamp === undefined) {
    context.addIssue({ code: 'custom', message: 'Use an ISO date or a Unix timestamp.' });
    return z.NEVER;
  }
  return timestamp;
});

const marketCandlesQuerySchema = z.object({
  symbol: z.string().trim().min(1).max(20).regex(/^[a-zA-Z0-9]+$/).transform((value) => value.toUpperCase()),
  timeframe: z.enum(MARKET_TIMEFRAMES),
  from: timestampSchema,
  to: timestampSchema,
}).strict().refine((query) => query.from <= query.to, {
  path: ['to'],
  message: '`to` must be greater than or equal to `from`.',
});

export class MarketController {
  constructor(private readonly getMarketCandles: GetMarketCandlesUseCase) {}

  public async getCandles(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = marketCandlesQuerySchema.parse(req.query);
      const candles = await this.getMarketCandles.execute(query);
      res.status(200).json({
        symbol: query.symbol,
        timeframe: query.timeframe,
        candles,
      });
    } catch (error) {
      next(error);
    }
  }
}
