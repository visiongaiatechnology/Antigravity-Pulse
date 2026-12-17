/**
 * Official Gemini Developer API pricing table (Paid Tier, Standard / Batch / Flex).
 *
 * Source: https://ai.google.dev/gemini-api/docs/pricing
 * Verified on: 2026-12-17
 *
 * All rates are stored in integer nano-USD per single token (bigint) to avoid
 * IEEE-754 floating-point drift:
 *   $1.00 / 1,000,000 tokens = 1,000n nano-USD / token
 *   $0.075 / 1,000,000 tokens = 75n nano-USD / token
 *   $0.01 / 1,000,000 tokens = 10n nano-USD / token
 */

export const PRICING_CATALOG_METADATA = {
  sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
  verifiedDate: '2026-12-17',
  currency: 'USD',
  unit: 'nano-usd-per-token',
} as const;

export type ServiceTier = 'standard' | 'batch' | 'flex';

export interface TokenRateSchedule {
  /** Inclusive UTC start timestamp (ISO-8601). */
  effectiveFrom: string;
  /** Exclusive UTC end timestamp (ISO-8601), or null if open-ended. */
  effectiveUntil: string | null;
  /** Context threshold in prompt tokens (input + cache_read) for tiered rates, or null. */
  longContextThresholdTokens: number | null;
  /** Standard tier rates in nano-USD per token. */
  standard: {
    inputNano: bigint;
    outputNano: bigint;
    cacheReadNano: bigint;
    /** Null when cache writes are not billed separately (e.g., Gemini 4 before 2027-01-12). */
    cacheWriteNano: bigint | null;
  };
  /** Optional long-context rates (> longContextThresholdTokens) in nano-USD per token. */
  longContextStandard?: {
    inputNano: bigint;
    outputNano: bigint;
    cacheReadNano: bigint;
    cacheWriteNano: bigint | null;
  };
}

export interface ModelPricingEntry {
  canonicalId: string;
  displayName: string;
  family: 'gemini-4' | 'gemini-3' | 'gemini-2.5';
  schedules: readonly TokenRateSchedule[];
}

