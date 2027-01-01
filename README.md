# @zeromodern/agentkit-provider-0mod

[![npm](https://img.shields.io/npm/v/@zeromodern/agentkit-provider-0mod?style=flat-square)](https://www.npmjs.com/package/@zeromodern/agentkit-provider-0mod) [![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square)](https://www.typescriptlang.org/) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

**Zero-Trust Agent Firewall & Web Ingestion for [Coinbase AgentKit](https://github.com/coinbase/agentkit).**

Give your autonomous AI agents SSRF-validated web ingestion, automatic JS rendering, PII/PCI redaction, indirect prompt-injection scoring via a single-pass security classifier, and structured batch routing via an inline decision engine — all settled per call in Base USDC over HTTP 402 (`x402`) with no API keys or monthly subscriptions.

## Why 0mod for AgentKit

- **Block prompt injection before it hits your LLM:** `safe_fetch` extracts clean Markdown and scores `injection_risk`, `attack_vector`, `recommended_action`, and `content_trust` in a single pass.
- **Scrub PII & secrets at the boundary:** `airgap_pii_scrub` redacts SSNs, credit cards, phone numbers, emails, and ZIP codes statelessly with zero data retention, plus optional prompt-injection guard scoring.
- **Clean web ingestion with SPA fallback:** `url_markdown` and `stealth_dom_fetch` fetch public URLs with SSRF validation and convert boilerplate-heavy HTML into LLM-ready Markdown.
- **Structured decision routing:** `clef_route` classifies and routes 1–10 items in one call using the inline decision engine.
- **Pay-per-call x402 micropayments:** No API keys, no rate-limit tiers, no monthly minimums — settle exact per-request USDC on Base Mainnet (`eip155:8453`).

## Wallet & Network Prerequisites

- **Network:** Base Mainnet (`eip155:8453`)
- **Asset:** USDC on Base
- **Environment Variable:** `PAYER_PRIVATE_KEY=0x...` (also accepts `EVM_PRIVATE_KEY` or `X402_PRIVATE_KEY`)

When a payer private key is present in your environment, actions automatically sign x402 payment authorizations on HTTP 402 challenges.

## Requirements

- Node.js >= 18
- npm >= 9

## Install

```bash
npm install @zeromodern/agentkit-provider-0mod
```

## Quick Start (Copy-Paste Setup)

```typescript
import { AgentKit } from "@coinbase/agentkit";
import { zeroModActionProvider, ZeroModActionProvider } from "@zeromodern/agentkit-provider-0mod";

// Enable automatic HTTP 402 settlement in Base USDC
process.env.PAYER_PRIVATE_KEY = "0x_your_private_key_here";

const agentKit = await AgentKit.from({
  actionProviders: [zeroModActionProvider()],
});

// Or invoke actions directly
const provider = new ZeroModActionProvider();

const page = JSON.parse(
  await provider.safeFetch({} as any, {
    url: "https://example.com",
    render: false,
  }),
);
console.log(page.recommended_action, page.injection_risk, page.markdown);

const scrubbed = JSON.parse(
  await provider.airgapScrub({} as any, {
    text: "Contact jane@example.com or call 555-0199. SSN 123-45-6789.",
    strictMode: false,
    guardInjection: true,
  }),
);
console.log(scrubbed.scrubbed, scrubbed.entities_redacted);
```

See [`examples/zero_trust_ingestion.ts`](./examples/zero_trust_ingestion.ts) for a complete runnable workflow covering `safe_fetch`, `airgap_pii_scrub`, `url_markdown`, and `clef_route`.

## Available Actions & Live Pricing (v3.0.1)

> All 7 live actions map directly to the `x402-api` v2 discovery manifest at [`https://api.0mod.com/api/v1/discovery`](https://api.0mod.com/api/v1/discovery). Prices are intentionally **not hardcoded** in this package — check live per-request Base USDC pricing in the HTTP 402 `PAYMENT-REQUIRED` header or the discovery manifest.

| Action Name | Gateway Endpoint | Price (USDC) | Description | Input Example |
| :--- | :--- | :--- | :--- | :--- |
| `stealth_dom_fetch` | `POST /api/v1/stealth-dom` | See HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery) | SSRF-validated edge web fetch returning raw HTML or clean Markdown | `{ "url": "https://example.com" }` |
| `url_markdown` | `POST /api/v1/url-markdown` | See HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery) | Convert any public URL to LLM-ready Markdown with headless JS fallback | `{ "url": "https://example.com", "render": false }` |
| `airgap_pii_scrub` | `POST /api/v1/airgap-scrub` | See HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery) | Stateless PII/PCI redaction plus single-pass security classifier guard | `{ "text": "Email jane@example.com", "guardInjection": true }` |
| `safe_fetch` | `POST /api/v1/safe-fetch` | See HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery) | SSRF-validated Markdown extraction + prompt-injection & trust scoring | `{ "url": "https://example.com", "render": false }` |
| `image_ocr_shrink` | `POST /api/v1/image-ocr-shrink` | See HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery) | Extract clean text and Markdown tables from public image URLs | `{ "imageUrl": "https://example.com/invoice.png" }` |
| `domain_check` | `POST /api/v1/domain-check` | See HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery) | Query global RDAP registry for domain availability, status & nameservers | `{ "domain": "example.com" }` |
| `clef_route` | `POST /api/v1/clef-route` | See HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery) | Batch structured routing for 1–10 items via the inline decision engine | `{ "items": [{ "id": "t1", "state": "..." }], "questions": ["severity|Classify:low,med,high"] }` |

## Need Higher Throughput, Dedicated SLAs, or Custom Policies?

Building production agents that process millions of untrusted pages or require custom security policies?

- **Explore the live x402 API gateway & discovery manifest:** [https://api.0mod.com](https://api.0mod.com)
- **Learn more about 0mod products & enterprise plans:** [https://0mod.com](https://0mod.com)

## Ecosystem Packages

- **Coinbase AgentKit Provider:** [`@zeromodern/agentkit-provider-0mod`](https://github.com/zeromodern/agentkit-provider-0mod)
- **MCP Server (Any AI Agent):** [`@zeromodern/mcp-server-0mod`](https://github.com/zeromodern/mcp-server-0mod)
- **ElizaOS Plugin:** [`@zeromodern/eliza-plugin-0mod`](https://github.com/zeromodern/eliza-plugin-0mod)

## Troubleshooting

- **Import error:** Confirm you import from `@zeromodern/agentkit-provider-0mod` (ESM, Node.js >= 18).
- **HTTP 402 response returned instead of data:** Set `PAYER_PRIVATE_KEY` to a Base Mainnet (`eip155:8453`) private key funded with USDC for automatic x402 payment signing.

## Release Process

Releases are documented in [RELEASING.md](./RELEASING.md).

## License

MIT
