import { NextFunction, Response } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { IStrategyDocument, StrategyModel } from '../models/Strategy';

const createStrategySchema = z.strictObject({
  name: z.string().trim().min(1).max(120).regex(/^[^\u0000-\u001F\u007F]*$/),
  description: z.string().trim().max(2000).regex(/^[^\u0000-\u001F\u007F]*$/).optional(),
});

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === 11000;
}

function serializeStrategy(strategy: IStrategyDocument) {
  return {
    id: strategy._id.toString(),
    name: strategy.name,
    description: strategy.description ?? '',
    createdAt: strategy.createdAt.toISOString(),
    updatedAt: strategy.updatedAt.toISOString(),
  };
}

export class StrategyController {
  public async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const strategies = await StrategyModel.find({
        userId: new Types.ObjectId(req.userId!),
      }).sort({ name: 1 }).exec();

      res.status(200).json({ strategies: strategies.map(serializeStrategy) });
    } catch (error) {
      next(error);
    }
  }

  public async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createStrategySchema.parse(req.body);
      const strategy = await StrategyModel.create({
        userId: new Types.ObjectId(req.userId!),
        name: input.name,
        normalizedName: input.name.toLowerCase(),
        description: input.description || undefined,
      });

      res.status(201).json({ strategy: serializeStrategy(strategy) });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        res.status(409).json({
          error: 'Conflict',
          message: 'Une stratégie portant ce nom existe déjà dans votre catalogue.',
        });
        return;
      }
      next(error);
    }
  }
}

export const strategyController = new StrategyController();
