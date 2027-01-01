/**
 * Zero-Trust Agent Firewall & Web Ingestion Example
 *
 * Demonstrates protecting an autonomous Coinbase AgentKit workflow with the
 * 7 live 0mod x402-api v2 actions settled per call in Base USDC (see live
 * HTTP 402 PAYMENT-REQUIRED headers or https://api.0mod.com/api/v1/discovery):
 *   1. safe_fetch        — fetch untrusted URL + prompt-injection score
 *   2. airgap_pii_scrub  — redact PII before sending text to an LLM
 *   3. url_markdown      — clean Markdown extraction with JS fallback
 *   4. clef_route        — batch routing via inline decision engine
 *
 * Prerequisites:
 *   npm install @coinbase/agentkit @zeromodern/agentkit-provider-0mod viem
 *   export PAYER_PRIVATE_KEY="0x..." # Base Mainnet wallet funded with USDC
 */

import { AgentKit } from "@coinbase/agentkit";
import { zeroModActionProvider } from "@zeromodern/agentkit-provider-0mod";

async function runZeroTrustIngestion() {
  const provider = zeroModActionProvider();

  // Register the 0mod provider with Coinbase AgentKit
  await AgentKit.from({
    actionProviders: [provider],
  });

  // 1. Fetch an untrusted URL and check prompt-injection risk before reading it
  const safeRes = JSON.parse(
    await provider.safeFetch({} as any, {
      url: "https://example.com",
      render: false,
    }),
  );
  console.log("safe_fetch:", {
    action: safeRes.recommended_action,
    injection_risk: safeRes.injection_risk,
    content_trust: safeRes.content_trust,
    words: safeRes.word_count,
  });

  if (safeRes.recommended_action && safeRes.recommended_action !== "allow") {
    console.warn("Untrusted content flagged — aborting LLM ingestion.");
    return;
  }

  // 2. Scrub PII/PCI from user-submitted text before passing to a model
  const scrubRes = JSON.parse(
    await provider.airgapScrub({} as any, {
      text: "Reach Jane Doe at jane@example.com or 555-123-4567. SSN 123-45-6789.",
      strictMode: false,
      guardInjection: true,
    }),
  );
  console.log("airgap_pii_scrub:", {
    scrubbed: scrubRes.scrubbed,
    entities_redacted: scrubRes.entities_redacted,
    injection_risk: scrubRes.injection_risk,
  });

  // 3. Convert a public page to clean Markdown with automatic JS fallback
  const mdRes = JSON.parse(
    await provider.urlMarkdown({} as any, {
      url: "https://example.com",
      render: false,
    }),
  );
  console.log("url_markdown:", {
    title: mdRes.title,
    word_count: mdRes.word_count,
    rendered: mdRes.rendered,
  });

  // 4. Route items in a single batch call via the inline decision engine
  const routeRes = JSON.parse(
    await provider.clefRoute({} as any, {
      model: "clef",
      items: [
        {
          id: "ticket-1",
          state: "URGENT: production login returning 500 for all users.",
        },
      ],
      questions: [
        "severity|Classify ticket severity:low=minor,medium=degraded,high=outage",
      ],
    }),
  );
  console.log("clef_route:", routeRes);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runZeroTrustIngestion().catch(console.error);
}

export { runZeroTrustIngestion };
