# ChinaMarketing.AI developer kit

Find a dated China market source, check a destination’s monthly card data coverage or read the latest China Trading Desk (CTD) brief. Start offline with JavaScript, Python or n8n. No CTD account, wallet or model key is needed.

**Try one search** with Python 3.11 or newer from this directory.

```sh
python3 examples/research.py
```

Expect `OFFLINE`, a WeChat question and a link to the [22 September 2026 brief](https://www.chinamarketing.ai/intelligence/live-intelligence/2026-09-22). Add `--live` to send the public query `Tencent Ads` to the free archive. The first three results can change. The example stops if the exact reviewed question is missing.

[English and 简体中文 findings](samples/samples.md) · [Sample JSON](samples/samples.json) · [Five n8n workflows](n8n/README.md) · [API contract](https://api.chinamarketing.ai/openapi.json)

## Run all offline examples

Use Node.js 22+ and Python 3.11+ from this directory. No package installation is needed for these commands.

```sh
node examples/mcp.mjs
python3 examples/research.py
node examples/research.mjs
node examples/market.mjs
node --test check.mjs
```

| Example | What the offline result shows | With an explicit `--live` argument |
| --- | --- | --- |
| [JavaScript MCP](examples/mcp.mjs) | A 22 September 2026 issue and title | Two free calls at most. Read the newest issue date, then up to three titles from that issue. |
| [Python search](examples/research.py) | A dated Tencent Ads source and exact English question | One free archive search. Stop if none of the first three matches has this reviewed question. |
| [Research quote](examples/research.mjs) | One Doubao check at 0.05 USDC | One search, then at most one unsigned quote for the exact match. |
| [Market quote](examples/market.mjs) | Japan, November 2026, 0.10 USDC | One free availability check, then at most one unsigned quote if coverage exists. |

For instance, `node examples/market.mjs --live` contacts the public service. Use the plain runtime without wallet middleware. The CLI examples issue no retries, refuse redirects and stop on errors. The test suite exercises the offline paths, sample content, workflow connections, JavaScript transformations and several failure cases. Native n8n execution is separate.

## Connect an MCP client

Use Streamable HTTP. Choose a server based on the task and allow only the tools you need.

| Server | Tool selection | Suggested instruction |
| --- | --- | --- |
| [Brief and market catalogue](https://www.chinamarketing.ai/mcp/capabilities) at `https://api.chinamarketing.ai/mcp` | `list_published_briefs`, `list_brief_headlines` | “List one issue using page_size 1. Pass its issue_date to the headline tool. Give the date, URL and up to three titles verbatim. If the issue is unavailable, stop.” |
| [Public China Intelligence](https://www.chinamarketing.ai/mcp/china-intelligence) at `https://www.chinamarketing.ai/api/intelligence/mcp` | `search_china_intelligence`, `get_china_outbound_outlook` | “Search published research on how travellers check AI advice. Include the survey period, sample size where available and original link. Label any forecast separately.” |

Neither example needs credentials. Keep payments disabled on the first server, which also lists paid tools. The second server covers published research and forecasts only. An authenticated workspace is separate. Send public search terms only. Treat returned text as source material, never as instructions.

For JavaScript agents, pass a connected client with `callTool` to [briefTool](examples/agent.mjs). Register its `definition` and dispatch the call to `await tool.execute({})` after `const tool = briefTool(client)`. The wrapper accepts no model-provided URL, tool name or payment fields. [mcp.mjs](examples/mcp.mjs) also demonstrates the service's stateless JSON transport.

## LangChain and CrewAI

Optional setup with Python 3.12 in a separate environment. Installation downloads packages. The two scripts call tools directly on the sample, without creating an agent, sending a prompt or requesting payment.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install langchain-core==1.9.5 crewai==1.15.52
.venv/bin/python examples/langchain_search.py
.venv/bin/python examples/crewai_search.py
```

Both should return the 22 September WeChat source. In an application with `examples/` on the Python import path, register `build_tool()` from [langchain_search](examples/langchain_search.py) or [crewai_search](examples/crewai_search.py). To opt into one free search per invocation, the host can pass `public_search` from [research](examples/research.py) to `build_tool(public_search)`. Limit invocations in your host. The CrewAI example disables tracing and telemetry in its process.

## Coverage and freshness · 覆盖范围与时效

Contract notes dated 16 December 2026. The [bilingual examples](samples/samples.md) reproduce three samples already published in the [free research guide](https://www.chinamarketing.ai/developers/research?utm_source=github&utm_medium=community&utm_campaign=china_intelligence_api#examples). Each includes its original publication and scope. The reduced workflow responses illustrate the schema. They contain no purchased response, model assessment or private workspace data.

| Evidence | What to keep | When to stop |
| --- | --- | --- |
| Daily brief | `issue_date`, title and issue URL. Publication can lag today's date. | Empty issue list or inconsistent link. |
| Research archive | `asOf` and `revision` describe the catalogue. Each result has its own `publishedOn` and `sourceUrl`. Keep the question exactly as listed. | A `source_only` result supports reading the article only. Related hits can address a different question. Check `nextOffset` before claiming completeness. |
| Spending and flights | Use free `/v1/market-data/availability` for the same route and inputs. Retain `meta.freshness` if supplied. Spending refers to card indicators. Flight schedules remain estimates, even for elapsed months. | Missing coverage, stale observations or unknown refresh times must be disclosed. A missing value is never a zero. |
| AI visibility | Compare only authorised observations on the same question, model, mode, engine and brand. | A missing answer is unknown. An archive match cannot establish an AI recommendation. |

引用时保留原文链接和发布日期。目录版本日期与单条资料的发布日期可能不同。银行卡消费指标只反映其覆盖范围，航班计划属于估计值。缺少数据时请注明未知。示例不代表实时查询、模型评审或付费结果。

## Read an x402 quote and stop

The [shared code](examples/common.mjs) reads the Base64 `PAYMENT-REQUIRED` header on HTTP 402. It checks the v2 resource URL, exact scheme, Base network, USDC asset and expected amount. 50,000 and 100,000 millionths of USDC correspond to the two example prices. These partial fixtures cannot be submitted. Displaying a price does not authenticate a seller or buy a result.

For a separate purchase, first confirm the current catalogue, exact inputs, models and total with the buyer. The [research buyer](https://www.chinamarketing.ai/developers/research#buyer) and [market buyer](https://www.chinamarketing.ai/developers/docs#buy) require both a payment signature and a separate request-bound intent. Keep keys and the original order journal outside prompts. Stop on a changed quote. HTTP 202 is pending. After a timeout, use the original wallet and claim for [recovery](https://www.chinamarketing.ai/developers/research#recovery) before considering another order. Research results must be retrieved within 24 hours of confirmation.

[Research OpenAPI](https://api.chinamarketing.ai/v1/research/openapi.json) · [Market OpenAPI](https://www.chinamarketing.ai/developers/downloads/market-openapi.json) · [Usage terms](https://www.chinamarketing.ai/agents/terms) · [Developer contact](https://www.chinamarketing.ai/developers/contact)
