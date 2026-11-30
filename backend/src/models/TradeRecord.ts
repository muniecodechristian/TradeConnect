import { NetPnL } from './NetPnL';
import { UserNotes } from './UserNotes';
import { AiAnalysis } from './AiAnalysis';

export type TradeSide = 'buy' | 'sell';
export type TradeSource = 'manual' | 'metaapi' | 'webhook' | 'screenshot';
export type TradeType = 'scalping' | 'day' | 'swing';

export interface TradeProps {
  id?: string;
  userId: string;
  portfolioId?: string;
  accountName?: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  plannedEntryPrice?: number;
  exitPrice?: number;
  quantity: number;
  contractSize?: number;
  stopLoss?: number;
  takeProfit?: number;
  riskRewardRatio?: number;
  slippage?: number;
  strategy?: string;
  tradeType?: TradeType;
  netPnL?: NetPnL;
  userNotes?: UserNotes;
  aiAnalysis?: AiAnalysis;
  openedAt: Date;
  closedAt?: Date;
  source?: TradeSource;
  createdAt?: Date;
  updatedAt?: Date;
}

export class TradeRecord {
  private readonly _id?: string;
  private readonly _userId: string;
  private _portfolioId?: string;
  private _accountName?: string;
  private _symbol: string;
  private _side: TradeSide;
  private _entryPrice: number;
  private _plannedEntryPrice?: number;
  private _exitPrice?: number;
  private _quantity: number;
  private _contractSize?: number;
  private _stopLoss?: number;
  private _takeProfit?: number;
  private _riskRewardRatio?: number;
  private _slippage?: number;
  private _strategy?: string;
  private _tradeType?: TradeType;
  private _netPnL: NetPnL;
  private _userNotes: UserNotes;
  private _aiAnalysis?: AiAnalysis;
  private _openedAt: Date;
  private _closedAt?: Date;
  private _source: TradeSource;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: TradeProps) {
    if (!props.userId) throw new Error('UserId is required for a Trade.');
    if (!props.symbol) throw new Error('Symbol is required for a Trade.');
    if (props.entryPrice < 0) throw new Error('Entry price must be non-negative.');
    if (props.quantity <= 0) throw new Error('Quantity must be greater than zero.');

    this._id = props.id;
    this._userId = props.userId;
    this._portfolioId = props.portfolioId;
    this._accountName = props.accountName;
    this._symbol = props.symbol.toUpperCase().trim();
    this._side = props.side;
    this._entryPrice = props.entryPrice;
    this._plannedEntryPrice = props.plannedEntryPrice;
    this._exitPrice = props.exitPrice;
    this._quantity = props.quantity;
    this._contractSize = props.contractSize;
    this._stopLoss = props.stopLoss;
    this._takeProfit = props.takeProfit;
    this._riskRewardRatio = props.riskRewardRatio;
    this._slippage = props.slippage;
    this._strategy = props.strategy;
    this._tradeType = props.tradeType;
    this._netPnL = props.netPnL || new NetPnL(0, 0, 0);
    this._userNotes = props.userNotes || new UserNotes();
    this._aiAnalysis = props.aiAnalysis;
    this._openedAt = props.openedAt || new Date();
    this._closedAt = props.closedAt;
    this._source = props.source || 'manual';
    this._createdAt = props.createdAt || new Date();
    this._updatedAt = props.updatedAt || new Date();
  }

  public get id(): string | undefined {
    return this._id;
  }

  public get userId(): string {
    return this._userId;
  }

  public get portfolioId(): string | undefined {
    return this._portfolioId;
  }

  public get accountName(): string | undefined {
    return this._accountName;
  }

  public get symbol(): string {
    return this._symbol;
  }

  public get side(): TradeSide {
    return this._side;
  }

  public get entryPrice(): number {
    return this._entryPrice;
  }

  public get plannedEntryPrice(): number | undefined {
    return this._plannedEntryPrice;
  }

  public get exitPrice(): number | undefined {
    return this._exitPrice;
  }

  public get quantity(): number {
    return this._quantity;
  }

  public get contractSize(): number | undefined {
    return this._contractSize;
  }

  public get stopLoss(): number | undefined {
    return this._stopLoss;
  }

  public get takeProfit(): number | undefined {
    return this._takeProfit;
  }

  public get riskRewardRatio(): number | undefined {
    return this._riskRewardRatio;
  }

  public get slippage(): number | undefined {
    return this._slippage;
  }

  public get strategy(): string | undefined {
    return this._strategy;
  }

  public get tradeType(): TradeType | undefined {
    return this._tradeType;
  }

  public get netPnL(): NetPnL {
    return this._netPnL;
  }

  public get userNotes(): UserNotes {
    return this._userNotes;
  }

  public get aiAnalysis(): AiAnalysis | undefined {
    return this._aiAnalysis;
  }

  public get openedAt(): Date {
    return this._openedAt;
  }

  public get closedAt(): Date | undefined {
    return this._closedAt;
  }

  public get source(): TradeSource {
    return this._source;
  }

  public get createdAt(): Date {
    return this._createdAt;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public hasAiAnalysis(): boolean {
    return Boolean(this._aiAnalysis && this._aiAnalysis.summary);
  }

  public attachAiAnalysis(analysis: AiAnalysis): void {
    this._aiAnalysis = analysis;
    this._updatedAt = new Date();
  }

  public updateFinancials(profit: number, commission: number = 0, swap: number = 0, exitPrice?: number, closedAt?: Date): void {
    this._netPnL = new NetPnL(profit, commission, swap);
    if (exitPrice !== undefined) this._exitPrice = exitPrice;
    if (closedAt) this._closedAt = closedAt;
    this._updatedAt = new Date();
  }

  public updateNotes(notes: UserNotes): void {
    this._userNotes = notes;
    this._updatedAt = new Date();
  }

  public toJSON() {
    return {
      id: this._id,
      userId: this._userId,
      portfolioId: this._portfolioId,
      accountName: this._accountName,
      symbol: this._symbol,
      side: this._side,
      entryPrice: this._entryPrice,
      plannedEntryPrice: this._plannedEntryPrice,
      exitPrice: this._exitPrice,
      quantity: this._quantity,
      contractSize: this._contractSize,
      stopLoss: this._stopLoss,
      takeProfit: this._takeProfit,
      riskRewardRatio: this._riskRewardRatio,
      slippage: this._slippage,
      strategy: this._strategy,
      tradeType: this._tradeType,
      profit: this._netPnL.profit,
      commission: this._netPnL.commission,
      swap: this._netPnL.swap,
      netPnL: this._netPnL.value,
      emotion: this._userNotes.emotion,
      followedPlan: this._userNotes.followedPlan,
      notes: this._userNotes.notes,
      setup: this._userNotes.setup,
      timeframe: this._userNotes.timeframe,
      aiAnalysis: this._aiAnalysis ? this._aiAnalysis.toJSON() : null,
      openedAt: this._openedAt,
      closedAt: this._closedAt,
      source: this._source,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
    };
  }
}
