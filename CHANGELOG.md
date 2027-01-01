# Changelog

All notable changes to **`@zeromodern/agentkit-provider-0mod`** are documented in
this file.

- Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
- Versioning: [SemVer](https://semver.org/). `package.json` `version` is the
  single source of truth (see `RELEASING.md`).

## [3.0.1] - 2027-01-01

### Changed
- Removed all hardcoded price literals across `README.md`, `CHANGELOG.md`, and `examples/zero_trust_ingestion.ts`. Pricing is now referenced dynamically via live HTTP 402 `PAYMENT-REQUIRED` headers and `https://api.0mod.com/api/v1/discovery`.
- Added a smoke test assertion in `test/smoke.mjs` to ensure zero hardcoded `$0.0xx` price literals are reintroduced.

## [3.0.0] - 2027-01-01

### Breaking Changes
- **Removed all retired `crypto/*` and `dex_price_summary` actions** (`crypto_coverage`, `crypto_spread_candles`, `crypto_dislocations`, `crypto_execution_latency`, `crypto_impact_simulation`, `dex_price_summary`) and their Zod schemas.
- Replaced `examples/quant_backtest_sprint.ts` with `examples/zero_trust_ingestion.ts`.

### Added
- **`url_markdown`** (`POST /api/v1/url-markdown`) — hybrid edge Markdown extraction with automatic headless JS fallback.
- **`safe_fetch`** (`POST /api/v1/safe-fetch`) — SSRF-validated Markdown extraction paired with single-pass security classifier prompt-injection and content-trust scoring.
- **`clef_route`** (`POST /api/v1/clef-route`) — batch structured decision routing for 1–10 items via the inline decision engine.
- Added optional `guardInjection` parameter to `airgap_pii_scrub` and optional `userAgent` / `timeout` parameters to `stealth_dom_fetch`.

### Changed
- Rebuilt package positioning around **Zero-Trust Agent Firewall & Web Ingestion for AgentKit** with the exact 7 live `x402-api` v2 SKUs and live pricing pointers.
- Updated `test/smoke.mjs` to assert the exact 7-action surface and guard against retired actions returning.
- Updated `package.json` metadata and keywords.

## [2.0.1] - 2026-10-03

### Fixed
- Added the missing `repository` field (plus `homepage` and `bugs`) to
  `package.json` to satisfy `npm publish --provenance`.

## [2.0.0] - 2026-09-29

### Removed (BREAKING)
- Retired 9 actions to match the previous 10-SKU x402 catalogue.

## [1.5.0]
- Added `labeled-dislocations`, `attributed-executions`, `impact-simulation`
  actions. (Superseded by 2.0.0.)

[3.0.1]: https://github.com/zeromodern/agentkit-provider-0mod/releases/tag/v3.0.1
[3.0.0]: https://github.com/zeromodern/agentkit-provider-0mod/releases/tag/v3.0.0
[2.0.1]: https://github.com/zeromodern/agentkit-provider-0mod/releases/tag/v2.0.1
[2.0.0]: https://github.com/zeromodern/agentkit-provider-0mod/releases/tag/v2.0.0
