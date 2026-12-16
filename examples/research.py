"""Fixed free lookup. No agent-supplied arguments, wallet, redirects or retries."""
import json
from http.client import HTTPSConnection
from pathlib import Path
import sys

QUESTION = "Which WeChat data sources did CTD list for Tencent Ads 3.0?"


def fixture():
    path = Path(__file__).resolve().parents[1] / "samples" / "samples.json"
    sample = json.loads(path.read_text(encoding="utf-8"))[0]
    return {"items": [
        {"status": "source_only", "questions": []},
        {"status": "reviewed", "questions": [sample["question"], sample["questionZh"]],
         "publishedOn": sample["date"], "sourceUrl": sample["source"]},
    ]}


def public_search():
    connection = HTTPSConnection("api.chinamarketing.ai", timeout=15)
    try:
        connection.request(
            "POST", "/v1/research/search_china_research",
            json.dumps({"query": "Tencent Ads", "limit": 3}),
            {"Content-Type": "application/json"},
        )
        response = connection.getresponse()
        if response.status != 200:
            raise RuntimeError(f"Search stopped at HTTP {response.status}")
        return json.load(response)
    finally:
        connection.close()


def find_source(search=fixture):
    for item in search()["items"]:
        if item["status"] == "reviewed" and QUESTION in item["questions"]:
            return {"question": QUESTION, "source": item["sourceUrl"], "date": item["publishedOn"]}
    return {"decision": "No eligible match in the results. Stop."}


if __name__ == "__main__":
    if sys.argv[1:] not in ([], ["--live"]):
        raise SystemExit("Pass only --live or no arguments")
    live = len(sys.argv) == 2
    print("LIVE · free search" if live else "OFFLINE · illustrative fixture")
    print(json.dumps(find_source(public_search if live else fixture), indent=2))
