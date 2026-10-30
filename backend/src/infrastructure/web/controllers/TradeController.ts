import { Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  analyzeTradeUseCase,
  recordTradeUseCase,
  tradeRepository,
} from '../../../config/container';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { NetPnL } from '../../../domain/value-objects/NetPnL';
import { UserNotes } from '../../../domain/value-objects/UserNotes';
import { TradeAggregate, TradeSide, TradeSource } from '../../../domain/aggregates/TradeAggregate';

const createTradeSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  side: z.enum(['buy', 'sell']),
  entryPrice: z.number().nonnegative('Entry price must be positive'),
  exitPrice: z.number().optional(),
  quantity: z.number().positive('Quantity must be greater than zero'),
  profit: z.number().default(0),
  commission: z.number().default(0),
  swap: z.number().default(0),
  emotion: z.enum(['calm', 'fomo', 'revenge', 'greed', 'fear', 'anxious', 'confident']).optional().nullable(),
  followedPlan: z.boolean().optional().nullable(),
  notes: z.string().optional(),
  setup: z.string().optional(),
  timeframe: z.string().optional(),
  openedAt: z.string().or(z.date()).optional(),
  closedAt: z.string().or(z.date()).optional(),
  source: z.enum(['manual', 'metaapi', 'webhook', 'screenshot']).default('manual'),
});

export class TradeController {
  public async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.userId!;
      const { symbol, emotion, source, startDate, endDate, limit, skip } = req.query;

      const result = await tradeRepository.findByUserId({
        userId,
        symbol: symbol ? String(symbol) : undefined,
        emotion: emotion ? String(emotion) : undefined,
        source: source ? String(source) : undefined,
        startDate: startDate ? new Date(String(startDate)) : undefined,
        endDate: endDate ? new Date(String(endDate)) : undefined,
        limit: limit ? Number(limit) : 50,
        skip: skip ? Number(skip) : 0,
      });

      res.status(200).json({
        trades: result.trades.map((t) => t.toJSON()),
        total: result.total,
      });
    } catch (err) {
      next(err);
    }
  }

  public async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.userId!;
      const validated = createTradeSchema.parse(req.body);

      const trade = await recordTradeUseCase.execute({
        userId,
        symbol: validated.symbol,
        side: validated.side,
        entryPrice: validated.entryPrice,
        exitPrice: validated.exitPrice,
        quantity: validated.quantity,
        profit: validated.profit,
        commission: validated.commission,
        swap: validated.swap,
        emotion: validated.emotion,
        followedPlan: validated.followedPlan,
        notes: validated.notes,
        setup: validated.setup,
        timeframe: validated.timeframe,
        openedAt: validated.openedAt ? new Date(validated.openedAt) : new Date(),
        closedAt: validated.closedAt ? new Date(validated.closedAt) : undefined,
        source: validated.source as TradeSource,
      });

      res.status(201).json(trade.toJSON());
    } catch (err) {
      next(err);
    }
  }

  public async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const trade = await tradeRepository.findById(id);

      if (!trade || trade.userId !== req.userId) {
        res.status(404).json({ error: 'Not Found', message: 'Trade not found.' });
        return;
      }

      res.status(200).json(trade.toJSON());
    } catch (err) {
      next(err);
    }
  }

  public async update(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const existing = await tradeRepository.findById(id);

      if (!existing || existing.userId !== req.userId) {
        res.status(404).json({ error: 'Not Found', message: 'Trade not found.' });
        return;
      }

      const body = req.body;
      const profit = body.profit !== undefined ? Number(body.profit) : existing.netPnL.profit;
      const commission = body.commission !== undefined ? Number(body.commission) : existing.netPnL.commission;
      const swap = body.swap !== undefined ? Number(body.swap) : existing.netPnL.swap;

      const updatedTrade = new TradeAggregate({
        id: existing.id,
        userId: existing.userId,
        portfolioId: body.portfolioId || existing.portfolioId,
        symbol: body.symbol || existing.symbol,
        side: (body.side as TradeSide) || existing.side,
        entryPrice: body.entryPrice !== undefined ? Number(body.entryPrice) : existing.entryPrice,
        exitPrice: body.exitPrice !== undefined ? Number(body.exitPrice) : existing.exitPrice,
        quantity: body.quantity !== undefined ? Number(body.quantity) : existing.quantity,
        netPnL: new NetPnL(profit, commission, swap),
        userNotes: new UserNotes({
          emotion: body.emotion !== undefined ? body.emotion : existing.userNotes.emotion,
          followedPlan: body.followedPlan !== undefined ? body.followedPlan : existing.userNotes.followedPlan,
          notes: body.notes !== undefined ? body.notes : existing.userNotes.notes,
          setup: body.setup !== undefined ? body.setup : existing.userNotes.setup,
          timeframe: body.timeframe !== undefined ? body.timeframe : existing.userNotes.timeframe,
        }),
        aiAnalysis: existing.aiAnalysis,
        openedAt: body.openedAt ? new Date(body.openedAt) : existing.openedAt,
        closedAt: body.closedAt ? new Date(body.closedAt) : existing.closedAt,
        source: existing.source,
      });

      const saved = await tradeRepository.update(updatedTrade);
      res.status(200).json(saved.toJSON());
    } catch (err) {
      next(err);
    }
  }

  public async delete(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const success = await tradeRepository.delete(id, req.userId!);

      if (!success) {
        res.status(404).json({ error: 'Not Found', message: 'Trade not found or already deleted.' });
        return;
      }

      res.status(200).json({ success: true, message: 'Trade deleted successfully.' });
    } catch (err) {
      next(err);
    }
  }

  public async analyze(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const analysis = await analyzeTradeUseCase.execute({
        tradeId: id,
        userId,
      });

      res.status(200).json({
        tradeId: id,
        analysis: analysis.toJSON(),
      });
    } catch (err) {
      next(err);
    }
  }

  public async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.userId!;
      const { trades } = await tradeRepository.findByUserId({ userId, limit: 1000 });

      const totalTrades = trades.length;
      let winningTrades = 0;
      let totalNetPnL = 0;
      let grossProfit = 0;
      let grossLoss = 0;

      const emotionDistribution: Record<string, number> = {};

      for (const t of trades) {
        const net = t.netPnL.value;
        totalNetPnL += net;
        if (net > 0) {
          winningTrades++;
          grossProfit += net;
        } else if (net < 0) {
          grossLoss += Math.abs(net);
        }

        const emo = t.userNotes.emotion || 'unspecified';
        emotionDistribution[emo] = (emotionDistribution[emo] || 0) + 1;
      }

      const winRate = totalTrades > 0 ? Math.round((winningTrades / totalTrades) * 100) : 0;
      const profitFactor = grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : grossProfit > 0 ? grossProfit : 0;

      res.status(200).json({
        totalTrades,
        winningTrades,
        losingTrades: totalTrades - winningTrades,
        winRate,
        totalNetPnL: Math.round(totalNetPnL * 100) / 100,
        profitFactor,
        emotionDistribution,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const tradeController = new TradeController();
