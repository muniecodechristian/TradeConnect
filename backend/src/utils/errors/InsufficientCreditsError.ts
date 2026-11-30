export class InsufficientCreditsError extends Error {
  constructor(message: string = 'Insufficient credits to perform AI coaching analysis. Please recharge your account.') {
    super(message);
    this.name = 'InsufficientCreditsError';
    Object.setPrototypeOf(this, InsufficientCreditsError.prototype);
  }
}
