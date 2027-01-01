#!/usr/bin/env node
/**
 * Dependency-light smoke test for @zeromodern/agentkit-provider-0mod v3.0.1.
 *
 * Imports the built entry (build/index.js) and asserts the exact 7 live
 * x402-api v2 SKUs are registered with no retired actions remaining and no
 * hardcoded price literals across published package docs and sources.
 */
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ZeroModActionProvider, zeroModActionProvider } from "../build/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const EXPECTED_ACTIONS = [
  "ZeroModActionProvider_airgap_pii_scrub",
  "ZeroModActionProvider_clef_route",
  "ZeroModActionProvider_domain_check",
  "ZeroModActionProvider_image_ocr_shrink",
  "ZeroModActionProvider_safe_fetch",
  "ZeroModActionProvider_stealth_dom_fetch",
  "ZeroModActionProvider_url_markdown",
];

const provider = new ZeroModActionProvider();
assert.ok(provider instanceof ZeroModActionProvider, "unexpected provider shape");

const actions = provider.getActions(undefined);
const names = actions.map((a) => a.name).sort();

assert.strictEqual(actions.length, 7, `expected 7 agentkit actions, got ${actions.length}`);
assert.deepStrictEqual(names, EXPECTED_ACTIONS, `action surface mismatch: ${names.join(", ")}`);

// Confirm no retired crypto/* or dex_price_summary actions leaked back in
for (const name of names) {
  assert.ok(!name.includes("crypto_"), `retired crypto action present: ${name}`);
  assert.ok(!name.includes("dex_price_summary"), `retired dex_price_summary action present: ${name}`);
}

// Confirm the exported factory matches
assert.strictEqual(zeroModActionProvider().getActions(undefined).length, 7, "factory mismatch");

// Confirm zero hardcoded $0.0xx price literals across docs, source, examples, and package metadata
const PRICE_LITERAL_RE = /\$0\.0\d+/;
const filesToCheck = [
  "README.md",
  "CHANGELOG.md",
  "package.json",
  "src/index.ts",
  "examples/zero_trust_ingestion.ts",
];
for (const relPath of filesToCheck) {
  const fullPath = path.join(repoRoot, relPath);
  const content = fs.readFileSync(fullPath, "utf8");
  const match = content.match(PRICE_LITERAL_RE);
  assert.strictEqual(match, null, `hardcoded price literal found in ${relPath}: ${match?.[0]}`);
}

console.log("smoke: agentkit-provider-0mod actions =", actions.length);
console.log("smoke: action names =", names.join(", "));
console.log("smoke: hardcoded price literals = 0");
console.log("SMOKE PASS: @zeromodern/agentkit-provider-0mod");
