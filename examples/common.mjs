// Node 22+. No dependencies, credentials, payment middleware or automatic retries.
import { pathToFileURL } from "node:url";

export const api = "https://api.chinamarketing.ai";
export const archive = "https://www.chinamarketing.ai/intelligence/live-intelligence/";
export const post = body => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// These partial offers let you practise reading a price. They cannot be submitted.
export function exampleOffer(path, amount) {
  const quote = {
    x402Version: 2,
    resource: { url: api + path },
    accepts: [{ network: "eip155:8453", scheme: "exact", amount,
      asset: "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913" }],
  };
  return new Response(null, {
    status: 402,
    headers: { "Payment-Required": Buffer.from(JSON.stringify(quote)).toString("base64") },
  });
}

// Display only. The production buyer separately authenticates seller, purchase intent and terms.
export function readPrice(response, path, expected) {
  if (response.status !== 402) throw Error("No quote. HTTP " + response.status);
  const encoded = response.headers.get("payment-required");
  if (!encoded) throw Error("Missing quote");
  const quote = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  const offer = quote.accepts?.[0];
  if (quote.x402Version !== 2 || quote.resource?.url !== api + path ||
      quote.accepts?.length !== 1 || offer.scheme !== "exact" ||
      offer.network !== "eip155:8453" || offer.asset?.toLowerCase() !== "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913" ||
      offer.amount !== expected) throw Error("Unexpected quote. Review the current contract.");
  return (Number(expected) / 1e6).toFixed(2) + " USDC on Base";
}

async function live(path, init = {}) {
  const url = new URL(path, api);
  if (url.origin !== api) throw Error("Unexpected host");
  return fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(15000) });
}

export async function run(module, workflow, fixture) {
  if (!process.argv[1] || module !== pathToFileURL(process.argv[1]).href) return;
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== "--live")) throw Error("Pass only --live or no arguments");
  const online = args.length === 1;
  console.log(online ? "LIVE · unsigned requests" : "OFFLINE · illustrative fixture");
  console.log(JSON.stringify(await workflow(online ? live : fixture), null, 2));
}
