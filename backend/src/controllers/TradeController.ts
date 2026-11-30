import { Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  analyzeTradeService,
  portfolioService,
  recordTradeService,
  tradeRepository,
} from '../config/dependencies';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { NetPnL } from '../models/NetPnL';
import { UserNotes } from '../models/UserNotes';
import { TradeRecord } from '../models/TradeRecord';
import { calculateTradeMetrics } from '../utils/tradeCalculations';

const symbolSchema = z.string().trim().min(1, 'Symbol is required').max(20).regex(/^[A-Za-z0-9._/-]+$/);
const optionalText = (max: number) => z.string().trim().max(max).regex(/^[^\u0000-\u001F\u007F]*$/).optional();
const notesText = z.string().max(2000).regex(/^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/);
const validDateText = z.string().refine((value) => Number.isFinite(Date.parse(value)), 'Invalid date.');

const createTradeSchema = z.strictObject({
  symbol: symbolSchema,
  portfolioId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  side: z.enum(['buy', 'sell']),
  entryPrice: z.number().finite().positive('Entry price must be positive'),
  plannedEntryPrice: z.number().finite().positive().optional(),
  exitPrice: z.number().finite().positive().optional(),
  quantity: z.number().finite().positive('Quantity must be greater than zero'),
  contractSize: z.number().finite().positive().optional(),
  stopLoss: z.number().finite().positive().optional(),
  takeProfit: z.number().finite().positive().optional(),
  accountName: optionalText(120),
  strategy: optionalText(120),
  tradeType: z.enum(['scalping', 'day', 'swing']).optional(),
  profit: z.number().finite().default(0),
  commission: z.number().finite().default(0),
  swap: z.number().finite().default(0),
  emotion: z.enum(['calm', 'fomo', 'revenge', 'greed', 'fear', 'anxious', 'confident']).optional().nullable(),
  followedPlan: z.boolean().optional().nullable(),
  notes: notesText.optional(),
  setup: optionalText(120),
  timeframe: z.string().trim().max(20).regex(/^[A-Za-z0-9._-]*$/).optional(),
  openedAt: validDateText.optional(),
  closedAt: validDateText.optional(),
  source: z.enum(['manual', 'metaapi', 'webhook', 'screenshot']).default('manual'),
}).superRefine((trade, context) => {
  if (Boolean(trade.exitPrice) !== Boolean(trade.closedAt)) {
    context.addIssue({ code: 'custom', path: ['closedAt'], message: 'Exit price and close date must be provided together.' });
  }
  if (trade.openedAt && trade.closedAt && Date.parse(trade.closedAt) < Date.parse(trade.openedAt)) {
    context.addIssue({ code: 'custom', path: ['closedAt'], message: 'Close date cannot precede open date.' });
  }
});

const updateTradeSchema = z.strictObject({
  portfolioId: z.union([z.string().regex(/^[a-f\d]{24}$/i), z.literal(''), z.null()]).optional(),
  accountName: optionalText(120),
  symbol: symbolSchema.optional(),
  side: z.enum(['buy', 'sell']).optional(),
  entryPrice: z.number().finite().positive().optional(),
  plannedEntryPrice: z.number().finite().positive().optional(),
  exitPrice: z.number().finite().positive().optional(),
  quantity: z.number().finite().positive().optional(),
  contractSize: z.number().finite().positive().optional(),
  stopLoss: z.number().finite().positive().optional(),
  takeProfit: z.number().finite().positive().optional(),
  profit: z.number().finite().optional(),
  commission: z.number().finite().optional(),
  swap: z.number().finite().optional(),
  strategy: optionalText(120),
  tradeType: z.enum(['scalping', 'day', 'swing']).optional(),
  emotion: z.enum(['calm', 'fomo', 'revenge', 'greed', 'fear', 'anxious', 'confident']).nullable().optional(),
  followedPlan: z.boolean().nullable().optional(),
  notes: notesText.optional(),
  setup: optionalText(120),
  timeframe: z.string().trim().max(20).regex(/^[A-Za-z0-9._-]*$/).optional(),
  openedAt: validDateText.optional(),
  closedAt: validDateText.optional(),
  source: z.enum(['manual', 'metaapi', 'webhook', 'screenshot']).optional(),
});

