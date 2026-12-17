import assert from 'node:assert/strict';
import test from 'node:test';
import { parseTranscriptJsonl } from '../src/core/transcript.js';

test('parseTranscriptJsonl extracts only usage metadata and ignores malformed lines', () => {
  const sample = [
    JSON.stringify({ type: 'USER_INPUT', content: 'secret prompt text' }),
    'not-valid-json',
    JSON.stringify({
      type: 'PLANNER_RESPONSE',
      model: 'gemini-4-hydrogen-medium',
      created_at: '2026-12-17T12:35:34Z',
      input_tokens: 14189,
      cache_read_tokens: 26456,
      output_tokens: 859,
      content: 'secret assistant text',
      thinking: 'secret reasoning',
    }),
  ].join('\n');

  const parsed = parseTranscriptJsonl(sample, 'conv-abc', '/fake/path');
  assert.equal(parsed.malformedLines, 1);
  assert.equal(parsed.hasCacheReadData, true);
  assert.equal(parsed.hasCacheWriteData, false);
  assert.equal(parsed.events.length, 1);

  const event = parsed.events[0]!;
  assert.equal(event.model, 'gemini-4-hydrogen-medium');
  assert.equal(event.inputTokens, 14189);
  assert.equal(event.cacheReadTokens, 26456);
  assert.equal(event.outputTokens, 859);
  assert.equal('content' in event, false);
  assert.equal('thinking' in event, false);
});
