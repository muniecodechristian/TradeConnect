import { TradeSide } from '../models/TradeRecord';

export interface TradeCalculationInput {
  side: TradeSide;
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  contractSize?: number;
  stopLoss?: number;
  takeProfit?: number;
  plannedEntryPrice?: number;
}

export interface TradeCalculations {
  profit?: number;
  riskRewardRatio?: number;
  slippage?: number;
}

function round(value: number): number {
  return Math.round(value * 100_000_000) / 100_000_000;
}

export function calculateTradeMetrics(input: TradeCalculationInput): TradeCalculations {
  const direction = input.side === 'buy' ? 1 : -1;
  const metrics: TradeCalculations = {};

  if (input.exitPrice !== undefined && input.contractSize !== undefined) {
    metrics.profit = round(
      (input.exitPrice - input.entryPrice) * input.quantity * input.contractSize * direction,
    );
  }

  if (input.stopLoss !== undefined && input.takeProfit !== undefined) {
    const risk = input.side === 'buy'
      ? input.entryPrice - input.stopLoss
      : input.stopLoss - input.entryPrice;
    const reward = input.side === 'buy'
      ? input.takeProfit - input.entryPrice
      : input.entryPrice - input.takeProfit;

    if (risk > 0 && reward >= 0) metrics.riskRewardRatio = round(reward / risk);
  }

  if (input.plannedEntryPrice !== undefined) {
    metrics.slippage = round((input.entryPrice - input.plannedEntryPrice) * direction);
  }

  return metrics;
}