export class TradeController {
  public async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.userId!;
      const { symbol, emotion, source, startDate, endDate, limit, skip } = req.query;
      let portfolioId: string | undefined;
      if (req.query.portfolioId !== undefined) {
        const parsedPortfolioId = z.string().regex(/^[a-f\d]{24}$/i).safeParse(String(req.query.portfolioId));
        if (!parsedPortfolioId.success) {
          res.status(400).json({ error: 'Validation Error', message: 'Invalid portfolioId.' });
          return;
        }
        portfolioId = parsedPortfolioId.data;
      }

      const result = await tradeRepository.findByUserId({
        userId,
        portfolioId,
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
      const portfolio = validated.portfolioId
        ? await portfolioService.findForUser(userId, validated.portfolioId)
        : null;
      if (validated.portfolioId && !portfolio) {
        res.status(404).json({ error: 'Not Found', message: 'Portfolio not found.' });
        return;
      }

      const trade = await recordTradeService.create({
        userId,
        portfolioId: portfolio?.id,
        accountName: portfolio?.name ?? validated.accountName,
        symbol: validated.symbol,
        side: validated.side,
        entryPrice: validated.entryPrice,
        plannedEntryPrice: validated.plannedEntryPrice,
        exitPrice: validated.exitPrice,
        quantity: validated.quantity,
        contractSize: validated.contractSize,
        stopLoss: validated.stopLoss,
        takeProfit: validated.takeProfit,
        strategy: validated.strategy,
        tradeType: validated.tradeType,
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
        source: validated.source,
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

      const body = updateTradeSchema.parse(req.body);
      const requestedPortfolioId = body.portfolioId;
      let portfolioId = existing.portfolioId;
      let accountName = existing.accountName;
      if (requestedPortfolioId !== undefined) {
        if (!requestedPortfolioId) {
          portfolioId = undefined;
          accountName = body.accountName || undefined;
        } else {
          const parsedPortfolioId = z.string().regex(/^[a-f\d]{24}$/i).safeParse(requestedPortfolioId);
          if (!parsedPortfolioId.success) {
            res.status(400).json({ error: 'Validation Error', message: 'Invalid portfolioId.' });
            return;
          }
          const portfolio = await portfolioService.findForUser(req.userId!, parsedPortfolioId.data);
          if (!portfolio) {
            res.status(404).json({ error: 'Not Found', message: 'Portfolio not found.' });
            return;
          }
          portfolioId = portfolio.id;
          accountName = portfolio.name;
        }
      } else if (body.accountName !== undefined) {
        accountName = body.accountName;
      }
      const side = body.side || existing.side;
      const entryPrice = body.entryPrice !== undefined ? Number(body.entryPrice) : existing.entryPrice;
      const exitPrice = body.exitPrice !== undefined ? Number(body.exitPrice) : existing.exitPrice;
      const quantity = body.quantity !== undefined ? Number(body.quantity) : existing.quantity;
      const contractSize = body.contractSize !== undefined ? Number(body.contractSize) : existing.contractSize;
      const stopLoss = body.stopLoss !== undefined ? Number(body.stopLoss) : existing.stopLoss;
      const takeProfit = body.takeProfit !== undefined ? Number(body.takeProfit) : existing.takeProfit;
      const plannedEntryPrice = body.plannedEntryPrice !== undefined
        ? Number(body.plannedEntryPrice)
        : existing.plannedEntryPrice;
      const metrics = calculateTradeMetrics({
        side,
        entryPrice,
        exitPrice,
        quantity,
        contractSize,
        stopLoss,
        takeProfit,
        plannedEntryPrice,
      });
      const profit = metrics.profit ?? (body.profit !== undefined ? Number(body.profit) : existing.netPnL.profit);
      const commission = body.commission !== undefined ? Number(body.commission) : existing.netPnL.commission;
      const swap = body.swap !== undefined ? Number(body.swap) : existing.netPnL.swap;

      const updatedTrade = new TradeRecord({
        id: existing.id,
        userId: existing.userId,
        portfolioId,
        accountName,
        symbol: body.symbol || existing.symbol,
        side,
        entryPrice,
        plannedEntryPrice,
        exitPrice,
        quantity,
        contractSize,
        stopLoss,
        takeProfit,
        riskRewardRatio: metrics.riskRewardRatio,
        slippage: metrics.slippage,
        strategy: body.strategy !== undefined ? body.strategy : existing.strategy,
        tradeType: body.tradeType !== undefined ? body.tradeType : existing.tradeType,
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

      const analysis = await analyzeTradeService.analyze({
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
