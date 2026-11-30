import { Types } from 'mongoose';
import {
  TradeFilterCriteria,
  TradeRepository,
} from '../types/tradeRepository.types';
import { TradeRecord, TradeSide, TradeSource } from '../models/TradeRecord';
import { NetPnL } from '../models/NetPnL';
import { UserNotes } from '../models/UserNotes';
import { AiAnalysis } from '../models/AiAnalysis';
import { TradeModel, ITradeDocument } from '../models/Trade';
import { TradeNotFoundError } from '../utils/errors/TradeNotFoundError';

export class MongoTradeRepository implements TradeRepository {
  private toModel(doc: ITradeDocument): TradeRecord {
    const netPnL = new NetPnL(doc.profit, doc.commission, doc.swap);
    const userNotes = new UserNotes({
      emotion: doc.emotion,
      followedPlan: doc.followedPlan,
      notes: doc.notes,
      setup: doc.setup,
      timeframe: doc.timeframe,
    });

    const aiAnalysis = doc.aiAnalysis && doc.aiAnalysis.summary
      ? new AiAnalysis({
          summary: doc.aiAnalysis.summary,
          psychologicalInsight: doc.aiAnalysis.psychologicalInsight,
          patternDetected: doc.aiAnalysis.patternDetected,
          recommendation: doc.aiAnalysis.recommendation,
          setup: doc.aiAnalysis.setup,
          confidence: doc.aiAnalysis.confidence,
          riskRewardRatio: doc.aiAnalysis.riskRewardRatio,
          analyzedAt: doc.aiAnalysis.analyzedAt,
        })
      : undefined;

    return new TradeRecord({
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      portfolioId: doc.portfolioId ? doc.portfolioId.toString() : undefined,
      accountName: doc.accountName,
      symbol: doc.symbol,
      side: doc.side as TradeSide,
      entryPrice: doc.entryPrice,
      plannedEntryPrice: doc.plannedEntryPrice,
      exitPrice: doc.exitPrice,
      quantity: doc.quantity,
      contractSize: doc.contractSize,
      stopLoss: doc.stopLoss,
      takeProfit: doc.takeProfit,
      riskRewardRatio: doc.riskRewardRatio,
      slippage: doc.slippage,
      strategy: doc.strategy,
      tradeType: doc.tradeType,
      netPnL,
      userNotes,
      aiAnalysis,
      openedAt: doc.openedAt,
      closedAt: doc.closedAt,
      source: doc.source as TradeSource,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  }

  public async save(trade: TradeRecord): Promise<TradeRecord> {
    const created = await TradeModel.create({
      userId: new Types.ObjectId(trade.userId),
      portfolioId: trade.portfolioId ? new Types.ObjectId(trade.portfolioId) : undefined,
      accountName: trade.accountName,
      symbol: trade.symbol,
      side: trade.side,
      entryPrice: trade.entryPrice,
      plannedEntryPrice: trade.plannedEntryPrice,
      exitPrice: trade.exitPrice,
      quantity: trade.quantity,
      contractSize: trade.contractSize,
      stopLoss: trade.stopLoss,
      takeProfit: trade.takeProfit,
      riskRewardRatio: trade.riskRewardRatio,
      slippage: trade.slippage,
      strategy: trade.strategy,
      tradeType: trade.tradeType,
      profit: trade.netPnL.profit,
      commission: trade.netPnL.commission,
      swap: trade.netPnL.swap,
      netPnL: trade.netPnL.value,
      emotion: trade.userNotes.emotion,
      followedPlan: trade.userNotes.followedPlan,
      notes: trade.userNotes.notes,
      setup: trade.userNotes.setup,
      timeframe: trade.userNotes.timeframe,
      openedAt: trade.openedAt,
      closedAt: trade.closedAt,
      source: trade.source,
      aiAnalysis: trade.aiAnalysis ? trade.aiAnalysis.toJSON() : undefined,
    });

    return this.toModel(created);
  }

  public async findById(id: string): Promise<TradeRecord | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await TradeModel.findById(id);
    return doc ? this.toModel(doc) : null;
  }

  public async findByUserId(
    criteria: TradeFilterCriteria,
  ): Promise<{ trades: TradeRecord[]; total: number }> {
    const query: any = { userId: new Types.ObjectId(criteria.userId) };

    if (criteria.symbol) {
      query.symbol = criteria.symbol.toUpperCase().trim();
    }
    if (criteria.portfolioId) {
      query.portfolioId = new Types.ObjectId(criteria.portfolioId);
    }
    if (criteria.emotion) {
      query.emotion = criteria.emotion;
    }
    if (criteria.source) {
      query.source = criteria.source;
    }
    if (criteria.startDate || criteria.endDate) {
      query.openedAt = {};
      if (criteria.startDate) query.openedAt.$gte = criteria.startDate;
      if (criteria.endDate) query.openedAt.$lte = criteria.endDate;
    }

    const limit = criteria.limit ?? 50;
    const skip = criteria.skip ?? 0;

    const [docs, total] = await Promise.all([
      TradeModel.find(query).sort({ openedAt: -1 }).skip(skip).limit(limit),
      TradeModel.countDocuments(query),
    ]);

    return {
      trades: docs.map((doc) => this.toModel(doc)),
      total,
    };
  }

  public async update(trade: TradeRecord): Promise<TradeRecord> {
    if (!trade.id || !Types.ObjectId.isValid(trade.id)) {
      throw new TradeNotFoundError(trade.id || 'undefined');
    }

    const updated = await TradeModel.findByIdAndUpdate(
      trade.id,
      {
        portfolioId: trade.portfolioId ? new Types.ObjectId(trade.portfolioId) : undefined,
        symbol: trade.symbol,
        side: trade.side,
        entryPrice: trade.entryPrice,
        accountName: trade.accountName,
        plannedEntryPrice: trade.plannedEntryPrice,
        exitPrice: trade.exitPrice,
        quantity: trade.quantity,
        contractSize: trade.contractSize,
        stopLoss: trade.stopLoss,
        takeProfit: trade.takeProfit,
        riskRewardRatio: trade.riskRewardRatio,
        slippage: trade.slippage,
        strategy: trade.strategy,
        tradeType: trade.tradeType,
        profit: trade.netPnL.profit,
        commission: trade.netPnL.commission,
        swap: trade.netPnL.swap,
        netPnL: trade.netPnL.value,
        emotion: trade.userNotes.emotion,
        followedPlan: trade.userNotes.followedPlan,
        notes: trade.userNotes.notes,
        setup: trade.userNotes.setup,
        timeframe: trade.userNotes.timeframe,
        closedAt: trade.closedAt,
        source: trade.source,
      },
      { new: true },
    );

    if (!updated) {
      throw new TradeNotFoundError(trade.id);
    }

    return this.toModel(updated);
  }

  public async delete(id: string, userId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) return false;

    const res = await TradeModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });

    return (res.deletedCount ?? 0) > 0;
  }

  public async saveAiAnalysis(tradeId: string, analysis: AiAnalysis): Promise<TradeRecord> {
    if (!Types.ObjectId.isValid(tradeId)) {
      throw new TradeNotFoundError(tradeId);
    }

    const updated = await TradeModel.findByIdAndUpdate(
      tradeId,
      {
        $set: {
          aiAnalysis: analysis.toJSON(),
        },
      },
      { new: true },
    );

    if (!updated) {
      throw new TradeNotFoundError(tradeId);
    }

    return this.toModel(updated);
  }
}
