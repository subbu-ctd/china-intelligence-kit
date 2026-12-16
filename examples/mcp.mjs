import { archive, post, run } from "./common.mjs";

const version = "2026-07-28";
const list = "list_published_briefs";
const headlines = "list_brief_headlines";

// Pass a connected MCP client or the small HTTP transport below.
export async function latestBrief(client) {
  async function read(name, args) {
    const result = await client.callTool({ name, arguments: args });
    if (result.isError || result._meta?.["x402/payment-required"] || !result.structuredContent)
      throw Error("Free tool unavailable. Stop.");
    return result.structuredContent;
  }
  const { briefs } = await read(list, { page_size: 1 });
  if (!briefs.length) return { decision: "No published issue available." };
  const { issue_date } = briefs[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issue_date)) throw Error("Invalid issue date");
  const issue = await read(headlines, { issue_date });
  if (issue.issue_date !== issue_date || !issue.headlines.length || issue.url !== archive + issue_date)
    throw Error("Cannot verify the issue. Refresh the list.");
  return { issue_date, source: issue.url, titles: issue.headlines.slice(0, 3).map(item => item.title) };
}

// Only the two free brief tools are available through this adapter.
export function briefClient(request) {
  let nextId = 0;
  return { async callTool({ name, arguments: args }) {
    if (![list, headlines].includes(name)) throw Error("Tool outside the brief reader");
    const method = "tools/call";
    const id = ++nextId;
    const message = post({ jsonrpc: "2.0", id, method, params: {
      name, arguments: args, _meta: {
        "io.modelcontextprotocol/protocolVersion": version,
        "io.modelcontextprotocol/clientCapabilities": {},
      },
    } });
    Object.assign(message.headers, { "MCP-Protocol-Version": version, "Mcp-Method": method,
      "Mcp-Name": name, Accept: "application/json, text/event-stream" });
    const response = await request("/mcp", message);
    if (!response.ok) throw Error("MCP unavailable. HTTP " + response.status);
    const reply = await response.json();
    if (reply.id !== id || reply.error || !reply.result)
      throw Error("Invalid MCP response");
    return reply.result;
  } };
}

// Illustrative one-issue archive. A live call uses the newest available issue.
function fixture(path, init) {
  const { id, params } = JSON.parse(init.body);
  const issue_date = "2026-09-22";
  const structuredContent = params.name === list ? { briefs: [{ issue_date }] } : {
    issue_date, url: archive + issue_date,
    headlines: [{ title: "Tencent Ads 3.0 Unifies WeChat Ecosystem Data, Adds AIGC Creative and Private Domain Retargeting" }],
  };
  return Response.json({ jsonrpc: "2.0", id, result: { structuredContent } });
}
await run(import.meta.url, request => latestBrief(briefClient(request)), fixture);
