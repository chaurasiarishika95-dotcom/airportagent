// MCP server: 10 tools, each our own function. Data = SAMPLE (the session store), except
// get_flight_status, which uses live AirLabs data when AIRLABS_API_KEY is set.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const ok = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj) }] });
const fail = (msg) => ok({ error: msg });
export const addMin = (hhmm, m) => {
  const [h, mm] = hhmm.split(":").map(Number);
  const t = (((h * 60 + mm + m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

export function createMcpServer(store) {
  const { travellers, flights, lounges, outlets, cabs, bookings } = store;
  const newRef = () => "BKG-" + (1000 + bookings.length);
  const server = new McpServer({ name: "airport-agent-mcp", version: "1.0.0" });

  // 1
  server.registerTool("get_flight_status",
    { description: "Current status of a tracked flight: delay in minutes, new time, terminal, gate. Live AirLabs data if a key is set, otherwise sample data.",
      inputSchema: { flight: z.string() } },
    async ({ flight }) => {
      const key = process.env.AIRLABS_API_KEY;
      if (key && !flights[flight]?.simulated) {
        try {
          const r = await fetch(`https://airlabs.co/api/v9/flight?flight_iata=${encodeURIComponent(flight)}&api_key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(5000) });
          const j = await r.json();
          if (j?.response?.dep_time) {
            const f = j.response;
            const delayMin = Number(f.dep_delayed ?? f.delayed ?? 0) || 0;
            return ok({ source: "live", flight, status: delayMin >= 15 ? "DELAYED" : (f.status || "SCHEDULED"), delayMin,
              airport: f.dep_iata, terminal: f.dep_terminal ?? null, gate: f.dep_gate ?? null, scheduled: f.dep_time, estimated: f.dep_estimated ?? null, direction: "departure" });
          }
        } catch { /* fall back to sample data */ }
      }
      const f = flights[flight];
      if (!f) return fail(`Flight ${flight} is not being tracked`);
      return ok({ source: "sample", flight, ...f, newTime: addMin(f.scheduled, f.delayMin) });
    });

  // 2
  server.registerTool("simulate_delay",
    { description: "DEMO ONLY: set a delay on a sample flight so the delay flow can be shown live.",
      inputSchema: { flight: z.string(), delayMin: z.number().int().min(0).max(600) } },
    async ({ flight, delayMin }) => {
      const f = flights[flight];
      if (!f) return fail(`Flight ${flight} not found in sample data`);
      f.delayMin = delayMin; f.simulated = true;
      f.status = delayMin >= 15 ? "DELAYED" : "ON_TIME";
      return ok({ flight, status: f.status, delayMin, newTime: addMin(f.scheduled, delayMin) });
    });

  // 3
  server.registerTool("get_traveller_profile",
    { description: "Traveller's loyalty tier, membership pass, points balance and saved preferences (sample).",
      inputSchema: { travellerId: z.string() } },
    async ({ travellerId }) => {
      const t = travellers[travellerId];
      return t ? ok({ travellerId, ...t }) : fail("Traveller not found");
    });

  // 4
  server.registerTool("check_lounge_eligibility",
    { description: "Lounges in the traveller's terminal, whether they have space, the price after any tier discount, and points earned.",
      inputSchema: { travellerId: z.string(), airport: z.string(), terminal: z.string() } },
    async ({ travellerId, airport, terminal }) => {
      const t = travellers[travellerId];
      if (!t) return fail("Traveller not found");
      const list = lounges.filter(l => l.airport === airport && l.terminal === terminal).map(l => {
        const disc = l.tierDiscountPct[t.tier] ?? 0;
        return { loungeId: l.id, name: l.name, available: l.capacityLeft > 0, priceInr: Math.round(l.priceInr * (1 - disc / 100)), fullPriceInr: l.priceInr, tierDiscountPct: disc, pointsEarned: l.points };
      });
      return ok({ terminal, lounges: list });
    });

  // 5
  server.registerTool("book_lounge",
    { description: "Book a lounge. Only call AFTER the traveller has heard the price and said yes (userConfirmed=true).",
      inputSchema: { travellerId: z.string(), loungeId: z.string(), userConfirmed: z.boolean() } },
    async ({ travellerId, loungeId, userConfirmed }) => {
      if (!userConfirmed) return fail("Refused: the traveller has not confirmed the price");
      const t = travellers[travellerId], l = lounges.find(x => x.id === loungeId);
      if (!t || !l) return fail("Traveller or lounge not found");
      if (l.capacityLeft <= 0) return fail("Lounge is full; offer another option");
      const priceInr = Math.round(l.priceInr * (1 - (l.tierDiscountPct[t.tier] ?? 0) / 100));
      l.capacityLeft -= 1; t.points += l.points;
      const b = { ref: newRef(), type: "lounge", travellerId, item: l.name, priceInr, pointsEarned: l.points };
      bookings.push(b);
      return ok({ booked: true, ...b, newPointsBalance: t.points });
    });

  // 6
  server.registerTool("list_gate_outlets",
    { description: "Food outlets that can deliver to the traveller's gate in the time available, with menus. Optional veg-only filter.",
      inputSchema: { airport: z.string(), terminal: z.string(), gate: z.string(), minutesAvailable: z.number(), vegOnly: z.boolean().optional() } },
    async ({ airport, terminal, gate, minutesAvailable, vegOnly }) => {
      const list = outlets
        .filter(o => o.airport === airport && o.terminal === terminal && o.nearGates.includes(gate))
        .filter(o => o.prepMin + 10 <= minutesAvailable)
        .filter(o => !vegOnly || o.veg)
        .map(o => ({ outletId: o.id, name: o.name, readyInMin: o.prepMin, veg: o.veg, menu: o.menu }));
      return ok({ gate, outlets: list });
    });

  // 7
  server.registerTool("order_to_gate",
    { description: "Order food to the gate. Only call AFTER the traveller confirmed items and total (userConfirmed=true).",
      inputSchema: { travellerId: z.string(), outletId: z.string(), items: z.array(z.string()).min(1), gate: z.string(), userConfirmed: z.boolean() } },
    async ({ travellerId, outletId, items, gate, userConfirmed }) => {
      if (!userConfirmed) return fail("Refused: the traveller has not confirmed the order");
      const o = outlets.find(x => x.id === outletId), t = travellers[travellerId];
      if (!o || !t) return fail("Outlet or traveller not found");
      const lines = items.map(i => o.menu.find(m => m.item.toLowerCase() === i.toLowerCase()));
      if (lines.some(l => !l)) return fail("One or more items are not on this outlet's menu");
      const total = lines.reduce((s, l) => s + l.priceInr, 0), pts = Math.floor(total / 10);
      t.points += pts;
      const b = { ref: newRef(), type: "food", travellerId, item: `${lines.map(l => l.item).join(", ")} from ${o.name}`, gate, priceInr: total, readyInMin: o.prepMin, pointsEarned: pts };
      bookings.push(b);
      return ok({ ordered: true, ...b, newPointsBalance: t.points });
    });

  // 8
  server.registerTool("get_cab_booking",
    { description: "The traveller's cab booking linked to a flight, if any.",
      inputSchema: { travellerId: z.string(), flight: z.string() } },
    async ({ travellerId, flight }) => {
      const c = cabs.find(x => x.traveller === travellerId && x.flight === flight);
      return ok(c ? { found: true, cab: c } : { found: false });
    });

  // 9
  server.registerTool("reschedule_cab",
    { description: "Move a cab pickup to a new time. Only call AFTER the traveller agreed (userConfirmed=true).",
      inputSchema: { cabId: z.string(), newPickupTime: z.string().regex(/^\d{2}:\d{2}$/), userConfirmed: z.boolean() } },
    async ({ cabId, newPickupTime, userConfirmed }) => {
      if (!userConfirmed) return fail("Refused: the traveller has not agreed to move the cab");
      const c = cabs.find(x => x.id === cabId);
      if (!c) return fail("Cab booking not found");
      const old = c.pickupTime; c.pickupTime = newPickupTime;
      return ok({ rescheduled: true, cabId, oldPickupTime: old, newPickupTime });
    });

  // 10
  server.registerTool("get_bookings",
    { description: "All bookings made in this session for a traveller.",
      inputSchema: { travellerId: z.string() } },
    async ({ travellerId }) => ok({ bookings: bookings.filter(b => b.travellerId === travellerId) }));

  return server;
}
