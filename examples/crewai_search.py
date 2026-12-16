"""Call a CrewAI tool directly without constructing an agent or loading an LLM."""
import json
import os

os.environ["CREWAI_DISABLE_TELEMETRY"] = "true"
os.environ["CREWAI_TRACING_ENABLED"] = "false"
os.environ["OTEL_SDK_DISABLED"] = "true"

from crewai.tools import tool
from research import find_source, fixture


def build_tool(search=fixture):
    @tool("Find Tencent Ads source")
    def find_tencent_ads_source() -> str:
        """Return the dated CTD source and exact eligible WeChat question for a media brief."""
        return json.dumps(find_source(search), ensure_ascii=False)

    return find_tencent_ads_source


if __name__ == "__main__":
    print("OFFLINE · illustrative fixture")
    print(build_tool().run())
