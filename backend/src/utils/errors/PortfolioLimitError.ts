export class PortfolioLimitError extends Error {
  public readonly code = 'PORTFOLIO_LIMIT_REACHED';
  public readonly status = 403;

  constructor() {
    super('Le plan gratuit autorise un portefeuille supplémentaire, en plus du portefeuille démo par défaut.');
    this.name = 'PortfolioLimitError';
  }
}
