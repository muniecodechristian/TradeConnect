import { Schema, model, Types } from 'mongoose';

export interface IBacktestSession {
  userId: Types.ObjectId;
  name: string;
  description?: string;
  symbol: string;
  timeframe: '1m' | '5m' | '15m' | '1h' | '4h' | '1d';
  from: number;
  to: number;
  leverage: number;
  replayCursor: number;
  replaySpeed: number;
  status: 'created' | 'running' | 'paused' | 'completed';
  initialBalance: number;
  balance: number;
  equity: number;
  commission: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IBacktestPosition {
  sessionId: Types.ObjectId;
  userId: Types.ObjectId;
  side: 'buy' | 'sell';
  symbol: string;
  quantity: number;
  entryPrice: number;
  stopLoss?: number;
  takeProfit?: number;
  openedAt: number;
  status: 'open' | 'closed';
  unrealizedPnL: number;
  realizedPnL: number;
  closedAt?: number;
  closePrice?: number;
  closeReason?: 'market' | 'stopLoss' | 'takeProfit' | 'sessionEnd';
}

export interface IBacktestOrder {
  sessionId: Types.ObjectId;
  userId: Types.ObjectId;
  side: 'buy' | 'sell';
  orderType: 'market' | 'limit';
  symbol: string;
  quantity: number;
  limitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  status: 'pending' | 'filled' | 'cancelled';
  requestedAt: number;
  filledAt?: number;
  fillPrice?: number;
}

export interface IBacktestExecution {
  sessionId: Types.ObjectId;
  userId: Types.ObjectId;
  positionId: Types.ObjectId;
  side: 'buy' | 'sell';
  symbol: string;
  quantity: number;
  price: number;
  pnl: number;
  commission: number;
  executedAt: number;
  reason: 'market' | 'limit' | 'stopLoss' | 'takeProfit' | 'sessionEnd';
}

export interface IBacktestEquityPoint {
  sessionId: Types.ObjectId;
  userId: Types.ObjectId;
  time: number;
  balance: number;
  equity: number;
  unrealizedPnL: number;
}

export interface IBacktestResult {
  sessionId: Types.ObjectId;
  userId: Types.ObjectId;
  initialBalance: number;
  finalBalance: number;
  finalEquity: number;
  grossPnL: number;
  netPnL: number;
  commission: number;
  winCount: number;
  lossCount: number;
  maxDrawdown: number;
  returnPercent: number;
  calculatedAt: Date;
}

const sessionSchema = new Schema<IBacktestSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, trim: true, maxlength: 120, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    timeframe: { type: String, required: true, enum: ['1m', '5m', '15m', '1h', '4h', '1d'], index: true },
    from: { type: Number, required: true },
    to: { type: Number, required: true },
    leverage: { type: Number, required: true, default: 1, min: 1, max: 1, immutable: true },
    replayCursor: { type: Number, required: true, default: 0 },
    replaySpeed: { type: Number, required: true, min: 0.25, max: 100, default: 1 },
    status: { type: String, required: true, enum: ['created', 'running', 'paused', 'completed'], default: 'created', index: true },
    initialBalance: { type: Number, required: true, min: 0 },
    balance: { type: Number, required: true, min: 0 },
    equity: { type: Number, required: true, min: 0 },
    commission: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true, collection: 'backtest_sessions' },
);
sessionSchema.index({ userId: 1, createdAt: -1 });

const positionSchema = new Schema<IBacktestPosition>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'BacktestSession', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    side: { type: String, required: true, enum: ['buy', 'sell'] },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    entryPrice: { type: Number, required: true, min: 0 },
    stopLoss: { type: Number, min: 0 },
    takeProfit: { type: Number, min: 0 },
    openedAt: { type: Number, required: true },
    status: { type: String, required: true, enum: ['open', 'closed'], default: 'open', index: true },
    unrealizedPnL: { type: Number, required: true, default: 0 },
    realizedPnL: { type: Number, required: true, default: 0 },
    closedAt: { type: Number },
    closePrice: { type: Number, min: 0 },
    closeReason: { type: String, enum: ['market', 'stopLoss', 'takeProfit', 'sessionEnd'] },
  },
  { versionKey: false, collection: 'backtest_positions' },
);
positionSchema.index({ sessionId: 1, status: 1 });

const orderSchema = new Schema<IBacktestOrder>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'BacktestSession', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    side: { type: String, required: true, enum: ['buy', 'sell'] },
    orderType: { type: String, required: true, enum: ['market', 'limit'] },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    limitPrice: { type: Number, min: 0 },
    stopLoss: { type: Number, min: 0 },
    takeProfit: { type: Number, min: 0 },
    status: { type: String, required: true, enum: ['pending', 'filled', 'cancelled'], default: 'pending', index: true },
    requestedAt: { type: Number, required: true },
    filledAt: { type: Number },
    fillPrice: { type: Number, min: 0 },
  },
  { versionKey: false, collection: 'backtest_orders' },
);

const executionSchema = new Schema<IBacktestExecution>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'BacktestSession', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    positionId: { type: Schema.Types.ObjectId, ref: 'BacktestPosition', required: true },
    side: { type: String, required: true, enum: ['buy', 'sell'] },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },
    pnl: { type: Number, required: true },
    commission: { type: Number, required: true, min: 0, default: 0 },
    executedAt: { type: Number, required: true, index: true },
    reason: { type: String, required: true, enum: ['market', 'limit', 'stopLoss', 'takeProfit', 'sessionEnd'] },
  },
  { versionKey: false, collection: 'backtest_executions' },
);

const equitySchema = new Schema<IBacktestEquityPoint>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'BacktestSession', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    time: { type: Number, required: true },
    balance: { type: Number, required: true },
    equity: { type: Number, required: true },
    unrealizedPnL: { type: Number, required: true },
  },
  { versionKey: false, collection: 'backtest_equity_points' },
);
equitySchema.index({ sessionId: 1, time: 1 }, { unique: true });

const resultSchema = new Schema<IBacktestResult>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'BacktestSession', required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    initialBalance: { type: Number, required: true },
    finalBalance: { type: Number, required: true },
    finalEquity: { type: Number, required: true },
    grossPnL: { type: Number, required: true },
    netPnL: { type: Number, required: true },
    commission: { type: Number, required: true, min: 0 },
    winCount: { type: Number, required: true, min: 0 },
    lossCount: { type: Number, required: true, min: 0 },
    maxDrawdown: { type: Number, required: true, min: 0 },
    returnPercent: { type: Number, required: true },
  },
  { timestamps: false, collection: 'backtest_results' },
);

export const BacktestSessionModel = model<IBacktestSession>('BacktestSession', sessionSchema);
export const BacktestPositionModel = model<IBacktestPosition>('BacktestPosition', positionSchema);
export const BacktestOrderModel = model<IBacktestOrder>('BacktestOrder', orderSchema);
export const BacktestExecutionModel = model<IBacktestExecution>('BacktestExecution', executionSchema);
export const BacktestEquityPointModel = model<IBacktestEquityPoint>('BacktestEquityPoint', equitySchema);
export const BacktestResultModel = model<IBacktestResult>('BacktestResult', resultSchema);
