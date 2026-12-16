# Five China market workflows for n8n

Choose one workflow below. All five start inactive, with no credentials, schedules, outbound messages or automatic payment.

1. Download the raw JSON file and choose **Import from File** in a new n8n workflow.
2. Read the yellow overview note, then inspect the **Inputs** code. Leave **Free public request** disabled where present.
3. Select **Execute workflow**. Open the final node’s output and check for **OFFLINE SAMPLE** or **SYNTHETIC EXAMPLE** before trying your own inputs.

| Import | First run | Optional use |
| --- | --- | --- |
| [Daily China market briefing](daily-briefing.json) | A dated lead and link from the sample issue | One free MCP request returns the latest published issue, which may predate today. Use the linked issue for details. Compare the result with the last date you used to avoid repeats. |
| [Traveller spending coverage](traveller-spending.json) | An illustrative Japan coverage check for November 2026 | Enable the free availability request and edit country and month in **Inputs**. Check the listed price, reason and available freshness metadata. No card total is requested. |
| [Chinese AI brand visibility](brand-visibility.json) | A synthetic brand appears in the second observation only | Local comparison only. Replace both records and the provenance label with authorised, de-identified observations. Use one pair with identical brand, engine, model, mode and question. Set unavailable mention status to `null`. No public brand-monitoring API, engine run, GEO score or authenticated connection is assumed. |
| [WeChat and Xiaohongshu alerts](platform-alerts.json) | Two sample publication lists after 21 September 2026 | Two free CTD archive searches, each limited to five results for the prior seven UTC dates and today. These are candidate alerts about published coverage. There is no platform scraping or delivery. The workflow removes duplicate IDs on each page. Compare IDs across runs and inspect `nextOffset` before treating the period as covered. |
| [China research assistant](research-assistant.json) | A citation and bilingual Tencent Ads questions | Edit the public query in **Inputs** for one free search. Check dated links, related matches and reviewed questions. The workflow prepares evidence for a person to read. It never generates an answer. |

To use a live source, inspect the fixed URL and enable just **Free public request**. This sends only the request fields from **Inputs**. The fixed fixtures do not update when you edit a query. Expect **PUBLIC RESPONSE** on success. Stop on HTTP errors or an unexpected response. A disabled request passes the original fixture through. Keep untrusted titles and links as data, and avoid entering customer material into stored workflow definitions or logs.

The workflows use only built-in Manual Trigger, Code, HTTP Request and Sticky Note nodes. On 16 December 2026, all five imported inactive and completed their sample runs in the n8n 2.0.3 CLI using a disposable database. Separate copies with an identifying test user agent returned public responses for all four network workflows. Hosted import and other n8n versions remain unverified. See the [kit guide](../README.md) for the API boundaries and portable checks.
