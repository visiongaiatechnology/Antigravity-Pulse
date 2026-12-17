import type { CliUsageSnapshot } from './cli-adapter.js';
import {
  nanoUsdToDisplayNumber,
  priceUsageEvent,
  type PricedUsageResult,
  type ServiceTier,
  type UsageEvent,
} from './pricing.js';

export interface CallLedgerEntry {
  index: number;
  timestampIso: string;
  rawModel: string;
  displayName: string;
  priced: boolean;
  contextTier: PricedUsageResult['contextTier'];
  inputTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  totalCostUsd: number;
  cacheSavingsUsd: number;
}

export interface AggregatedPulseReport {
  conversationId: string;
  dataSource: 'antigravity_transcript' | 'cli_statusline' | 'fixture' | 'none';
  hasData: boolean;
  activeModel: string | null;
  activeModelDisplay: string | null;
  activeServiceTier: ServiceTier;
  activeContextTier: PricedUsageResult['contextTier'];
  callCount: number;
  pricedCallCount: number;
  unpricedCallCount: number;
  unpricedModels: string[];
  tokens: {
    uncachedInput: string;
    cacheRead: string;
    cacheWrite: string | null;
    output: string;
    total: string;
  };
  /** Percentage in [0, 100], or null if cache-read telemetry is unavailable or total input is 0. */
  cacheHitRatePercent: number | null;
  costs: {
    /** Formatted-ready decimal USD (converted from integer nano-USD). */
    totalUsd: number;
    totalNanoUsd: string;
    inputUsd: number;
    cacheReadUsd: number;
    cacheWriteUsd: number | null;
    outputUsd: number;
    cacheSavingsUsd: number | null;
    cacheSavingsNanoUsd: string;
  };
  quota: CliUsageSnapshot;
  lastEventIso: string | null;
  recentCalls: CallLedgerEntry[];
}

export interface AggregateInput {
  conversationId: string;
  dataSource: AggregatedPulseReport['dataSource'];
  events: UsageEvent[];
  hasCacheReadData: boolean;
  hasCacheWriteData: boolean;
  quota?: AggregatedPulseReport['quota'];
  maxRecentCalls?: number;
}

export function aggregatePulseReport(input: AggregateInput): AggregatedPulseReport {
  let uncachedInput = 0n;
  let cacheRead = 0n;
  let cacheWrite = 0n;
  let output = 0n;

  let totalCostNano = 0n;
  let inputCostNano = 0n;
  let cacheReadCostNano = 0n;
  let cacheWriteCostNano = 0n;
  let outputCostNano = 0n;
  let cacheSavingsNano = 0n;

  let pricedCallCount = 0;
  let unpricedCallCount = 0;
  const unpricedModelsSet = new Set<string>();

  let activeModel: string | null = null;
  let activeModelDisplay: string | null = null;
  let activeServiceTier: ServiceTier = 'standard';
  let activeContextTier: PricedUsageResult['contextTier'] = 'unknown';
  let lastEventIso: string | null = null;

  const ledger: CallLedgerEntry[] = [];

  input.events.forEach((event, idx) => {
    const priced = priceUsageEvent(event);

    uncachedInput += BigInt(Math.max(0, Math.trunc(event.inputTokens)));
    cacheRead += BigInt(Math.max(0, Math.trunc(event.cacheReadTokens)));
    output += BigInt(Math.max(0, Math.trunc(event.outputTokens)));
    if (input.hasCacheWriteData && event.cacheWriteTokens !== null && event.cacheWriteTokens !== undefined) {
      cacheWrite += BigInt(Math.max(0, Math.trunc(event.cacheWriteTokens)));
    }

    if (priced.priced) {
      pricedCallCount += 1;
      totalCostNano += priced.totalCostNano;
      inputCostNano += priced.inputCostNano;
      cacheReadCostNano += priced.cacheReadCostNano;
      cacheWriteCostNano += priced.cacheWriteCostNano;
      outputCostNano += priced.outputCostNano;
      cacheSavingsNano += priced.cacheSavingsNano;
    } else {
      unpricedCallCount += 1;
      unpricedModelsSet.add(event.model || 'Unknown');
    }

    activeModel = event.model;
    activeModelDisplay = priced.displayName;
    activeServiceTier = priced.serviceTier;
    activeContextTier = priced.contextTier;
    lastEventIso = event.timestampIso;

    ledger.push({
      index: idx + 1,
      timestampIso: event.timestampIso,
      rawModel: event.model,
      displayName: priced.displayName,
      priced: priced.priced,
      contextTier: priced.contextTier,
      inputTokens: event.inputTokens,
      cacheReadTokens: event.cacheReadTokens,
      outputTokens: event.outputTokens,
      totalCostUsd: nanoUsdToDisplayNumber(priced.totalCostNano),
      cacheSavingsUsd: nanoUsdToDisplayNumber(priced.cacheSavingsNano),
    });
  });

  const totalTokens = uncachedInput + cacheRead + cacheWrite + output;
  const totalInput = uncachedInput + cacheRead;
  let cacheHitRatePercent: number | null = null;
  if (input.hasCacheReadData && totalInput > 0n) {
    // Compute with 2-decimal precision via BigInt before converting to Number
    const basisPoints = (cacheRead * 10_000n) / totalInput;
    cacheHitRatePercent = Number(basisPoints) / 100;
  }

  const maxRecent = input.maxRecentCalls ?? 12;
  const recentCalls = ledger.slice(-maxRecent).reverse();

  return {
    conversationId: input.conversationId,
    dataSource: input.dataSource,
    hasData: input.events.length > 0,
    activeModel,
    activeModelDisplay,
    activeServiceTier,
    activeContextTier,
    callCount: input.events.length,
    pricedCallCount,
    unpricedCallCount,
    unpricedModels: Array.from(unpricedModelsSet),
    tokens: {
      uncachedInput: uncachedInput.toString(),
      cacheRead: cacheRead.toString(),
      cacheWrite: input.hasCacheWriteData ? cacheWrite.toString() : null,
      output: output.toString(),
      total: totalTokens.toString(),
    },
    cacheHitRatePercent,
    costs: {
      totalUsd: nanoUsdToDisplayNumber(totalCostNano),
      totalNanoUsd: totalCostNano.toString(),
      inputUsd: nanoUsdToDisplayNumber(inputCostNano),
      cacheReadUsd: nanoUsdToDisplayNumber(cacheReadCostNano),
      cacheWriteUsd: input.hasCacheWriteData ? nanoUsdToDisplayNumber(cacheWriteCostNano) : null,
      outputUsd: nanoUsdToDisplayNumber(outputCostNano),
      cacheSavingsUsd: input.hasCacheReadData ? nanoUsdToDisplayNumber(cacheSavingsNano) : null,
      cacheSavingsNanoUsd: cacheSavingsNano.toString(),
    },
    quota: input.quota ?? {
      available: false,
      source: 'unavailable',
      summaryText: null,
      fiveHour: null,
      weekly: null,
    },
    lastEventIso,
    recentCalls,
  };
}
