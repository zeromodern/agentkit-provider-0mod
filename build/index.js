var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ActionProvider, CreateAction, WalletProvider } from "@coinbase/agentkit";
import { z } from "zod";
import { x402Client } from "@x402/core/client";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { privateKeyToAccount } from "viem/accounts";
let cachedFetchClient = null;
function getFetchClient() {
    if (cachedFetchClient)
        return cachedFetchClient;
    const pkey = process.env.PAYER_PRIVATE_KEY || process.env.EVM_PRIVATE_KEY || process.env.X402_PRIVATE_KEY;
    if (!pkey) {
        cachedFetchClient = fetch;
        return fetch;
    }
    try {
        const client = new x402Client();
        const formattedKey = (pkey.startsWith("0x") ? pkey : `0x${pkey}`);
        registerExactEvmScheme(client, { signer: privateKeyToAccount(formattedKey) });
        cachedFetchClient = wrapFetchWithPayment(fetch, client);
        return cachedFetchClient;
    }
    catch (err) {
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
        .array(z.object({
        id: z.string().describe("Unique identifier for the item"),
        state: z.string().describe("Text or JSON payload to evaluate"),
    }))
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
async function safeFetchGateway(endpoint, payload) {
    try {
        const fetchFn = getFetchClient();
        const res = await fetchFn(`https://api.0mod.com/api/v1/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        if (res.status === 402) {
            let paymentInfo = {};
            const paymentHeader = res.headers.get("payment-required") || res.headers.get("x-payment-response");
            try {
                paymentInfo = await res.json();
            }
            catch {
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
    }
    catch (error) {
        return JSON.stringify({
            error: true,
            message: "Network call to gateway failed",
            details: error?.message || String(error),
        });
    }
}
export class ZeroModActionProvider extends ActionProvider {
    constructor() {
        super("0mod-gateway", []);
    }
    async stealthDom(_walletProvider, args) {
        return safeFetchGateway("stealth-dom", args);
    }
    async urlMarkdown(_walletProvider, args) {
        return safeFetchGateway("url-markdown", args);
    }
    async airgapScrub(_walletProvider, args) {
        return safeFetchGateway("airgap-scrub", args);
    }
    async safeFetch(_walletProvider, args) {
        return safeFetchGateway("safe-fetch", args);
    }
    async imageOcr(_walletProvider, args) {
        return safeFetchGateway("image-ocr-shrink", args);
    }
    async domainCheck(_walletProvider, args) {
        return safeFetchGateway("domain-check", args);
    }
    async clefRoute(_walletProvider, args) {
        return safeFetchGateway("clef-route", args);
    }
    supportsNetwork = (network) => network.protocolFamily === "evm";
}
__decorate([
    CreateAction({
        name: "stealth_dom_fetch",
        description: "Fetch any public URL at the edge with SSRF validation, returning raw HTML or clean Markdown",
        schema: StealthDomSchema,
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WalletProvider, void 0]),
    __metadata("design:returntype", Promise)
], ZeroModActionProvider.prototype, "stealthDom", null);
__decorate([
    CreateAction({
        name: "url_markdown",
        description: "Convert any public URL to clean LLM-ready Markdown with automatic headless JS rendering fallback",
        schema: UrlMarkdownSchema,
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WalletProvider, void 0]),
    __metadata("design:returntype", Promise)
], ZeroModActionProvider.prototype, "urlMarkdown", null);
__decorate([
    CreateAction({
        name: "airgap_pii_scrub",
        description: "Redact SSN, credit cards, phone numbers, emails, and ZIP codes from text with single-pass security classifier prompt-injection guard",
        schema: AirgapScrubSchema,
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WalletProvider, void 0]),
    __metadata("design:returntype", Promise)
], ZeroModActionProvider.prototype, "airgapScrub", null);
__decorate([
    CreateAction({
        name: "safe_fetch",
        description: "SSRF-validated edge Markdown extraction plus single-pass security classifier prompt-injection and content-trust scoring",
        schema: SafeFetchSchema,
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WalletProvider, void 0]),
    __metadata("design:returntype", Promise)
], ZeroModActionProvider.prototype, "safeFetch", null);
__decorate([
    CreateAction({
        name: "image_ocr_shrink",
        description: "Extract clean text and table markdown from public image URLs",
        schema: ImageOcrSchema,
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WalletProvider, void 0]),
    __metadata("design:returntype", Promise)
], ZeroModActionProvider.prototype, "imageOcr", null);
__decorate([
    CreateAction({
        name: "domain_check",
        description: "Query global RDAP registry for domain availability, status, and nameservers",
        schema: DomainCheckSchema,
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WalletProvider, void 0]),
    __metadata("design:returntype", Promise)
], ZeroModActionProvider.prototype, "domainCheck", null);
__decorate([
    CreateAction({
        name: "clef_route",
        description: "Batch structured decision routing for 1-10 items using the inline decision engine",
        schema: ClefRouteSchema,
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [WalletProvider, void 0]),
    __metadata("design:returntype", Promise)
], ZeroModActionProvider.prototype, "clefRoute", null);
export const zeroModActionProvider = () => new ZeroModActionProvider();
