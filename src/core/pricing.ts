import {
  GEMINI_PRICING_CATALOG,
  MODEL_ALIASES,
  type ModelPricingEntry,
  type ServiceTier,
  type TokenRateSchedule,
} from './pricing-data.js';

export type { ServiceTier };

export const NANO_USD_PER_USD = 1_000_000_000n;

export interface UsageEvent {
  model: string;
  timestampIso: string;
  inputTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  cacheWriteTokens?: number | null;
  serviceTier?: ServiceTier;
}

export interface PricedUsageResult {
  priced: boolean;
  canonicalModel: string | null;
  displayName: string;
  serviceTier: ServiceTier;
  contextTier: 'standard' | 'long_gt_200k' | 'unknown';
  pricingPeriodStart: string | null;
  inputCostNano: bigint;
  cacheReadCostNano: bigint;
  cacheWriteCostNano: bigint;
  outputCostNano: bigint;
  totalCostNano: bigint;
  /** Hypothetical cost if cacheReadTokens had been billed at full input rate minus actual cacheReadCostNano. */
  cacheSavingsNano: bigint;
  unpricedReason?: 'unknown_model' | 'missing_schedule_for_timestamp' | 'invalid_tokens';
}

const CATALOG_BY_ID = new Map<string, ModelPricingEntry>(
  GEMINI_PRICING_CATALOG.map((entry) => [entry.canonicalId, entry]),
);

const THINKING_SUFFIX_RE = /-(low|medium|high|xhigh)$/i;

/**
 * Normalizes a raw Antigravity or Gemini API model identifier to a canonical
 * pricing catalog ID, or returns null when the model is unknown/unpriced.
 */
export function resolveCanonicalModelId(rawModel: string): string | null {
  const trimmed = rawModel.trim().toLowerCase();
  if (!trimmed) return null;

  // Strip Antigravity effort/thinking suffix if present (e.g. gemini-4-hydrogen-medium)
  const withoutEffort = trimmed.replace(THINKING_SUFFIX_RE, '');

  const aliased = MODEL_ALIASES[withoutEffort] ?? withoutEffort;
  if (CATALOG_BY_ID.has(aliased)) {
    return aliased;
  }

  // Handle display names like "Gemini 4 Hydrogen (Medium)"
  const normalizedSpaces = trimmed
    .replace(/\s*\((low|medium|high|xhigh|extra)\)\s*$/i, '')
    .replace(/\s+/g, '-');
  const aliasedSpaces = MODEL_ALIASES[normalizedSpaces] ?? normalizedSpaces;
  if (CATALOG_BY_ID.has(aliasedSpaces)) {
    return aliasedSpaces;
  }

  return null;
}

function selectSchedule(entry: ModelPricingEntry, timestampMs: number): TokenRateSchedule | null {
  for (const schedule of entry.schedules) {
    const startMs = Date.parse(schedule.effectiveFrom);
    const endMs = schedule.effectiveUntil ? Date.parse(schedule.effectiveUntil) : Number.POSITIVE_INFINITY;
    if (!Number.isNaN(startMs) && timestampMs >= startMs && timestampMs < endMs) {
      return schedule;
    }
  }
  return null;
}

function toSafeBigIntTokens(value: number | null | undefined): bigint | null {
  if (value === null || value === undefined) return 0n;
  if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) {
    return null;
  }
  return BigInt(value);
}

function applyServiceTier(rateNano: bigint, tier: ServiceTier): bigint {
  // Batch and Flex tiers are 50% of Standard tier per official Gemini API pricing.
  if (tier === 'batch' || tier === 'flex') {
    return rateNano / 2n;
  }
  return rateNano;
}

/**
 * Deterministically prices a single model invocation in integer nano-USD.
 * Unknown models or out-of-range timestamps are never estimated; they return `priced: false`.
 */
