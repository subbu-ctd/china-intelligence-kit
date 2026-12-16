import { exampleOffer, readPrice, run } from "./common.mjs";

const route = "spend/summary";
const summary = "/v1/market-data/" + route;
const availability = "/v1/market-data/availability";

export async function spendingCoverage(request) {
  const inputs = { country: "Japan", month: "2026-11" };
  const response = await request(availability + "?" + new URLSearchParams({ route, ...inputs }));
  if (!response.ok) throw Error("Coverage unknown. HTTP " + response.status);
  const { data, pricing } = await response.json();
  if (pricing?.payment_status !== "free" || data?.route !== route || data.price_usd !== "0.10")
    throw Error("Unexpected coverage response");
  if (data.available !== true) return { ...inputs, decision: "Skip quote", reason: data.reason };
  const quote = await request(summary + "?" + new URLSearchParams(inputs));
  return { ...inputs, available: true, price: readPrice(quote, summary, "100000"),
    decision: "Show the month and price for approval before buying." };
}

function fixture(path) {
  if (path.startsWith(availability + "?")) return Response.json({
    pricing: { payment_status: "free" },
    data: { route, price_usd: "0.10", available: true, reason: null },
  });
  if (path.startsWith(summary + "?")) return exampleOffer(summary, "100000");
  throw Error("Unexpected path");
}
await run(import.meta.url, spendingCoverage, fixture);
