import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { UsageEvent } from './pricing.js';

const execFileAsync = promisify(execFile);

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
      reset_in_seconds?: number;
    }
  >;
}

export interface QuotaWindow {
  remainingPercent: number;
  resetInSeconds: number | null;
  resetTimeIso: string | null;
}

export interface CliUsageSnapshot {
  available: boolean;
  source: 'agy_cli' | 'unavailable';
  summaryText: string | null;
  fiveHour: QuotaWindow | null;
  weekly: QuotaWindow | null;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

function extractPercent(obj: Record<string, unknown>): number | null {
  if (typeof obj.remaining_fraction === 'number' && Number.isFinite(obj.remaining_fraction)) {
    return clampPercent(obj.remaining_fraction * 100);
  }
  if (typeof obj.remaining_percent === 'number' && Number.isFinite(obj.remaining_percent)) {
    return clampPercent(obj.remaining_percent);
  }
  if (typeof obj.remainingPercent === 'number' && Number.isFinite(obj.remainingPercent)) {
    return clampPercent(obj.remainingPercent);
  }
  if (typeof obj.remaining === 'number' && Number.isFinite(obj.remaining)) {
    return obj.remaining <= 1 ? clampPercent(obj.remaining * 100) : clampPercent(obj.remaining);
  }
  return null;
}

function extractResetSeconds(obj: Record<string, unknown>): number | null {
  if (typeof obj.reset_in_seconds === 'number' && Number.isFinite(obj.reset_in_seconds)) {
    return Math.max(0, Math.trunc(obj.reset_in_seconds));
  }
  if (typeof obj.resetInSeconds === 'number' && Number.isFinite(obj.resetInSeconds)) {
    return Math.max(0, Math.trunc(obj.resetInSeconds));
  }
  return null;
}

function extractResetIso(obj: Record<string, unknown>): string | null {
  if (typeof obj.reset_time === 'string' && obj.reset_time.trim()) {
    return obj.reset_time.trim();
  }
  if (typeof obj.resetTime === 'string' && obj.resetTime.trim()) {
    return obj.resetTime.trim();
  }
  if (typeof obj.reset_at === 'string' && obj.reset_at.trim()) {
    return obj.reset_at.trim();
  }
  return null;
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
      quota: {
        available: false,
        source: 'unavailable',
        summaryText: null,
        fiveHour: null,
        weekly: null,
      },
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

  let fiveHour: QuotaWindow | null = null;
  let weekly: QuotaWindow | null = null;
  const parts: string[] = [];

  if (payload.quota && typeof payload.quota === 'object') {
    for (const [k, v] of Object.entries(payload.quota)) {
      if (!v || typeof v !== 'object') continue;
      const pct = extractPercent(v as unknown as Record<string, unknown>);
      if (pct === null) continue;

      const win: QuotaWindow = {
        remainingPercent: pct,
        resetInSeconds: extractResetSeconds(v as unknown as Record<string, unknown>),
        resetTimeIso: extractResetIso(v as unknown as Record<string, unknown>),
      };

      const lowerKey = k.toLowerCase();
      if (lowerKey.includes('5h') || lowerKey.includes('5_hour') || lowerKey.includes('five')) {
        if (!fiveHour || lowerKey.includes('gemini')) fiveHour = win;
      } else if (lowerKey.includes('week')) {
        if (!weekly || lowerKey.includes('gemini')) weekly = win;
      }
      parts.push(`${k}: ${Math.round(pct)}%`);
    }
  }

  const available = parts.length > 0 || fiveHour !== null || weekly !== null;
  const quota: CliUsageSnapshot = available
    ? {
        available: true,
        source: 'agy_cli',
        summaryText: parts.length > 0 ? parts.join(' · ') : null,
        fiveHour,
        weekly,
      }
    : {
        available: false,
        source: 'unavailable',
        summaryText: null,
        fiveHour: null,
        weekly: null,
      };

  return { event, quota, conversationId };
}

/**
 * Parses output from `agy usage --json` (official Antigravity CLI v1.5.22+).
 * Handles both array-of-rows and object-map JSON shapes without fabricating missing values.
 */
export function parseAgyUsageJson(rawJson: string): CliUsageSnapshot {
  const unavailable: CliUsageSnapshot = {
    available: false,
    source: 'unavailable',
    summaryText: null,
    fiveHour: null,
    weekly: null,
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return unavailable;
  }

  if (!parsed || typeof parsed !== 'object') return unavailable;

  const rows: Array<Record<string, unknown>> = [];
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (item && typeof item === 'object') rows.push(item as Record<string, unknown>);
    }
  } else {
    const obj = parsed as Record<string, unknown>;
    if (obj.quota && typeof obj.quota === 'object' && !Array.isArray(obj.quota)) {
      return parseCliStatusLinePayload(rawJson).quota;
    }

    // Official `agy usage --json` (v1.5.32+) shape: command.data.groups[].buckets[]
    const cmd = obj.command as Record<string, unknown> | undefined;
    const cmdData = cmd?.data as Record<string, unknown> | undefined;
    if (cmdData && Array.isArray(cmdData.groups)) {
      for (const grp of cmdData.groups) {
        if (!grp || typeof grp !== 'object') continue;
        const gObj = grp as Record<string, unknown>;
        const gName = typeof gObj.name === 'string' ? gObj.name : '';
        if (Array.isArray(gObj.buckets)) {
          for (const b of gObj.buckets) {
            if (b && typeof b === 'object') {
              rows.push({ ...(b as Record<string, unknown>), model_group: gName });
            }
          }
        }
      }
    }

    const candidateArrays = [obj.quotas, obj.limits, obj.items, obj.rows, obj.usage];
    for (const arr of candidateArrays) {
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (item && typeof item === 'object') rows.push(item as Record<string, unknown>);
        }
      }
    }
  }

  let fiveHour: QuotaWindow | null = null;
  let weekly: QuotaWindow | null = null;
  const parts: string[] = [];

  for (const row of rows) {
    const group = String(row.model_group ?? row.modelGroup ?? row.group ?? row.name ?? '').toLowerCase();
    const windowLabel = String(row.limit ?? row.window ?? row.period ?? row.type ?? row.name ?? '').toLowerCase();
    // Skip non-Gemini rows if Gemini rows exist
    const isOtherProvider = group.includes('claude') || group.includes('gpt');
    const pct = extractPercent(row);
    if (pct === null) continue;

    const win: QuotaWindow = {
      remainingPercent: pct,
      resetInSeconds: extractResetSeconds(row),
      resetTimeIso: extractResetIso(row),
    };

    if (!isOtherProvider) {
      if (windowLabel.includes('5h') || windowLabel.includes('5-hour') || windowLabel.includes('five')) {
        if (!fiveHour || group.includes('gemini')) fiveHour = win;
      } else if (windowLabel.includes('week')) {
        if (!weekly || group.includes('gemini')) weekly = win;
      }
    }
    const label = [row.model_group ?? row.group, row.limit ?? row.window].filter(Boolean).join(' ');
    parts.push(`${label || 'quota'}: ${Math.round(pct)}%`);
  }

  if (fiveHour === null && weekly === null && parts.length === 0) {
    return unavailable;
  }

  return {
    available: true,
    source: 'agy_cli',
    summaryText: parts.length > 0 ? parts.join(' · ') : null,
    fiveHour,
    weekly,
  };
}

