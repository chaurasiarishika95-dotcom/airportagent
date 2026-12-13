// Public MCP endpoint: POST /api/mcp (Streamable HTTP, stateless).
// Any MCP client (e.g. MCP Inspector, Claude Desktop via a remote connector) can list and call the
// same 10 tools. Each request gets a fresh copy of the SAMPLE data, so nothing persists here.
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "../lib/mcp-server.mjs";
import { createStore } from "../lib/store.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Allow", "POST");
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed. This stateless MCP endpoint accepts POST only." }, id: null }));
  }
  const server = createMcpServer(createStore());
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on("close", () => { transport.close(); server.close(); });
  try {
    await server.connect(transport);
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    await transport.handleRequest(req, res, body);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null }));
    }
  }
}
