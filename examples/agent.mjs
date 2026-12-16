import { latestBrief } from "./mcp.mjs";

// Register this definition and handler in your agent's function dispatcher.
// The application supplies a connected MCP client. The model supplies no URL, tool name or wallet.
export function briefTool(client) {
  return {
    definition: {
      name: "latest_china_brief",
      description: "Get up to three titles from the latest CTD China Marketing Brief with its date and source URL.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
    },
    async execute(input) {
      if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length)
        throw Error("This tool accepts only an empty object");
      return latestBrief(client);
    },
  };
}
