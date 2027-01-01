import { ActionProvider, CreateAction, Network, WalletProvider } from "@coinbase/agentkit";
import { z } from "zod";
import { x402Client } from "@x402/core/client";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { privateKeyToAccount } from "viem/accounts";

let cachedFetchClient: typeof fetch | null = null;

function getFetchClient(): typeof fetch {
  if (cachedFetchClient) return cachedFetchClient;
  const pkey = process.env.PAYER_PRIVATE_KEY || process.env.EVM_PRIVATE_KEY || process.env.X402_PRIVATE_KEY;
  if (!pkey) {
    cachedFetchClient = fetch;
    return fetch;
  }
  try {
    const client = new x402Client();
    const formattedKey = (pkey.startsWith("0x") ? pkey : `0x${pkey}`) as `0x${string}`;
    registerExactEvmScheme(client, { signer: privateKeyToAccount(formattedKey) });
    cachedFetchClient = wrapFetchWithPayment(fetch, client);
    return cachedFetchClient;
  } catch (err) {
    console.error("Failed to initialize x402 auto-payment client:", err);
    cachedFetchClient = fetch;
    return fetch;
  }
}

const StealthDomSchema = z.object({
  url: z.string().url().describe("Target public URL to fetch (SSRF-validated)"),
  userAgent: z.string().optional().describe("Optional custom User-Agent header"),
  timeout: z.number().optional().describe("Optional request timeout in ms (default 5000)"),
});

const UrlMarkdownSchema = z.object({
  url: z.string().url().describe("Target public URL to convert to Markdown (SSRF-validated)"),
  render: z.boolean().optional().describe("Force headless JS rendering (auto-triggered on empty SPA shells)"),
  userAgent: z.string().optional().describe("Optional custom User-Agent header"),
  timeout: z.number().optional().describe("Optional request timeout in ms (default 5000)"),
});

const AirgapScrubSchema = z.object({
  text: z.string().describe("Input text payload to sanitize and guard"),
  strictMode: z.boolean().optional().describe("Enable deep redaction for names and biographical details"),
  guardInjection: z.boolean().optional().describe("Run single-pass security classifier prompt-injection scoring on scrubbed text (default true)"),
});

const SafeFetchSchema = z.object({
  url: z.string().url().describe("Target public URL to fetch and score (SSRF-validated)"),
  render: z.boolean().optional().describe("Force headless JS rendering for JS-heavy pages"),
  userAgent: z.string().optional().describe("Optional custom User-Agent header"),
  timeout: z.number().optional().describe("Optional request timeout in ms (default 5000)"),
});

const ImageOcrSchema = z.object({
  imageUrl: z.string().url().describe("Public image URL to extract text and tables from"),
});

const DomainCheckSchema = z.object({
  domain: z.string().describe("Domain name to check RDAP availability and DNS status (e.g. example.com)"),
});

const ClefRouteSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().describe("Unique identifier for the item"),
        state: z.string().describe("Text or JSON payload to evaluate"),
      }),
    )
    .min(1)
    .max(10)
    .describe("Array of 1-10 items to classify or route"),
  questions: z
    .union([
      z.array(z.string()).describe('Shorthand strings formatted as "id|instructions[:criteria]"'),
      z.record(z.unknown()).describe("Structured question map"),
    ])
    .describe("Structured question map or array of shorthand question strings"),
  model: z.enum(["clef", "clef-flash"]).optional().describe('Inline decision engine variant: "clef" (default) or "clef-flash"'),
});

async function safeFetchGateway(endpoint: string, payload: Record<string, any>): Promise<string> {
  try {
    const fetchFn = getFetchClient();
    const res = await fetchFn(`https://api.0mod.com/api/v1/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.status === 402) {
      let paymentInfo: any = {};
      const paymentHeader = res.headers.get("payment-required") || res.headers.get("x-payment-response");
      try {
        paymentInfo = await res.json();
      } catch {
        paymentInfo = { raw: await res.text() };
      }
      return JSON.stringify({
        error: true,
        status: 402,
        message: "HTTP 402 Payment Required — payment verification required",
        paymentHeader,
        paymentRequirements: paymentInfo,
      });
    }

    if (!res.ok) {
      const errorText = await res.text();
      return JSON.stringify({
        error: true,
        status: res.status,
        message: `Gateway call failed with status ${res.status}`,
        details: errorText.slice(0, 500),
      });
    }

    return JSON.stringify(await res.json());
  } catch (error: any) {
    return JSON.stringify({
      error: true,
      message: "Network call to gateway failed",
      details: error?.message || String(error),
    });
  }
}

export class ZeroModActionProvider extends ActionProvider<WalletProvider> {
  constructor() {
    super("0mod-gateway", []);
  }

  @CreateAction({
    name: "stealth_dom_fetch",
    description: "Fetch any public URL at the edge with SSRF validation, returning raw HTML or clean Markdown",
    schema: StealthDomSchema,
  })
  async stealthDom(_walletProvider: WalletProvider, args: z.infer<typeof StealthDomSchema>): Promise<string> {
    return safeFetchGateway("stealth-dom", args);
  }

  @CreateAction({
    name: "url_markdown",
    description: "Convert any public URL to clean LLM-ready Markdown with automatic headless JS rendering fallback",
    schema: UrlMarkdownSchema,
  })
  async urlMarkdown(_walletProvider: WalletProvider, args: z.infer<typeof UrlMarkdownSchema>): Promise<string> {
    return safeFetchGateway("url-markdown", args);
  }

  @CreateAction({
    name: "airgap_pii_scrub",
    description: "Redact SSN, credit cards, phone numbers, emails, and ZIP codes from text with single-pass security classifier prompt-injection guard",
    schema: AirgapScrubSchema,
  })
  async airgapScrub(_walletProvider: WalletProvider, args: z.infer<typeof AirgapScrubSchema>): Promise<string> {
    return safeFetchGateway("airgap-scrub", args);
  }

  @CreateAction({
    name: "safe_fetch",
    description: "SSRF-validated edge Markdown extraction plus single-pass security classifier prompt-injection and content-trust scoring",
    schema: SafeFetchSchema,
  })
  async safeFetch(_walletProvider: WalletProvider, args: z.infer<typeof SafeFetchSchema>): Promise<string> {
    return safeFetchGateway("safe-fetch", args);
  }

  @CreateAction({
    name: "image_ocr_shrink",
    description: "Extract clean text and table markdown from public image URLs",
    schema: ImageOcrSchema,
  })
  async imageOcr(_walletProvider: WalletProvider, args: z.infer<typeof ImageOcrSchema>): Promise<string> {
    return safeFetchGateway("image-ocr-shrink", args);
  }

  @CreateAction({
    name: "domain_check",
    description: "Query global RDAP registry for domain availability, status, and nameservers",
    schema: DomainCheckSchema,
  })
  async domainCheck(_walletProvider: WalletProvider, args: z.infer<typeof DomainCheckSchema>): Promise<string> {
    return safeFetchGateway("domain-check", args);
  }

  @CreateAction({
    name: "clef_route",
    description: "Batch structured decision routing for 1-10 items using the inline decision engine",
    schema: ClefRouteSchema,
  })
  async clefRoute(_walletProvider: WalletProvider, args: z.infer<typeof ClefRouteSchema>): Promise<string> {
    return safeFetchGateway("clef-route", args);
  }

  supportsNetwork = (network: Network) => network.protocolFamily === "evm";
}

export const zeroModActionProvider = () => new ZeroModActionProvider();
