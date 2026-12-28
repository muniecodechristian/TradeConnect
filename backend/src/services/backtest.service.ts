import { Types } from 'mongoose';
import {
  BacktestEquityPointModel,
  BacktestExecutionModel,
  BacktestOrderModel,
  BacktestPositionModel,
  BacktestResultModel,
  BacktestSessionModel,
  IBacktestPosition,
} from '../models/Backtest';

export interface CreateBacktestInput {
  name: string;
  description?: string;
  symbol: string;
  timeframe: '1m' | '5m' | '15m' | '1h' | '4h' | '1d';
  from: number;
  to: number;
  leverage?: 1;
  initialBalance: number;
  replaySpeed?: number;
}

export interface ReplayStepInput {
  cursor: number;
  status?: 'running' | 'paused' | 'completed';
  price?: number;
}

export interface PlaceBacktestOrderInput {
  side: 'buy' | 'sell';
  orderType: 'market' | 'limit';
  quantity: number;
  limitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  price: number;
  time: number;
  commission?: number;
}

export class BacktestNotFoundError extends Error {
  public readonly status = 404;
}

export class BacktestForbiddenError extends Error {
  public readonly status = 403;
}

export class BacktestService {
  private async ownedSession(userId: string, sessionId: string) {
    if (!Types.ObjectId.isValid(sessionId)) throw new BacktestNotFoundError('Backtest session not found.');
    const session = await BacktestSessionModel.findOne({ _id: sessionId, userId }).exec();
    if (!session) throw new BacktestForbiddenError('Backtest session is not available to this user.');
    return session;
  }

  async create(userId: string, input: CreateBacktestInput) {
    const session = await BacktestSessionModel.create({
      userId,
      name: input.name,
      description: input.description ?? '',
      symbol: input.symbol,
      timeframe: input.timeframe,
      from: input.from,
      to: input.to,
      leverage: 1,
      replayCursor: input.from,
      replaySpeed: input.replaySpeed ?? 1,
      status: 'created',
      initialBalance: input.initialBalance,
      balance: input.initialBalance,
      equity: input.initialBalance,
      commission: 0,
    });
    await BacktestEquityPointModel.create({
      sessionId: session._id,
      userId,
      time: input.from,
      balance: input.initialBalance,
      equity: input.initialBalance,
      unrealizedPnL: 0,
    });
    return session;
  }

  async list(userId: string) {
    return BacktestSessionModel.find({ userId }).sort({ createdAt: -1 }).lean().exec();
  }

  async get(userId: string, sessionId: string) {
    const session = await this.ownedSession(userId, sessionId);
    const [positions, orders, executions, equity, result] = await Promise.all([
      BacktestPositionModel.find({ sessionId }).sort({ openedAt: 1 }).lean().exec(),
      BacktestOrderModel.find({ sessionId }).sort({ requestedAt: 1 }).lean().exec(),
      BacktestExecutionModel.find({ sessionId }).sort({ executedAt: 1 }).lean().exec(),
      BacktestEquityPointModel.find({ sessionId }).sort({ time: 1 }).lean().exec(),
      BacktestResultModel.findOne({ sessionId }).lean().exec(),
    ]);
    return { session, positions, orders, executions, equity, result };
  }

  async step(userId: string, sessionId: string, input: ReplayStepInput) {
    const session = await this.ownedSession(userId, sessionId);
    session.replayCursor = Math.max(input.cursor, session.from);
    if (session.replayCursor >= session.to) {
      session.status = 'completed';
    } else if (input.status) {
      session.status = input.status;
    }

    if (typeof input.price === 'number' && Number.isFinite(input.price)) {
      let unrealizedPnL = 0;
      const openPositions = await BacktestPositionModel.find({ sessionId, status: 'open' }).exec();

      for (const position of openPositions) {
        const positionPnL = (input.price - position.entryPrice) * position.quantity
          * (position.side === 'buy' ? 1 : -1);
        position.unrealizedPnL = positionPnL;
        unrealizedPnL += positionPnL;

        const stopTriggered = position.stopLoss !== undefined
          && ((position.side === 'buy' && input.price <= position.stopLoss)
            || (position.side === 'sell' && input.price >= position.stopLoss));
        const takeTriggered = position.takeProfit !== undefined
          && ((position.side === 'buy' && input.price >= position.takeProfit)
            || (position.side === 'sell' && input.price <= position.takeProfit));

        if (stopTriggered || takeTriggered) {
          await this.closePosition(session, position, input.price, stopTriggered ? 'stopLoss' : 'takeProfit');
          unrealizedPnL -= positionPnL;
        } else {
          await position.save();
        }
      }

      session.equity = session.balance + unrealizedPnL;
      await session.save();
      await BacktestEquityPointModel.updateOne(
        { sessionId, time: session.replayCursor },
        {
          $set: {
            sessionId,
            userId,
            time: session.replayCursor,
            balance: session.balance,
            equity: session.equity,
            unrealizedPnL,
          },
        },
        { upsert: true },
      );
    } else {
      await session.save();
    }

    return session;
  }

