import assert from 'node:assert/strict';
import test from 'node:test';
import { aggregatePulseReport } from '../src/core/aggregator.js';

test('aggregatePulseReport computes cache hit rate, savings, and unpriced calls accurately', () => {
  const report = aggregatePulseReport({
    conversationId: 'conv-1',
    dataSource: 'fixture',
    hasCacheReadData: true,
    hasCacheWriteData: false,
    events: [
      {
        model: 'gemini-4-hydrogen-medium',
        timestampIso: '2026-12-17T12:00:00Z',
        inputTokens: 10_000,
        cacheReadTokens: 30_000,
        outputTokens: 1_000,
      },
      {
        model: 'unknown-model-x',
        timestampIso: '2026-12-17T12:01:00Z',
        inputTokens: 5_000,
        cacheReadTokens: 0,
        outputTokens: 500,
      },
    ],
  });

  assert.equal(report.hasData, true);
  assert.equal(report.callCount, 2);
  assert.equal(report.pricedCallCount, 1);
  assert.equal(report.unpricedCallCount, 1);
  assert.deepEqual(report.unpricedModels, ['unknown-model-x']);
  assert.equal(report.tokens.uncachedInput, '15000');
  assert.equal(report.tokens.cacheRead, '30000');
  assert.equal(report.tokens.cacheWrite, null);
  assert.equal(report.tokens.output, '1500');
  // 30,000 / (15,000 + 30,000) = 66.66%
  assert.equal(report.cacheHitRatePercent, 66.66);
});

test('aggregatePulseReport omits cache metrics when source lacks cache data', () => {
  const report = aggregatePulseReport({
    conversationId: 'conv-2',
    dataSource: 'fixture',
    hasCacheReadData: false,
    hasCacheWriteData: false,
    events: [
      {
        model: 'gemini-4-neon',
        timestampIso: '2026-12-17T12:00:00Z',
        inputTokens: 1_000,
        cacheReadTokens: 0,
        outputTokens: 200,
      },
    ],
  });

  assert.equal(report.cacheHitRatePercent, null);
  assert.equal(report.costs.cacheSavingsUsd, null);
  assert.equal(report.tokens.cacheWrite, null);
});