const QUOTA_CACHE_TTL_MS = 60_000;
let cachedQuota: { expiresAt: number; snapshot: CliUsageSnapshot } | null = null;

function resolveAgyBinary(): string {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      const candidate = join(localAppData, 'agy', 'bin', 'agy.exe');
      if (existsSync(candidate)) return candidate;
    }
  } else {
    const home = homedir();
    for (const candidate of [join(home, '.local', 'bin', 'agy'), join(home, '.gemini', 'bin', 'agy')]) {
      if (existsSync(candidate)) return candidate;
    }
  }
  return 'agy';
}

/**
 * Reads quota from the official `agy usage --json` CLI command when `agy` is installed.
 * Uses a 60s in-memory cache and fails gracefully when `agy` is not installed.
 */
export async function readAgyUsageSnapshot(forceRefresh = false): Promise<CliUsageSnapshot> {
  const now = Date.now();
  if (!forceRefresh && cachedQuota && now < cachedQuota.expiresAt) {
    return cachedQuota.snapshot;
  }

  try {
    const agyBin = resolveAgyBinary();
    const { stdout } = await execFileAsync(agyBin, ['usage', '--json'], {
      timeout: 4_000,
      windowsHide: true,
    });
    const snapshot = parseAgyUsageJson(stdout);
    cachedQuota = { expiresAt: now + QUOTA_CACHE_TTL_MS, snapshot };
    return snapshot;
  } catch {
    const unavailable: CliUsageSnapshot = {
      available: false,
      source: 'unavailable',
      summaryText: null,
      fiveHour: null,
      weekly: null,
    };
    cachedQuota = { expiresAt: now + QUOTA_CACHE_TTL_MS, snapshot: unavailable };
    return unavailable;
  }
}
