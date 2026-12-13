// Opens one session: the sample data, the MCP server, and an MCP client connected to it.
// Every agent reaches data only through `call()`, which goes over MCP and is limited to that agent's tools.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer } from "./mcp-server.mjs";
import { createStore } from "./store.mjs";

export const TRAVELLER = "U1";

export const AGENT_TOOLS = {
  Orchestrator: ["get_flight_status", "get_traveller_profile", "get_bookings", "simulate_delay", "create_support_ticket"],
  "Lounge agent": ["check_lounge_eligibility", "book_lounge"],
  "Food agent": ["list_gate_outlets", "order_to_gate"],
  "Cab agent": ["get_cab_booking", "reschedule_cab"],
  "Gate agent": ["get_time_to_gate", "set_gate_reminder"],
  "Assist agent": ["get_assist_booking", "reschedule_assist"],
};

export async function openSession(saved, scenario) {
  const store = createStore(saved?.data, scenario);
  const plan = saved?.plan && Array.isArray(saved.plan.items) ? structuredClone(saved.plan) : null;
  const server = createMcpServer(store);
  const client = new Client({ name: "airport-orchestrator", version: "2.0.0" });
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  await server.connect(serverT);
  await client.connect(clientT);
  const trace = [];

  const s = {
    store, plan, trace, client,
    get flightId() { return store.activeFlight; },
    async call(agent, tool, args) {
      if (!AGENT_TOOLS[agent]?.includes(tool)) throw new Error(`${agent} is not allowed to call ${tool}`);
      const t0 = Date.now();
      const r = await client.callTool({ name: tool, arguments: args });
      const result = JSON.parse(r.content[0].text);
      trace.push({ kind: "tool", agent, tool, args, result, ms: Date.now() - t0 });
      return result;
    },
    think(agent, text) { trace.push({ kind: "think", agent, text }); },
    handoff(from, to, why) { trace.push({ kind: "handoff", from, to, why }); },
    guard(text, ok) { trace.push({ kind: "guard", text, ok }); },
    async close() { await client.close(); await server.close(); },
  };
  return s;
}
