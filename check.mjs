import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { campaignBrief } from "./examples/research.mjs";
import { spendingCoverage } from "./examples/market.mjs";
import { exampleOffer, readPrice } from "./examples/common.mjs";
import { briefTool } from "./examples/agent.mjs";

globalThis.fetch = () => { throw Error("Network disabled"); };
const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const samples = json("./samples/samples.json");

test("Dated bilingual examples and CLI fixtures", () => {
  for (const s of samples) {
    assert.match(s.date, /^2026-\d\d-\d\d$/);
    assert.ok(s.question && s.answer && s.scope && s.source.startsWith("https://www.chinamarketing.ai/"));
    for (const key of ["answerZh","questionZh","scopeZh"]) assert.match(s[key], /\p{Script=Han}/u);
  }
  for (const [file, expected] of [["research.mjs","0.05 USDC"], ["market.mjs","0.10 USDC"],
    ["mcp.mjs",samples[0].source],["research.py",samples[0].question]]) {
    const python = file.endsWith(".py");
    const output = execFileSync(python ? "python3" : process.execPath,
      python ? ["-B",file] : [file],
      { cwd:new URL("./examples/",import.meta.url),encoding:"utf8" });
    assert.ok(output.startsWith("OFFLINE") && output.includes(expected));
  }
});

test("Missing evidence skips quote, changed price fails, agent arguments blocked", async () => {
  let count = 0;
  const reply = body => async () => { count++; return Response.json(body); };
  await campaignBrief(reply({items:[{status:"source_only",questions:[samples[0].question]}]}));
  await spendingCoverage(reply({pricing:{payment_status:"free"}, data:{route:"spend/summary",price_usd:"0.10",available:false}}));
  assert.equal(count,2);
  assert.throws(() => readPrice(exampleOffer("/quote","100000"),"/quote","50000"));
  await assert.rejects(briefTool(null).execute({url:"https://example.org"}), /empty object/);
});

// A small fixture harness for these trusted examples. Native import is a separate check.
const expected = {
  "daily-briefing": ["/mcp", rows => assert.equal(rows[0].url,samples[0].source)],
  "traveller-spending": ["/v1/market-data/availability", rows => assert.equal(rows[0].available,true)],
  "brand-visibility": [null, rows => assert.equal(rows[0].decision,"Mention in second observation only")],
  "research-assistant": ["/v1/research/search_china_research", rows => assert.equal(rows[0].sources[0].exactQuestions[1],samples[0].questionZh)],
  "platform-alerts": ["/v1/research/search_china_research", rows => assert.deepEqual(rows.map(r=>r.alerts[0].id),samples.slice(0,2).map(s=>s.id))]
};
assert.equal(readdirSync(new URL("./n8n/", import.meta.url)).filter(n=>n.endsWith(".json")).length,5);
for (const [file,[path, verify]] of Object.entries(expected)) test(file, () => {
  const {nodes: canvas,connections,active,versionId} = json("./n8n/"+file+".json");
  assert.equal(active,false);
  assert.ok(versionId);
  const notes = canvas.filter(n => n.type === "n8n-nodes-base.stickyNote");
  const nodes = canvas.filter(n => !notes.includes(n));
  assert.equal(notes.length,path ? 3 : 1);
  assert.equal(notes[0].parameters.color,1);
  const overview = notes[0].parameters.content;
  assert.match(overview,/^### How it works[\s\S]*### Setup[\s\S]*### Customization/);
  const words = overview.trim().split(/\s+/).length;
  assert.ok(words >= 100 && words <= 300);
  for (const note of notes.slice(1)) {
    assert.equal(note.parameters.color,7);
    assert.ok(note.parameters.content.split(/\s+/).length < 50);
  }
  assert.equal(nodes.length,path ? 4 : 3);
  assert.equal(nodes[0].type,"n8n-nodes-base.manualTrigger");
  for (const [i,node] of nodes.entries()) {
    assert.ok(!node.credentials && !node.webhookId);
    if (i) assert.equal(connections[nodes[i-1].name].main[0][0].node,node.name);
  }
  if (path) {
    assert.equal(nodes[2].type,"n8n-nodes-base.httpRequest");
    assert.equal(nodes[2].disabled,true);
    assert.equal(nodes[2].parameters.url,"https://api.chinamarketing.ai"+path);
    assert.equal(nodes[2].parameters.options.redirect.redirect.followRedirects,false);
  }
  const run = (node,context) => {
    assert.equal(node.type,"n8n-nodes-base.code");
    const out = runInNewContext("(()=>{"+node.parameters.jsCode+"})()",context,{ timeout:1000 });
    return JSON.parse(JSON.stringify(out));
  };
  const rows = run(nodes[1],{});
  const collection = items => ({first:()=>items[0],all:()=>items});
  const result = inputs => run(nodes.at(-1),{$input:collection(inputs),$:()=>collection(rows)}).map(o=>o.json);
  verify(result(rows));
  if (path) {
    const replies = rows.map(row=>({json:row.json.fixture}));
    if (file==="platform-alerts") {
      for (const reply of replies) reply.json.items.push({...reply.json.items[0]});
      for (const row of rows) row.json.request.since="2026-09-21";
      assert.ok(result(replies).every(row=>row.alerts.length===1));
      for (const row of rows) row.json.request.since="2026-09-29";
      assert.ok(result(replies).every(row=>row.alerts.length===0));
      for (const row of rows) row.json.request.since="2026-09-21";
    }
    verify(result(replies));
    if (file==="daily-briefing") {
      replies[0].json.result.structuredContent.briefs[0].url = "https://example.org";
      assert.throws(()=>result(replies), /issue link/);
      replies[0].json.result.structuredContent.briefs = [];
      assert.equal(result(replies)[0].decision,"No published issue available");
    }
    if (file==="traveller-spending") {
      replies[0].json.data.available=false;
      assert.equal(result(replies)[0].decision,"Skip purchase.");
      replies[0].json.pricing.payment_status="paid";
      assert.throws(()=>result(replies), /Coverage unknown/);
    }
    if (file==="research-assistant") {
      replies[0].json.items[0].status="source_only";
      assert.deepEqual(result(replies)[0].sources[0].exactQuestions,[]);
    }
  } else {
    rows[0].json.observations[1].mentioned=null;
    assert.equal(result(rows)[0].decision,"Insufficient comparable evidence");
  }
});
