import assert from 'node:assert/strict';
import test from 'node:test';
import { assertPortfolioCreationAllowed } from '../src/services/portfolio.service';
import { PortfolioLimitError } from '../src/utils/errors/PortfolioLimitError';

test('free plans can create one additional portfolio besides the default demo', () => {
  assert.doesNotThrow(() => assertPortfolioCreationAllowed('free', 0));
  assert.throws(() => assertPortfolioCreationAllowed('free', 1), PortfolioLimitError);
  assert.throws(() => assertPortfolioCreationAllowed('free', 2), PortfolioLimitError);
});

test('pro plans are not subject to the free portfolio limit', () => {
  assert.doesNotThrow(() => assertPortfolioCreationAllowed('pro', 0));
  assert.doesNotThrow(() => assertPortfolioCreationAllowed('pro', 3));
});
