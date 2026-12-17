# Security Policy

## Scope & Privacy Guarantees

**Antigravity Pulse** is designed as a **local-first**, metadata-only telemetry plugin:

- **No prompt retention:** The transcript parser (`src/core/transcript.ts`) reads only numeric token counts, model identifiers, and timestamps. Prompt text, thinking blocks, and tool arguments are discarded and never stored or transmitted.
- **No external telemetry or CDNs:** The bundled MCP App (`dist/ui.html`) contains zero external scripts, fonts, or analytics. It runs under Antigravity's strict default-deny Content Security Policy (`default-src 'none'`).
- **No API keys required:** Antigravity Pulse does not call external billing or LLM APIs at runtime.
- **DOM safety:** Dynamic telemetry values are rendered using `textContent` and DOM APIs rather than unescaped HTML injection.

## Reporting a Vulnerability

If you discover a security issue in Antigravity Pulse (for example, a parser crash on malformed transcripts, a CSP bypass, or an injection bug), please report it privately via GitHub Security Advisories on this repository rather than opening a public issue with exploit details.
