import assert from 'node:assert/strict';
import test from 'node:test';
import {
  nanoUsdToDisplayNumber,
  priceUsageEvent,
  resolveCanonicalModelId,
} from '../src/core/pricing.js';

test('resolveCanonicalModelId strips Antigravity effort suffixes and aliases', () => {
  assert.equal(resolveCanonicalModelId('gemini-4-hydrogen-medium'), 'gemini-4-hydrogen');
  assert.equal(resolveCanonicalModelId('gemini-4-neon-xhigh'), 'gemini-4-neon');
  assert.equal(resolveCanonicalModelId('Gemini 4 Carbon (High)'), 'gemini-4-carbon');
  assert.equal(resolveCanonicalModelId('gemini-3.1-pro-preview-customtools'), 'gemini-3.1-pro-preview');
  assert.equal(resolveCanonicalModelId('claude-sonnet-5-5'), null);
});

test('priceUsageEvent calculates exact nano-USD without float drift', () => {
  // 1,000,000 uncached input @ $1.50/1M = $1.50 (1_500_000_000n)
  // 1,000,000 cache read @ $0.075/1M = $0.075 (75_000_000n)
  // 100,000 output @ $7.50/1M = $0.75 (750_000_000n)
  const res = priceUsageEvent({
    model: 'gemini-4-hydrogen-medium',
    timestampIso: '2026-12-17T12:35:31Z',
    inputTokens: 1_000_000,
    cacheReadTokens: 1_000_000,
    outputTokens: 100_000,
  });

  assert.equal(res.priced, true);
  assert.equal(res.inputCostNano, 1_500_000_000n);
  assert.equal(res.cacheReadCostNano, 75_000_000n);
  assert.equal(res.outputCostNano, 750_000_000n);
  assert.equal(res.totalCostNano, 2_325_000_000n);
  assert.equal(res.cacheSavingsNano, 1_425_000_000n);
  assert.equal(nanoUsdToDisplayNumber(res.totalCostNano), 2.325);
});

test('priceUsageEvent handles large token counts without BigInt overflow', () => {
  const res = priceUsageEvent({
    model: 'gemini-4-carbon',
    timestampIso: '2026-12-17T12:00:00Z',
    inputTokens: 10_000_000_000, // 10B tokens
    cacheReadTokens: 0,
    outputTokens: 1_000_000_000,
  });

  assert.equal(res.priced, true);
  assert.equal(res.inputCostNano, 40_000_000_000_000n);
  assert.equal(res.outputCostNano, 20_000_000_000_000n);
  assert.equal(res.totalCostNano, 60_000_000_000_000n);
});

test('priceUsageEvent switches Gemini 3.8 Flash rate at 2027-01-01 boundary', () => {
  const before = priceUsageEvent({
    model: 'gemini-3.8-flash',
    timestampIso: '2026-12-31T23:59:59Z',
    inputTokens: 1_000_000,
    cacheReadTokens: 0,
    outputTokens: 1_000_000,
  });
  const after = priceUsageEvent({
    model: 'gemini-3.8-flash',
    timestampIso: '2027-01-01T00:00:00Z',
    inputTokens: 1_000_000,
    cacheReadTokens: 0,
    outputTokens: 1_000_000,
  });

  assert.equal(before.totalCostNano, 4_500_000_000n); // $0.75 + $3.75
  assert.equal(after.totalCostNano, 9_000_000_000n); // $1.50 + $7.50
});

test('priceUsageEvent applies Gemini 4 cache write 1.25x starting 2027-01-12', () => {
  const before = priceUsageEvent({
    model: 'gemini-4-hydrogen',
    timestampIso: '2027-01-11T23:59:59Z',
    inputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 1_000_000,
    outputTokens: 0,
  });
  const after = priceUsageEvent({
    model: 'gemini-4-hydrogen',
    timestampIso: '2027-01-12T00:00:00Z',
    inputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 1_000_000,
    outputTokens: 0,
  });

  assert.equal(before.cacheWriteCostNano, 0n);
  assert.equal(after.cacheWriteCostNano, 1_875_000_000n); // 1.25 * $1.50 = $1.875
});

test('priceUsageEvent applies <=200k vs >200k context tiers on Gemini 3.1 Pro Preview', () => {
  const std = priceUsageEvent({
    model: 'gemini-3.1-pro-preview',
    timestampIso: '2026-12-17T12:00:00Z',
    inputTokens: 150_000,
    cacheReadTokens: 50_000, // total 200,000 -> standard
    outputTokens: 10_000,
  });
  const longCtx = priceUsageEvent({
    model: 'gemini-3.1-pro-preview',
    timestampIso: '2026-12-17T12:00:00Z',
    inputTokens: 150_001,
    cacheReadTokens: 50_000, // total 200,001 -> long context
    outputTokens: 10_000,
  });

  assert.equal(std.contextTier, 'standard');
  assert.equal(longCtx.contextTier, 'long_gt_200k');
  assert.equal(longCtx.outputCostNano, 180_000_000n); // 10k * $18/1M
});

test('priceUsageEvent applies 50% discount for Batch and Flex tiers', () => {
  const batch = priceUsageEvent({
    model: 'gemini-4-carbon',
    timestampIso: '2026-12-17T12:00:00Z',
    inputTokens: 1_000_000,
    cacheReadTokens: 0,
    outputTokens: 1_000_000,
    serviceTier: 'batch',
  });
  assert.equal(batch.inputCostNano, 2_000_000_000n);
  assert.equal(batch.outputCostNano, 10_000_000_000n);
});

test('priceUsageEvent never guesses unknown models', () => {
  const unknown = priceUsageEvent({
    model: 'unknown-partner-model',
    timestampIso: '2026-12-17T12:00:00Z',
    inputTokens: 5000,
    cacheReadTokens: 1000,
    outputTokens: 500,
  });
  assert.equal(unknown.priced, false);
  assert.equal(unknown.totalCostNano, 0n);
  assert.equal(unknown.unpricedReason, 'unknown_model');
});
