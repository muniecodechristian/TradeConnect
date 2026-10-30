export class TradeNotFoundError extends Error {
  constructor(tradeId: string) {
    super(`Trade with ID "${tradeId}" was not found.`);
    this.name = 'TradeNotFoundError';
    Object.setPrototypeOf(this, TradeNotFoundError.prototype);
  }
}
