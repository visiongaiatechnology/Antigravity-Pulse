import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

interface HookPayload {
  conversationId?: unknown;
}

function main(): void {
  let raw = '';
  try {
    raw = readFileSync(0, 'utf8');
  } catch {
    return;
  }

  let parsed: HookPayload;
  try {
    parsed = JSON.parse(raw) as HookPayload;
  } catch {
    return;
  }

  if (typeof parsed.conversationId !== 'string' || !parsed.conversationId.trim()) {
    return;
  }

  const stateDir = join(homedir(), '.gemini', 'antigravity-pulse');
  const stateFile = join(stateDir, 'active-session.json');
  try {
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(
      stateFile,
      JSON.stringify({
        conversationId: parsed.conversationId.trim(),
        updatedAtMs: Date.now(),
      }),
      'utf8',
    );
  } catch {
    // Never block Antigravity execution loop on telemetry hook failure
  }
}

main();