export const GEMINI_PRICING_CATALOG: readonly ModelPricingEntry[] = [
  {
    canonicalId: 'gemini-4-carbon',
    displayName: 'Gemini 4 Carbon',
    family: 'gemini-4',
    schedules: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        effectiveUntil: '2027-01-12T00:00:00.000Z',
        longContextThresholdTokens: null,
        standard: {
          inputNano: 4_000n, // $4.00 / 1M
          outputNano: 20_000n, // $20.00 / 1M (includes thinking tokens)
          cacheReadNano: 200n, // $0.20 / 1M (5% implicit caching)
          cacheWriteNano: null,
        },
      },
      {
        effectiveFrom: '2027-01-12T00:00:00.000Z',
        effectiveUntil: null,
        longContextThresholdTokens: null,
        standard: {
          inputNano: 4_000n,
          outputNano: 20_000n,
          cacheReadNano: 200n,
          cacheWriteNano: 5_000n, // 1.25x base input rate starting 2027-01-12
        },
      },
    ],
  },
  {
    canonicalId: 'gemini-4-neon',
    displayName: 'Gemini 4 Neon',
    family: 'gemini-4',
    schedules: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        effectiveUntil: '2027-01-12T00:00:00.000Z',
        longContextThresholdTokens: null,
        standard: {
          inputNano: 3_000n, // $3.00 / 1M
          outputNano: 15_000n, // $15.00 / 1M (includes thinking tokens)
          cacheReadNano: 150n, // $0.15 / 1M (5% implicit caching)
          cacheWriteNano: null,
        },
      },
      {
        effectiveFrom: '2027-01-12T00:00:00.000Z',
        effectiveUntil: null,
        longContextThresholdTokens: null,
        standard: {
          inputNano: 3_000n,
          outputNano: 15_000n,
          cacheReadNano: 150n,
          cacheWriteNano: 3_750n, // 1.25x base input rate starting 2027-01-12
        },
      },
    ],
  },
  {
    canonicalId: 'gemini-4-hydrogen',
    displayName: 'Gemini 4 Hydrogen',
    family: 'gemini-4',
    schedules: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        effectiveUntil: '2027-01-12T00:00:00.000Z',
        longContextThresholdTokens: null,
        standard: {
          inputNano: 1_500n, // $1.50 / 1M
          outputNano: 7_500n, // $7.50 / 1M (includes thinking tokens)
          cacheReadNano: 75n, // $0.075 / 1M (5% implicit caching)
          cacheWriteNano: null,
        },
      },
      {
        effectiveFrom: '2027-01-12T00:00:00.000Z',
        effectiveUntil: null,
        longContextThresholdTokens: null,
        standard: {
          inputNano: 1_500n,
          outputNano: 7_500n,
          cacheReadNano: 75n,
          cacheWriteNano: 1_875n, // 1.25x base input rate starting 2027-01-12
        },
      },
    ],
  },
  {
    canonicalId: 'gemini-3.8-flash',
    displayName: 'Gemini 3.8 Flash',
    family: 'gemini-3',
    schedules: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        effectiveUntil: '2027-01-01T00:00:00.000Z',
        longContextThresholdTokens: null,
        standard: {
          inputNano: 750n, // $0.75 / 1M introductory rate through 2026-12-31
          outputNano: 3_750n, // $3.75 / 1M
          cacheReadNano: 75n, // $0.075 / 1M
          cacheWriteNano: null,
        },
      },
      {
        effectiveFrom: '2027-01-01T00:00:00.000Z',
        effectiveUntil: null,
        longContextThresholdTokens: null,
        standard: {
          inputNano: 1_500n, // $1.50 / 1M standard rate starting 2027-01-01
          outputNano: 7_500n, // $7.50 / 1M
          cacheReadNano: 150n, // $0.15 / 1M
          cacheWriteNano: null,
        },
      },
    ],
  },
  {
    canonicalId: 'gemini-3.1-pro-preview',
    displayName: 'Gemini 3.1 Pro Preview',
    family: 'gemini-3',
    schedules: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        effectiveUntil: null,
        longContextThresholdTokens: 200_000,
        standard: {
          inputNano: 2_000n, // $2.00 / 1M (<= 200k)
          outputNano: 12_000n, // $12.00 / 1M (<= 200k)
          cacheReadNano: 200n, // $0.20 / 1M (<= 200k)
          cacheWriteNano: null,
        },
        longContextStandard: {
          inputNano: 4_000n, // $4.00 / 1M (> 200k)
          outputNano: 18_000n, // $18.00 / 1M (> 200k)
          cacheReadNano: 400n, // $0.40 / 1M (> 200k)
          cacheWriteNano: null,
        },
      },
    ],
  },
  {
    canonicalId: 'gemini-2.5-flash-lite',
    displayName: 'Gemini 2.5 Flash-Lite',
    family: 'gemini-2.5',
    schedules: [
      {
        effectiveFrom: '2025-01-01T00:00:00.000Z',
        effectiveUntil: null,
        longContextThresholdTokens: null,
        standard: {
          inputNano: 100n, // $0.10 / 1M (text/image/video)
          outputNano: 400n, // $0.40 / 1M
          cacheReadNano: 10n, // $0.01 / 1M
          cacheWriteNano: null,
        },
      },
    ],
  },
];

/**
 * Known model aliases emitted by Antigravity transcripts or CLI payloads.
 * Thinking-level suffixes (-low, -medium, -high, -xhigh) map to the base
 * model because thinking tokens are billed at the model's output token rate.
 */
export const MODEL_ALIASES: Record<string, string> = {
  'gemini-3.1-pro-preview-customtools': 'gemini-3.1-pro-preview',
  'gemini-3-8-flash': 'gemini-3.8-flash',
  'gemini-3-1-pro': 'gemini-3.1-pro-preview',
  'gemini-3-1-pro-preview': 'gemini-3.1-pro-preview',
  'gemini-2-5-flash-lite': 'gemini-2.5-flash-lite',
};
