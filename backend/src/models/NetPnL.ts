export class NetPnL {
  private readonly _profit: number;
  private readonly _commission: number;
  private readonly _swap: number;
  private readonly _netValue: number;

  constructor(profit: number, commission: number = 0, swap: number = 0) {
    if (isNaN(profit) || isNaN(commission) || isNaN(swap)) {
      throw new Error('Profit, commission and swap must be valid numbers.');
    }
    this._profit = Math.round(profit * 100) / 100;
    this._commission = Math.round(commission * 100) / 100;
    this._swap = Math.round(swap * 100) / 100;
    // Net PnL = Profit + Commission + Swap
    this._netValue = Math.round((this._profit + this._commission + this._swap) * 100) / 100;
  }

  public get profit(): number {
    return this._profit;
  }

  public get commission(): number {
    return this._commission;
  }

  public get swap(): number {
    return this._swap;
  }

  public get value(): number {
    return this._netValue;
  }

  public isProfitable(): boolean {
    return this._netValue > 0;
  }

  public isBreakeven(): boolean {
    return this._netValue === 0;
  }

  public isLoss(): boolean {
    return this._netValue < 0;
  }

  public toJSON() {
    return {
      profit: this._profit,
      commission: this._commission,
      swap: this._swap,
      netPnL: this._netValue,
    };
  }
}
