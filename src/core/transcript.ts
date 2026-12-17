import { readdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { UsageEvent } from './pricing.js';

export interface ParsedTranscript {
  conversationId: string;
  transcriptPath: string;
  events: UsageEvent[];
  hasCacheReadData: boolean;
  hasCacheWriteData: boolean;
  malformedLines: number;
  lastModifiedIso: string | null;
}

export interface SessionSummaryMeta {
  conversationId: string;
  transcriptPath: string;
  mtimeMs: number;
  lastModifiedIso: string;
}

interface RawTranscriptLine {
  type?: unknown;
  model?: unknown;
  created_at?: unknown;
  input_tokens?: unknown;
  cache_read_tokens?: unknown;
  cache_creation_input_tokens?: unknown;
  output_tokens?: unknown;
}

function isNonNegativeSafeInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && Number.isFinite(v) && v >= 0;
}

/**
 * Parses raw JSONL transcript content into privacy-safe UsageEvents.
 * Prompt contents, thinking blocks, and tool arguments are never retained.
 */
export function parseTranscriptJsonl(
  jsonlContent: string,
  conversationId: string,
  transcriptPath: string,
  lastModifiedIso: string | null = null,
): ParsedTranscript {
  const events: UsageEvent[] = [];
  let hasCacheReadData = false;
  let hasCacheWriteData = false;
  let malformedLines = 0;

  const lines = jsonlContent.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    let parsed: RawTranscriptLine;
    try {
      parsed = JSON.parse(line) as RawTranscriptLine;
    } catch {
      malformedLines += 1;
      continue;
    }

    if (!parsed || typeof parsed !== 'object') {
      malformedLines += 1;
      continue;
    }

    // Only model response records carry token telemetry
    if (
      typeof parsed.model !== 'string' ||
      typeof parsed.created_at !== 'string' ||
      !isNonNegativeSafeInt(parsed.input_tokens) ||
      !isNonNegativeSafeInt(parsed.output_tokens)
    ) {
      continue;
    }

    const hasCacheRead = isNonNegativeSafeInt(parsed.cache_read_tokens);
    if (hasCacheRead) {
      hasCacheReadData = true;
    }

    const hasCacheWrite = isNonNegativeSafeInt(parsed.cache_creation_input_tokens);
    if (hasCacheWrite) {
      hasCacheWriteData = true;
    }

    events.push({
      model: parsed.model,
      timestampIso: parsed.created_at,
      inputTokens: parsed.input_tokens,
      cacheReadTokens: hasCacheRead ? (parsed.cache_read_tokens as number) : 0,
      outputTokens: parsed.output_tokens,
      cacheWriteTokens: hasCacheWrite ? (parsed.cache_creation_input_tokens as number) : null,
      serviceTier: 'standard',
    });
  }

  return {
    conversationId,
    transcriptPath,
    events,
    hasCacheReadData,
    hasCacheWriteData,
    malformedLines,
    lastModifiedIso,
  };
}

export function getDefaultBrainDir(): string {
  return join(homedir(), '.gemini', 'antigravity', 'brain');
}

/**
 * Discovers Antigravity App conversation transcripts sorted by most recently updated.
 */
export async function listAvailableTranscripts(
  brainDir: string = getDefaultBrainDir(),
  limit = 20,
): Promise<SessionSummaryMeta[]> {
  let entries: string[];
  try {
    entries = await readdir(brainDir);
  } catch {
    return [];
  }

  const found: SessionSummaryMeta[] = [];
  for (const entry of entries) {
    // Conversation IDs are UUID-like or alphanumeric; ignore hidden/temp entries
    if (entry.startsWith('.')) continue;
    const transcriptPath = join(brainDir, entry, '.system_generated', 'logs', 'transcript.jsonl');
    try {
      const st = await stat(transcriptPath);
      if (st.isFile() && st.size > 0) {
        found.push({
          conversationId: entry,
          transcriptPath,
          mtimeMs: st.mtimeMs,
          lastModifiedIso: new Date(st.mtimeMs).toISOString(),
        });
      }
    } catch {
      // No transcript in this directory yet
    }
  }

  found.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return found.slice(0, Math.max(1, limit));
}

export async function readTranscriptFile(
  conversationId: string,
  transcriptPath: string,
  lastModifiedIso: string | null = null,
): Promise<ParsedTranscript> {
  const content = await readFile(transcriptPath, 'utf8');
  return parseTranscriptJsonl(content, conversationId, transcriptPath, lastModifiedIso);
}
