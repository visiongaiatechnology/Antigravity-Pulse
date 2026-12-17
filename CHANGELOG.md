# Changelog

All notable changes to **Antigravity Pulse** are documented in this file.

## [0.1.4] - 2026-12-17

### Added
- Automatic active-chat tracking via Antigravity lifecycle hooks (`hooks.json` -> `dist/hook.mjs` on `SessionStart` and `PreInvocation`) plus an **Auto (Active Chat)** default mode in the session selector so the side panel follows new/active conversations automatically.

## [0.1.3] - 2026-12-17

### Fixed
- GitHub Actions CI & Release workflows now clone directly via `git` to support SHA-256 Git repositories cleanly.

## [0.1.2] - 2026-12-17

### Added
- Automated GitHub Actions release workflow (`.github/workflows/release.yml`) that verifies tests/build and publishes the tagged `.zip` + `.sha256` assets as `latest` release on GitHub.

## [0.1.1] - 2026-12-17

### Added
- 5-second visibility-aware live auto-refresh polling in the Pulse UI (`src/ui/app.ts`).
- Live **5h Limit** and **Weekly Limit** quota bars in the top hero card powered by the official `agy usage --json` CLI (`command.data.groups[].buckets[]` schema, 60s cache, automatic default binary path detection for Windows/Unix).
- English `README.md` Beta & Security notice plus step-by-step `agy` CLI installation guide.

## [0.1.0] - 2026-12-17

### Added
- Native **Antigravity App Plugin** (`plugin.json`, `mcp_config.json`, `assets/logo.svg`) with **MCP App** UI (`aux_pane` side panel, `global` sidebar view, and `inline` chat card).
- Deterministic integer **nano-USD** (`BigInt`) pricing engine (`src/core/pricing.ts`, `src/core/pricing-data.ts`) with verified Gemini API Paid-Tier rates (retrieved `2026-12-17`), time-windowed schedules (`2027-01-01` Flash rate transition, `2027-01-12` Gemini 4 cache-write change), `<=200k` / `>200k` context tiers, and `Standard` / `Batch` / `Flex` tiers.
- Privacy-preserving `transcript.jsonl` metadata parser (`src/core/transcript.ts`) that extracts only token counts, model names, and timestamps without reading or storing prompt contents.
- Optional Antigravity CLI (`agy`) `statusLine` JSON adapter (`src/core/cli-adapter.ts`).
- Compact **Glass Pulse** UI (`src/ui/`) with strict CSP, `backdrop-filter` fallback, `prefers-reduced-motion` and `forced-colors` support, and header credit linking to `https://visiongaiatechnology.de`.
- Full localization across 8 languages (`en`, `de`, `zh`, `ja`, `es`, `fr`, `ru`, `pt`) with `Intl` formatting.
- Unit test suite covering pricing, cache math, transcript parsing, CLI adapter, and i18n key parity.
