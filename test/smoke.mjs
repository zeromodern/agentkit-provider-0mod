#!/usr/bin/env node
/**
 * Dependency-light smoke test for @zeromodern/agentkit-provider-0mod v3.0.0.
 *
 * Imports the built entry (build/index.js) and asserts the exact 7 live
 * x402-api v2 SKUs are registered with no retired actions remaining.
 */
import assert from "node:assert";
import { ZeroModActionProvider, zeroModActionProvider } from "../build/index.js";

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

console.log("smoke: agentkit-provider-0mod actions =", actions.length);
console.log("smoke: action names =", names.join(", "));
console.log("SMOKE PASS: @zeromodern/agentkit-provider-0mod");
