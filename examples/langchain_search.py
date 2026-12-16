"""One fixed lookup. The host selects the transport."""
from langchain_core.tools import tool
from research import find_source, fixture


def build_tool(search=fixture):
    @tool
    def find_tencent_ads_source() -> dict:
        """Return the dated CTD source and exact eligible WeChat question for a media brief."""
        return find_source(search)

    return find_tencent_ads_source


if __name__ == "__main__":
    print("OFFLINE · illustrative fixture")
    print(build_tool().invoke({}))
