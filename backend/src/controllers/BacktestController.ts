import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { BacktestService } from '../services/backtest.service';

const createSchema = z.strictObject({
  name: z.string().trim().min(1, 'Session name is required.').max(120),
  description: z.string().trim().max(500).optional(),
  symbol: z.string().trim().regex(/^[A-Z0-9]{5,20}$/i).transform((value) => value.toUpperCase()),
  timeframe: z.enum(['1m', '5m', '15m', '1h', '4h', '1d']),
  from: z.number().int().nonnegative(),
  to: z.number().int().positive(),
  leverage: z.literal(1).optional().default(1),
  initialBalance: z.number().positive().max(1_000_000_000),
  replaySpeed: z.number().positive().min(0.25).max(100).optional(),
}).refine((value) => value.from < value.to, { message: 'to must be greater than from.' });

const stepSchema = z.strictObject({
  cursor: z.number().int().nonnegative(),
  status: z.enum(['running', 'paused', 'completed']).optional(),
  price: z.number().positive().optional(),
});

const orderSchema = z.strictObject({
  side: z.enum(['buy', 'sell']),
  orderType: z.enum(['market', 'limit']),
  quantity: z.number().positive().max(1_000_000),
  limitPrice: z.number().positive().optional(),
  stopLoss: z.number().positive().optional(),
  takeProfit: z.number().positive().optional(),
  price: z.number().positive(),
  time: z.number().int().nonnegative(),
  commission: z.number().nonnegative().optional(),
}).refine((value) => value.orderType !== 'limit' || value.limitPrice !== undefined, {
  message: 'limitPrice is required for limit orders.',
});

export class BacktestController {
  constructor(private readonly service: BacktestService) {}

  create = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const session = await this.service.create(req.userId!, createSchema.parse(req.body));
      res.status(201).json({ session });
    } catch (error) {
      next(error);
    }
  };

  list = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json({ sessions: await this.service.list(req.userId!) });
    } catch (error) {
      next(error);
    }
  };

  get = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json(await this.service.get(req.userId!, req.params.id));
    } catch (error) {
      next(error);
    }
  };

  step = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const session = await this.service.step(req.userId!, req.params.id, stepSchema.parse(req.body));
      res.status(200).json({ session });
    } catch (error) {
      next(error);
    }
  };

  placeOrder = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.service.placeOrder(req.userId!, req.params.id, orderSchema.parse(req.body));
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  complete = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json({ result: await this.service.complete(req.userId!, req.params.id) });
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.service.remove(req.userId!, req.params.id);
      res.status(200).json({ ok: true });
    } catch (error) {
      next(error);
    }
  };
}
