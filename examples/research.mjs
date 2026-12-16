import { archive, exampleOffer, post, readPrice, run } from "./common.mjs";

const search = "/v1/research/search_china_research";
const assessment = "/v1/research/get_china_ai";
const question = "Which WeChat data sources did CTD list for Tencent Ads 3.0?";

export async function campaignBrief(request) {
  const response = await request(search, post({ query: "Tencent Ads", limit: 3 }));
  if (!response.ok) throw Error("Search unavailable. HTTP " + response.status);
  const { items } = await response.json();
  // A related source or another question is not a substitute for this specific finding.
  const match = items.find(item => item.status === "reviewed" && item.questions.includes(question));
  if (!match) return { decision: "Skip quote. No matching reviewed question in these results." };
  const input = { question, models: ["doubao"] };
  const quote = await request(assessment, post(input));
  return {
    input, source: match.sourceUrl, publishedOn: match.publishedOn,
    price: readPrice(quote, assessment, "50000"),
    decision: "Review the dated source and request approval before purchase.",
  };
}

// Reduced search result for the 22 September 2026 CTD issue. No model verdict is simulated.
function fixture(path) {
  if (path === search) return Response.json({ items: [
    { status: "source_only", questions: [] },
    { status: "reviewed", publishedOn: "2026-09-22", sourceUrl: archive + "2026-09-22",
      questions: [question, "CTD 简报列出了腾讯广告 3.0 整合的哪些微信数据来源？"] },
  ] });
  if (path === assessment) return exampleOffer(path, "50000");
  throw Error("Unexpected path");
}
await run(import.meta.url, campaignBrief, fixture);
