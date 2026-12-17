import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { aggregatePulseReport, type AggregatedPulseReport } from '../core/aggregator.js';
import { readAgyUsageSnapshot } from '../core/cli-adapter.js';
import { PRICING_CATALOG_METADATA } from '../core/pricing-data.js';
import {
  getDefaultBrainDir,
  listAvailableTranscripts,
  readTranscriptFile,
} from '../core/transcript.js';

const APP_RESOURCE_URI = 'ui://antigravity-pulse/app.html';
const RESOURCE_MIME_TYPE = 'text/html;profile=mcp-app';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export interface PulseSessionListItem {
  conversationId: string;
  lastModifiedIso: string;
}

export interface PulsePayload {
  report: AggregatedPulseReport;
  sessions: PulseSessionListItem[];
  pricingMetadata: typeof PRICING_CATALOG_METADATA;
}

async function readHookActiveSession(): Promise<{ conversationId: string; updatedAtMs: number } | null> {
  try {
    const raw = await readFile(join(homedir(), '.gemini', 'antigravity-pulse', 'active-session.json'), 'utf8');
    const parsed = JSON.parse(raw) as { conversationId?: unknown; updatedAtMs?: unknown };
    if (typeof parsed.conversationId === 'string' && typeof parsed.updatedAtMs === 'number') {
      return { conversationId: parsed.conversationId, updatedAtMs: parsed.updatedAtMs };
    }
  } catch {
    // Hook state file may not exist yet
  }
  return null;
}

async function loadPulseData(requestedConversationId?: string): Promise<PulsePayload> {
  const brainDir = getDefaultBrainDir();
  const [discovered, quota, hookActive] = await Promise.all([
    listAvailableTranscripts(brainDir, 25),
    readAgyUsageSnapshot(),
    requestedConversationId ? Promise.resolve(null) : readHookActiveSession(),
  ]);

  const sessions: PulseSessionListItem[] = discovered.map((s) => ({
    conversationId: s.conversationId,
    lastModifiedIso: s.lastModifiedIso,
  }));

  if (discovered.length === 0) {
    return {
      report: aggregatePulseReport({
        conversationId: requestedConversationId ?? hookActive?.conversationId ?? 'none',
        dataSource: 'none',
        events: [],
        hasCacheReadData: false,
        hasCacheWriteData: false,
        quota,
      }),
      sessions,
      pricingMetadata: PRICING_CATALOG_METADATA,
    };
  }

  let target = discovered[0]!;
  if (requestedConversationId) {
    target = discovered.find((s) => s.conversationId === requestedConversationId) ?? discovered[0]!;
  } else if (hookActive) {
    const hookMatch = discovered.find((s) => s.conversationId === hookActive.conversationId);
    if (hookMatch && hookActive.updatedAtMs >= discovered[0]!.mtimeMs - 2_000) {
      target = hookMatch;
    }
  }

  try {
    const parsed = await readTranscriptFile(
      target.conversationId,
      target.transcriptPath,
      target.lastModifiedIso,
    );

    const report = aggregatePulseReport({
      conversationId: parsed.conversationId,
      dataSource: 'antigravity_transcript',
      events: parsed.events,
      hasCacheReadData: parsed.hasCacheReadData,
      hasCacheWriteData: parsed.hasCacheWriteData,
      quota,
    });

    return {
      report,
      sessions,
      pricingMetadata: PRICING_CATALOG_METADATA,
    };
  } catch {
    return {
      report: aggregatePulseReport({
        conversationId: target.conversationId,
        dataSource: 'none',
        events: [],
        hasCacheReadData: false,
        hasCacheWriteData: false,
        quota,
      }),
      sessions,
      pricingMetadata: PRICING_CATALOG_METADATA,
    };
  }
}

