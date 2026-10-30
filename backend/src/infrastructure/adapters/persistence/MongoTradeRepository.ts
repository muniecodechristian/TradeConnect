import { Types } from 'mongoose';
import {
  TradeFilterCriteria,
  TradeRepositoryPort,
} from '../../../application/ports/output/TradeRepositoryPort';
import { TradeAggregate, TradeSide, TradeSource } from '../../../domain/aggregates/TradeAggregate';
import { NetPnL } from '../../../domain/value-objects/NetPnL';
import { UserNotes } from '../../../domain/value-objects/UserNotes';
import { AiAnalysis } from '../../../domain/value-objects/AiAnalysis';
import { TradeModel, ITradeDocument } from '../../../models/Trade';
import { TradeNotFoundError } from '../../../domain/exceptions/TradeNotFoundError';

export class MongoTradeRepository implements TradeRepositoryPort {
  private toAggregate(doc: ITradeDocument): TradeAggregate {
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

    return new TradeAggregate({
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      portfolioId: doc.portfolioId ? doc.portfolioId.toString() : undefined,
      symbol: doc.symbol,
      side: doc.side as TradeSide,
      entryPrice: doc.entryPrice,
      exitPrice: doc.exitPrice,
      quantity: doc.quantity,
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

  public async save(trade: TradeAggregate): Promise<TradeAggregate> {
    const created = await TradeModel.create({
      userId: new Types.ObjectId(trade.userId),
      portfolioId: trade.portfolioId ? new Types.ObjectId(trade.portfolioId) : undefined,
      symbol: trade.symbol,
      side: trade.side,
      entryPrice: trade.entryPrice,
      exitPrice: trade.exitPrice,
      quantity: trade.quantity,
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

    return this.toAggregate(created);
  }

  public async findById(id: string): Promise<TradeAggregate | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await TradeModel.findById(id);
    return doc ? this.toAggregate(doc) : null;
  }

  public async findByUserId(
    criteria: TradeFilterCriteria,
  ): Promise<{ trades: TradeAggregate[]; total: number }> {
    const query: any = { userId: new Types.ObjectId(criteria.userId) };

    if (criteria.symbol) {
      query.symbol = criteria.symbol.toUpperCase().trim();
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
      trades: docs.map((doc) => this.toAggregate(doc)),
      total,
    };
  }

  public async update(trade: TradeAggregate): Promise<TradeAggregate> {
    if (!trade.id || !Types.ObjectId.isValid(trade.id)) {
      throw new TradeNotFoundError(trade.id || 'undefined');
    }

    const updated = await TradeModel.findByIdAndUpdate(
      trade.id,
      {
        symbol: trade.symbol,
        side: trade.side,
        entryPrice: trade.entryPrice,
        exitPrice: trade.exitPrice,
        quantity: trade.quantity,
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

    return this.toAggregate(updated);
  }

  public async delete(id: string, userId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(userId)) return false;

    const res = await TradeModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });

    return (res.deletedCount ?? 0) > 0;
  }

  public async saveAiAnalysis(tradeId: string, analysis: AiAnalysis): Promise<TradeAggregate> {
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

    return this.toAggregate(updated);
  }
}