  async placeOrder(userId: string, sessionId: string, input: PlaceBacktestOrderInput) {
    const session = await this.ownedSession(userId, sessionId);
    if (session.status === 'completed') throw new Error('A completed backtest session cannot accept orders.');

    const order = await BacktestOrderModel.create({
      sessionId,
      userId,
      side: input.side,
      orderType: input.orderType,
      symbol: session.symbol,
      quantity: input.quantity,
      limitPrice: input.limitPrice,
      stopLoss: input.stopLoss,
      takeProfit: input.takeProfit,
      status: 'pending',
      requestedAt: input.time,
    });

    const fillPrice = input.orderType === 'market'
      ? input.price
      : (input.limitPrice && ((input.side === 'buy' && input.limitPrice >= input.price)
        || (input.side === 'sell' && input.limitPrice <= input.price))
        ? input.limitPrice
        : null);

    if (fillPrice === null) return { order, position: null };

    const commission = input.commission ?? 0;
    const position = await BacktestPositionModel.create({
      sessionId,
      userId,
      side: input.side,
      symbol: session.symbol,
      quantity: input.quantity,
      entryPrice: fillPrice,
      stopLoss: input.stopLoss,
      takeProfit: input.takeProfit,
      openedAt: input.time,
      status: 'open',
      unrealizedPnL: 0,
      realizedPnL: 0,
    });

    order.status = 'filled';
    order.filledAt = input.time;
    order.fillPrice = fillPrice;
    await order.save();

    await BacktestExecutionModel.create({
      sessionId,
      userId,
      positionId: position._id,
      side: input.side,
      symbol: session.symbol,
      quantity: input.quantity,
      price: fillPrice,
      pnl: 0,
      commission,
      executedAt: input.time,
      reason: input.orderType,
    });

    session.commission += commission;
    session.balance -= commission;
    await session.save();

    return { order, position };
  }

  private async closePosition(
    session: InstanceType<typeof BacktestSessionModel>,
    position: IBacktestPosition & { save: () => Promise<unknown>; _id: Types.ObjectId },
    price: number,
    reason: 'market' | 'stopLoss' | 'takeProfit' | 'sessionEnd',
  ) {
    const pnl = (price - position.entryPrice) * position.quantity
      * (position.side === 'buy' ? 1 : -1);
    position.status = 'closed';
    position.realizedPnL = pnl;
    position.unrealizedPnL = 0;
    position.closedAt = session.replayCursor;
    position.closePrice = price;
    position.closeReason = reason;
    await position.save();

    session.balance += pnl;
    await BacktestExecutionModel.create({
      sessionId: session._id,
      userId: session.userId,
      positionId: position._id,
      side: position.side === 'buy' ? 'sell' : 'buy',
      symbol: position.symbol,
      quantity: position.quantity,
      price,
      pnl,
      commission: 0,
      executedAt: session.replayCursor,
      reason,
    });
  }

  async complete(userId: string, sessionId: string) {
    const session = await this.ownedSession(userId, sessionId);
    const openPositions = await BacktestPositionModel.find({ sessionId, status: 'open' }).exec();
    for (const position of openPositions as Array<IBacktestPosition & { save: () => Promise<unknown>; _id: Types.ObjectId }>) {
      await this.closePosition(session, position, position.entryPrice, 'sessionEnd');
    }

    session.status = 'completed';
    await session.save();

    const executions = await BacktestExecutionModel.find({ sessionId }).lean().exec();
    const grossPnL = executions.reduce((total, execution) => total + execution.pnl, 0);
    const netPnL = grossPnL - session.commission;
    const closedPnls = executions.filter((execution) => execution.pnl !== 0).map((execution) => execution.pnl);
    const equityPoints = await BacktestEquityPointModel.find({ sessionId }).sort({ time: 1 }).lean().exec();

    let peak = session.initialBalance;
    let maxDrawdown = 0;
    for (const point of equityPoints) {
      peak = Math.max(peak, point.equity);
      maxDrawdown = Math.max(maxDrawdown, peak - point.equity);
    }

    const result = await BacktestResultModel.findOneAndUpdate(
      { sessionId },
      {
        $set: {
          sessionId,
          userId,
          initialBalance: session.initialBalance,
          finalBalance: session.balance,
          finalEquity: session.equity,
          grossPnL,
          netPnL,
          commission: session.commission,
          winCount: closedPnls.filter((pnl) => pnl > 0).length,
          lossCount: closedPnls.filter((pnl) => pnl < 0).length,
          maxDrawdown,
          returnPercent: session.initialBalance > 0
            ? (netPnL / session.initialBalance) * 100
            : 0,
          calculatedAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );

    return result;
  }

  async remove(userId: string, sessionId: string) {
    const session = await this.ownedSession(userId, sessionId);
    await Promise.all([
      BacktestPositionModel.deleteMany({ sessionId: session._id, userId }).exec(),
      BacktestOrderModel.deleteMany({ sessionId: session._id, userId }).exec(),
      BacktestExecutionModel.deleteMany({ sessionId: session._id, userId }).exec(),
      BacktestEquityPointModel.deleteMany({ sessionId: session._id, userId }).exec(),
      BacktestResultModel.deleteOne({ sessionId: session._id, userId }).exec(),
      BacktestSessionModel.deleteOne({ _id: session._id, userId }).exec(),
    ]);
  }
}
