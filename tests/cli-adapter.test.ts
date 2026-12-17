import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAgyUsageJson, parseCliStatusLinePayload } from '../src/core/cli-adapter.js';

test('parseCliStatusLinePayload extracts usage and quota when provided', () => {
  const json = JSON.stringify({
    conversation_id: 'cli-conv-1',
    model: { id: 'gemini-4-neon-medium', display_name: 'Gemini 4 Neon (Medium)' },
    context_window: {
      current_usage: {
        input_tokens: 12000,
        output_tokens: 450,
        cache_creation_input_tokens: 500,
        cache_read_input_tokens: 8000,
      },
    },
    quota: {
      'gemini-weekly': { remaining_fraction: 0.85 },
    },
  });

  const parsed = parseCliStatusLinePayload(json, '2026-12-17T12:00:00Z');
  assert.equal(parsed.conversationId, 'cli-conv-1');
  assert.ok(parsed.event);
  assert.equal(parsed.event.cacheWriteTokens, 500);
  assert.equal(parsed.quota.available, true);
  assert.equal(parsed.quota.summaryText, 'gemini-weekly: 85%');
});

test('parseCliStatusLinePayload handles invalid JSON gracefully', () => {
  const parsed = parseCliStatusLinePayload('{bad');
  assert.equal(parsed.event, null);
  assert.equal(parsed.quota.available, false);
});

test('parseAgyUsageJson extracts 5h and weekly Gemini limits', () => {
  const json = JSON.stringify({
    quotas: [
      { model_group: 'Gemini Models', limit: 'Weekly limit', remaining_percent: 20, reset_in_seconds: 205200 },
      { model_group: 'Gemini Models', limit: '5h limit', remaining_percent: 72, reset_in_seconds: 1740 },
      { model_group: 'Claude and GPT models', limit: 'Weekly limit', remaining_percent: 100 },
    ],
  });

  const parsed = parseAgyUsageJson(json);
  assert.equal(parsed.available, true);
  assert.equal(parsed.source, 'agy_cli');
  assert.equal(parsed.fiveHour?.remainingPercent, 72);
  assert.equal(parsed.weekly?.remainingPercent, 20);
});
