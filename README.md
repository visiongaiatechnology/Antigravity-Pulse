# Antigravity Pulse

> **Designed by [VisionGaiaTechnology](https://visiongaiatechnology.de)**
>
> *Independent community plugin for the Google Antigravity App. Not affiliated with, endorsed by, or sponsored by Google LLC or DeepSeek.*

> **Beta & Security Notice:**
> **Antigravity Pulse (`v0.1.4` Beta)** is an early-stage beta release. It may contain bugs, incomplete edge-case handling, or undiscovered security vulnerabilities. Use it at your own risk, review the source code before deploying in sensitive environments, and report any security findings privately via [SECURITY.md](SECURITY.md).

**Antigravity Pulse** is a local-first telemetry plugin and **MCP App** for the **Google Antigravity App**. It reads local session metadata (`transcript.jsonl`) to display:

- **Estimated Session Cost (USD)** using deterministic integer **nano-USD (`BigInt`)** arithmetic against verified Google Gemini Developer API Paid-Tier pricing
- **Token Buckets**: Uncached Input, Cache Hit (`cache_read_tokens`), Output (including thinking tokens), and Cache Write (only when supplied by the source)
- **Cache Efficiency**: Cache Hit Rate (%) and estimated Cache Savings (USD)
- **Model & Tier Readout**: Active Gemini model, context tier (`<=200k` vs. `>200k`), and service tier (`Standard` / `Batch` / `Flex`)
- **8-Language Localization**: `en`, `de`, `zh`, `ja`, `es`, `fr`, `ru`, `pt` via `Intl` formatting and automatic host locale detection

---

## Requirements

- **Google Antigravity App** (v2.34.0+ for MCP Apps `aux_pane` / `global` / `inline` rendering)
- **Node.js** >= 20 (Antigravity also falls back to its bundled Node runtime for `"command": "node"`)

---

## Installation (Local Plugin)

1. Build and package the plugin:

   ```bash
   npm install
   npm run typecheck
   npm test
   npm run build
   npm run package
   ```

2. Copy or link `release/antigravity-pulse` into your Antigravity plugins directory:

   - **Windows:** `%USERPROFILE%\.gemini\config\plugins\antigravity-pulse`
   - **macOS / Linux:** `~/.gemini/config/plugins/antigravity-pulse`

3. Open the Antigravity App, go to **Plugins** (or **Customizations > Installed**), ensure **Antigravity Pulse** is enabled, and launch **Antigravity Pulse** from the left sidebar (`global`), the side panel `+` menu (`aux_pane`), or by asking the agent to run `open_pulse` / `get_pulse_summary`.

---

## Optional: Enable Live 5h & Weekly Quota Limits (`agy` CLI)

The Antigravity Desktop App does not expose a public plugin API for your remaining 5-hour or weekly plan quotas. To display your **5h Limit** and **Weekly Limit** percentages directly inside Antigravity Pulse, install the official **Antigravity CLI (`agy` >= v1.5.22)** and ensure `agy` is on your `PATH`:

1. Install the Antigravity CLI (`agy`) using the official installer:

   - **Windows (PowerShell):**
     ```powershell
     irm https://antigravity.google/cli/install.ps1 | iex
     ```
   - **macOS / Linux:** Follow the official installer on [antigravity.google/docs/getting-started](https://antigravity.google/docs/getting-started).

2. Sign in once in your terminal (shares credentials with the Antigravity App via the OS keyring):

   ```bash
   agy login
   ```

3. Verify that quota JSON output works:

   ```bash
   agy usage --json
   ```

Once `agy` is available on `PATH`, Antigravity Pulse automatically polls `agy usage --json` (with a 60-second cache) and shows your **5h Limit** and **Weekly Limit** bars in the top card. Without `agy`, it honestly displays *Not available (install agy CLI for quota)*.

---

## Data Sources, Pricing & Limitations

- **Token & Model Telemetry:** Parsed locally from `~/.gemini/antigravity/brain/<conversationId>/.system_generated/logs/transcript.jsonl`. Only `model`, `created_at`, `input_tokens`, `cache_read_tokens`, and `output_tokens` are read. Prompt text, thinking blocks, and tool arguments are **never** stored or transmitted.
- **Pricing Data:** Retrieved from [Google Gemini Developer API Pricing](https://ai.google.dev/gemini-api/docs/pricing) on **2026-12-17**, including scheduled rate transitions (`2027-01-01` for `gemini-3.8-flash`, `2027-01-12` for Gemini 4 cache writes).
- **API-Equivalent Cost:** Antigravity subscription plans (Pro, Ultra, Team) use plan quotas rather than per-token API billing. Displayed USD amounts are **Gemini API Paid-Tier equivalents** for transparency.
- **Unpriced Models:** Models without a verified entry in `src/core/pricing-data.ts` are explicitly marked as **Unpriced** and never estimated.
- **Quota / Balance:** The Antigravity App does not expose a public local API for remaining 5-hour/weekly quotas or AI Credits. Accordingly, the UI honestly reports **Not available (no official App API)**. (An optional adapter for `agy` CLI `statusLine` JSON payloads is included in `src/core/cli-adapter.ts`.)
- **No Peak / Off-Peak:** Unlike DeepSeek, the Gemini API has no time-of-day Peak/Off-Peak pricing. Antigravity Pulse replaces that indicator with the active model and context tier.

---

## Development & Tests

```bash
npm run typecheck     # TypeScript strict check
npm run test:build    # Compile core + tests
npm test              # Run all 16 unit tests (node --test)
npm run build         # Bundle dist/server.mjs and single-file dist/ui.html
npm run package       # Create clean release/antigravity-pulse bundle
```

---

## More VisionGaiaTechnology Projects

### Pulse Telemetry Plugins
| Product | Target Platform | Repository |
|---|---|---|
| **Antigravity Pulse** | Google Antigravity App (`MCP App`) | [`visiongaiatechnology/Antigravity-Pulse`](https://github.com/visiongaiatechnology/Antigravity-Pulse) |
| **DeepSeek Pulse** | DeepSeek Harness | [`visiongaiatechnology/deepseek-pulse`](https://github.com/visiongaiatechnology/deepseek-pulse) |

### The GeDefense Sovereign Fabric Across Platforms

| Platform | Focus | Repository |
|---|---|---|
| **GeDefense Linux** | Kernel eBPF/XDP, L7 WAF, Host XDR, `AP-0`–`AP-9` Anti-Spyware | [`visiongaiatechnology/gedefense`](https://github.com/visiongaiatechnology/gedefense) |
| **GeDefense Windows** | Local sovereign Defender/ASR/WFP/App Control, MHX EDR & Evidence | [`visiongaiatechnology/gedefensewin`](https://github.com/visiongaiatechnology/gedefensewin) |
| **GeDefense Android** | Local VPN enforcement, XDR/EDR correlation & encrypted evidence | [`visiongaiatechnology/gedefenseandroid`](https://github.com/visiongaiatechnology/gedefenseandroid) |
| **GeDefense Android TV** | TV/Google TV loopback VPN, traffic map & Kinetic-Lite containment | [`visiongaiatechnology/gedefense_androidtv`](https://github.com/visiongaiatechnology/gedefense_androidtv) |
| **GeDefense WordPress** | AGPL-3.0 WP security suite (ZEUS WAF, AEGIS, TRINITY XDR, HADES) | [`visiongaiatechnology/gedefensewp`](https://github.com/visiongaiatechnology/gedefensewp) |

---

## License

Licensed under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE) for third-party attributions and pricing source details.
