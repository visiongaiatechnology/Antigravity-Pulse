import type { UsageEvent } from './pricing.js';

export interface CliStatusLinePayload {
  conversation_id?: string;
  model?: {
    id?: string;
    display_name?: string;
  } | null;
  context_window?: {
    current_usage?: {
      input_tokens?: number;
      output_tokens?: number;
      cache_creation_input_tokens?: number;
      cache_read_input_tokens?: number;
    };
  };
  quota?: Record<
    string,
    {
      remaining_fraction?: number;
      reset_time?: string;
    }
  >;
}

export interface CliUsageSnapshot {
  available: boolean;
  source: 'agy_cli' | 'unavailable';
  summaryText: string | null;
}

/**
 * Parses an Antigravity CLI `statusLine` JSON payload into a UsageEvent + quota snapshot.
 * Never fabricates missing values.
 */
export function parseCliStatusLinePayload(
  rawJson: string,
  timestampIso: string = new Date().toISOString(),
): { event: UsageEvent | null; quota: CliUsageSnapshot; conversationId: string | null } {
  let payload: CliStatusLinePayload;
  try {
    payload = JSON.parse(rawJson) as CliStatusLinePayload;
  } catch {
    return {
      event: null,
      quota: { available: false, source: 'unavailable', summaryText: null },
      conversationId: null,
    };
  }

  const conversationId = typeof payload.conversation_id === 'string' ? payload.conversation_id : null;
  const modelId = payload.model?.id ?? payload.model?.display_name ?? null;
  const current = payload.context_window?.current_usage;

  let event: UsageEvent | null = null;
  if (
    modelId &&
    current &&
    typeof current.input_tokens === 'number' &&
    typeof current.output_tokens === 'number'
  ) {
    event = {
      model: modelId,
      timestampIso,
      inputTokens: current.input_tokens,
      cacheReadTokens: typeof current.cache_read_input_tokens === 'number' ? current.cache_read_input_tokens : 0,
      outputTokens: current.output_tokens,
      cacheWriteTokens:
        typeof current.cache_creation_input_tokens === 'number'
          ? current.cache_creation_input_tokens
          : null,
      serviceTier: 'standard',
    };
  }

  let quota: CliUsageSnapshot = { available: false, source: 'unavailable', summaryText: null };
  if (payload.quota && typeof payload.quota === 'object') {
    const entries = Object.entries(payload.quota);
    if (entries.length > 0) {
      const parts = entries
        .filter(([, v]) => typeof v?.remaining_fraction === 'number')
        .map(([k, v]) => `${k}: ${Math.round((v.remaining_fraction ?? 0) * 100)}%`);
      if (parts.length > 0) {
        quota = {
          available: true,
          source: 'agy_cli',
          summaryText: parts.join(' · '),
        };
      }
    }
  }

  return { event, quota, conversationId };
}