export function priceUsageEvent(event: UsageEvent): PricedUsageResult {
  const serviceTier: ServiceTier = event.serviceTier ?? 'standard';
  const canonicalId = resolveCanonicalModelId(event.model);

  if (!canonicalId) {
    return {
      priced: false,
      canonicalModel: null,
      displayName: event.model || 'Unknown',
      serviceTier,
      contextTier: 'unknown',
      pricingPeriodStart: null,
      inputCostNano: 0n,
      cacheReadCostNano: 0n,
      cacheWriteCostNano: 0n,
      outputCostNano: 0n,
      totalCostNano: 0n,
      cacheSavingsNano: 0n,
      unpricedReason: 'unknown_model',
    };
  }

  const entry = CATALOG_BY_ID.get(canonicalId)!;
  const timestampMs = Date.parse(event.timestampIso);
  if (Number.isNaN(timestampMs)) {
    return {
      priced: false,
      canonicalModel: canonicalId,
      displayName: entry.displayName,
      serviceTier,
      contextTier: 'unknown',
      pricingPeriodStart: null,
      inputCostNano: 0n,
      cacheReadCostNano: 0n,
      cacheWriteCostNano: 0n,
      outputCostNano: 0n,
      totalCostNano: 0n,
      cacheSavingsNano: 0n,
      unpricedReason: 'missing_schedule_for_timestamp',
    };
  }

  const schedule = selectSchedule(entry, timestampMs);
  if (!schedule) {
    return {
      priced: false,
      canonicalModel: canonicalId,
      displayName: entry.displayName,
      serviceTier,
      contextTier: 'unknown',
      pricingPeriodStart: null,
      inputCostNano: 0n,
      cacheReadCostNano: 0n,
      cacheWriteCostNano: 0n,
      outputCostNano: 0n,
      totalCostNano: 0n,
      cacheSavingsNano: 0n,
      unpricedReason: 'missing_schedule_for_timestamp',
    };
  }

  const inTok = toSafeBigIntTokens(event.inputTokens);
  const cacheReadTok = toSafeBigIntTokens(event.cacheReadTokens);
  const outTok = toSafeBigIntTokens(event.outputTokens);
  const cacheWriteTok = toSafeBigIntTokens(event.cacheWriteTokens ?? 0);

  if (inTok === null || cacheReadTok === null || outTok === null || cacheWriteTok === null) {
    return {
      priced: false,
      canonicalModel: canonicalId,
      displayName: entry.displayName,
      serviceTier,
      contextTier: 'unknown',
      pricingPeriodStart: schedule.effectiveFrom,
      inputCostNano: 0n,
      cacheReadCostNano: 0n,
      cacheWriteCostNano: 0n,
      outputCostNano: 0n,
      totalCostNano: 0n,
      cacheSavingsNano: 0n,
      unpricedReason: 'invalid_tokens',
    };
  }

  const promptTokens = inTok + cacheReadTok;
  const isLongContext =
    schedule.longContextThresholdTokens !== null &&
    schedule.longContextStandard !== undefined &&
    promptTokens > BigInt(schedule.longContextThresholdTokens);

  const baseRates = isLongContext ? schedule.longContextStandard! : schedule.standard;

  const inputRate = applyServiceTier(baseRates.inputNano, serviceTier);
  const outputRate = applyServiceTier(baseRates.outputNano, serviceTier);
  const cacheReadRate = applyServiceTier(baseRates.cacheReadNano, serviceTier);
  const cacheWriteRate =
    baseRates.cacheWriteNano !== null ? applyServiceTier(baseRates.cacheWriteNano, serviceTier) : 0n;

  const inputCostNano = inTok * inputRate;
  const cacheReadCostNano = cacheReadTok * cacheReadRate;
  const cacheWriteCostNano = cacheWriteTok * cacheWriteRate;
  const outputCostNano = outTok * outputRate;
  const totalCostNano = inputCostNano + cacheReadCostNano + cacheWriteCostNano + outputCostNano;

  const uncachedEquivalentForHits = cacheReadTok * inputRate;
  const cacheSavingsNano =
    uncachedEquivalentForHits > cacheReadCostNano ? uncachedEquivalentForHits - cacheReadCostNano : 0n;

  return {
    priced: true,
    canonicalModel: canonicalId,
    displayName: entry.displayName,
    serviceTier,
    contextTier: isLongContext ? 'long_gt_200k' : 'standard',
    pricingPeriodStart: schedule.effectiveFrom,
    inputCostNano,
    cacheReadCostNano,
    cacheWriteCostNano,
    outputCostNano,
    totalCostNano,
    cacheSavingsNano,
  };
}

/**
 * Converts integer nano-USD to a decimal USD number strictly for display formatting via Intl.
 * All arithmetic must remain in nano-USD (bigint).
 */
export function nanoUsdToDisplayNumber(nanoUsd: bigint): number {
  const whole = nanoUsd / NANO_USD_PER_USD;
  const frac = nanoUsd % NANO_USD_PER_USD;
  return Number(whole) + Number(frac) / 1_000_000_000;
}
