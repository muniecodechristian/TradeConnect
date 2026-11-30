import assert from 'node:assert/strict';
import test from 'node:test';
import { RecordTradeService } from '../src/services/recordTrade.service';
import { TradeRepository } from '../src/types/tradeRepository.types';
import { calculateTradeMetrics } from '../src/utils/tradeCalculations';

test('calculates long-trade gross P&L, risk/reward and adverse slippage', () => {
  const metrics = calculateTradeMetrics({
    side: 'buy',
    entryPrice: 1.1,
    plannedEntryPrice: 1.0995,
    exitPrice: 1.102,
    quantity: 0.1,
    contractSize: 100_000,
    stopLoss: 1.09,
    takeProfit: 1.12,
  });

  assert.deepEqual(metrics, {
    profit: 20,
    riskRewardRatio: 2,
    slippage: 0.0005,
  });
});

test('calculates short-trade risk/reward and treats a better fill as negative slippage', () => {
  const metrics = calculateTradeMetrics({
    side: 'sell',
    entryPrice: 100,
    plannedEntryPrice: 99.5,
    quantity: 2,
    contractSize: 1,
    stopLoss: 105,
    takeProfit: 90,
  });

  assert.deepEqual(metrics, {
    riskRewardRatio: 2,
    slippage: -0.5,
  });
});

test('omits risk/reward when stop and target are on invalid sides of entry', () => {
  const metrics = calculateTradeMetrics({
    side: 'buy',
    entryPrice: 100,
    quantity: 1,
    stopLoss: 101,
    takeProfit: 110,
  });

  assert.deepEqual(metrics, {});
});

test('the record service recalculates P&L and persists the new journal fields', async () => {
  const repository: TradeRepository = {
    save: async (trade) => trade,
    findById: async () => null,
    findByUserId: async () => ({ trades: [], total: 0 }),
    update: async (trade) => trade,
    delete: async () => true,
    saveAiAnalysis: async () => {
      throw new Error('Not used in this test.');
    },
  };
  const service = new RecordTradeService(repository);

  const trade = await service.create({
    userId: 'user-id',
    symbol: 'EURUSD',
    side: 'buy',
    entryPrice: 1.1,
    plannedEntryPrice: 1.0995,
    exitPrice: 1.102,
    quantity: 0.1,
    contractSize: 100_000,
    stopLoss: 1.09,
    takeProfit: 1.12,
    accountName: 'Compte démo',
    strategy: 'Cassure',
    tradeType: 'day',
    profit: -999,
    commission: -1,
    swap: -2,
  });

  assert.equal(trade.netPnL.profit, 20);
  assert.equal(trade.netPnL.value, 17);
  assert.equal(trade.riskRewardRatio, 2);
  assert.equal(trade.slippage, 0.0005);
  assert.equal(trade.accountName, 'Compte démo');
  assert.equal(trade.strategy, 'Cassure');
  assert.equal(trade.tradeType, 'day');
});