function formatPlainTextSummary(payload: PulsePayload): string {
  const r = payload.report;
  if (!r.hasData) {
    return 'Antigravity Pulse: No session telemetry found yet in local Antigravity transcripts.';
  }

  const cacheRate =
    r.cacheHitRatePercent !== null ? `${r.cacheHitRatePercent.toFixed(1)}%` : 'unavailable';
  const savings =
    r.costs.cacheSavingsUsd !== null ? `$${r.costs.cacheSavingsUsd.toFixed(4)}` : 'unavailable';
  const unpricedNote =
    r.unpricedCallCount > 0
      ? ` | Unpriced calls: ${r.unpricedCallCount} (${r.unpricedModels.join(', ')})`
      : '';

  return [
    `Antigravity Pulse [${r.conversationId}]`,
    `Model: ${r.activeModelDisplay ?? r.activeModel ?? 'Unknown'} (${r.activeServiceTier})`,
    `Estimated API Eq. Cost: $${r.costs.totalUsd.toFixed(4)} | Cache Hit Rate: ${cacheRate} | Cache Savings: ${savings}`,
    `Tokens — Uncached In: ${r.tokens.uncachedInput}, Cache Hit: ${r.tokens.cacheRead}, Output: ${r.tokens.output}, Total: ${r.tokens.total}${unpricedNote}`,
    `Quota / Balance: Not available (no official Antigravity App API)`,
  ].join('\n');
}

async function readBundledHtml(): Promise<string> {
  // In bundled layout, dist/server.js sits next to dist/ui.html
  const candidate = join(__dirname, 'ui.html');
  return readFile(candidate, 'utf8');
}

async function main(): Promise<void> {
  const server = new McpServer({
    name: 'antigravity-pulse',
    version: '0.1.4',
  });

  server.registerResource(
    'antigravity-pulse-ui',
    APP_RESOURCE_URI,
    {
      title: 'Antigravity Pulse UI',
      description: 'Glass Pulse telemetry panel for Gemini usage, cache efficiency, and estimated costs.',
      mimeType: RESOURCE_MIME_TYPE,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
    async () => {
      const html = await readBundledHtml();
      return {
        contents: [
          {
            uri: APP_RESOURCE_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
          },
        ],
      };
    },
  );

  const inputSchema = {
    conversationId: z
      .string()
      .optional()
      .describe('Optional Antigravity conversation UUID to inspect. Defaults to the most recent session.'),
  };

  server.registerTool(
    'open_pulse',
    {
      title: 'Antigravity Pulse',
      description:
        'Open the Antigravity Pulse telemetry panel showing Gemini token buckets, cache hit rate, cache savings, and deterministic API-equivalent USD cost estimates.',
      inputSchema,
      _meta: {
        ui: {
          resourceUri: APP_RESOURCE_URI,
        },
        'com.google.antigravity/ui': {
          entrypoints: [
            { type: 'aux_pane', title: 'Antigravity Pulse' },
            { type: 'global', title: 'Antigravity Pulse' },
          ],
        },
      },
    },
    async ({ conversationId }) => {
      const data = await loadPulseData(conversationId);
      return {
        content: [{ type: 'text', text: formatPlainTextSummary(data) }],
        structuredContent: data as unknown as Record<string, unknown>,
      };
    },
  );

  server.registerTool(
    'get_pulse_summary',
    {
      title: 'Get Pulse Summary',
      description:
        'Display an inline Antigravity Pulse card in chat with current session token usage, cache savings, and estimated Gemini API USD cost.',
      inputSchema,
      _meta: {
        ui: {
          resourceUri: APP_RESOURCE_URI,
        },
      },
    },
    async ({ conversationId }) => {
      const data = await loadPulseData(conversationId);
      return {
        content: [{ type: 'text', text: formatPlainTextSummary(data) }],
        structuredContent: data as unknown as Record<string, unknown>,
      };
    },
  );

  server.registerTool(
    'pulse_refresh',
    {
      title: 'Refresh Pulse Telemetry',
      description: 'App-only tool to refresh session list and token telemetry without involving the model.',
      inputSchema,
      _meta: {
        ui: {
          visibility: ['app'],
        },
      },
    },
    async ({ conversationId }) => {
      const data = await loadPulseData(conversationId);
      return {
        content: [{ type: 'text', text: formatPlainTextSummary(data) }],
        structuredContent: data as unknown as Record<string, unknown>,
      };
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('antigravity-pulse server error:', err);
  process.exit(1);
});
