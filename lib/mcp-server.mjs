// MCP server: 14 tools, each our own function.
// Data: Delhi lounges and outlets (real names, places, menus, prices) + demo/estimated values,
// and the session's trip. get_flight_status can also look up a REAL flight on AirLabs (live: true).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { WALK_MIN, INDIA_IATA } from "./store.mjs";

const ok = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj) }] });
const fail = (msg) => ok({ error: msg });
export const addMin = (hhmm, m) => {
  const [h, mm] = hhmm.split(":").map(Number);
  const t = (((h * 60 + mm + m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
const hhmm = (s) => (typeof s === "string" && /\d{2}:\d{2}/.test(s) ? s.match(/\d{2}:\d{2}/)[0] : null);
const minutesDiff = (a, b) => { // "YYYY-MM-DD HH:MM" strings, b - a
  const p = (s) => Date.parse(s.replace(" ", "T") + ":00Z");
  const d = (p(b) - p(a)) / 60000;
  return Number.isFinite(d) ? Math.round(d) : null;
};
export const normTerminal = (t) => { const m = String(t ?? "").match(/[123]/); return m ? `T${m[0]}` : null; };

const AIRLINES = { "6E": "IndiGo", AI: "Air India", IX: "Air India Express", QP: "Akasa Air", SG: "SpiceJet", UK: "Vistara", "9I": "Alliance Air", EK: "Emirates", QR: "Qatar Airways", EY: "Etihad", SQ: "Singapore Airlines", BA: "British Airways", LH: "Lufthansa" };

// Turn an AirLabs /flight response into our flight shape. Exported for tests.
export { minutesDiff };
export function fromAirLabs(r, flight) {
  const depDelay = Number.isFinite(Number(r.dep_delayed)) && r.dep_delayed !== null ? Number(r.dep_delayed)
    : r.dep_estimated && r.dep_time ? Math.max(0, minutesDiff(r.dep_time, r.dep_estimated) ?? 0) : 0;
  const arrDelay = Number.isFinite(Number(r.arr_delayed)) && r.arr_delayed !== null ? Number(r.arr_delayed)
    : r.arr_estimated && r.arr_time ? Math.max(0, minutesDiff(r.arr_time, r.arr_estimated) ?? 0) : depDelay;
  return {
    source: "live", flight, airline: AIRLINES[r.airline_iata] ?? r.airline_iata ?? "Live flight",
    from: r.dep_iata ?? null, to: r.arr_iata ?? null, airport: r.dep_iata ?? null,
    terminal: normTerminal(r.dep_terminal), gate: r.dep_gate ? String(r.dep_gate) : null,
    side: r.arr_iata && !INDIA_IATA.has(r.arr_iata) ? "intl" : "dom",
    scheduled: hhmm(r.dep_time), arrival: hhmm(r.arr_time), arrivalAirport: r.arr_iata ?? null,
    delayMin: depDelay, arrDelayMin: arrDelay, status: r.status ?? "unknown", liveStatus: r.status ?? null,
    depTimeFull: r.dep_time ?? null, depEstimatedFull: r.dep_estimated ?? null, depActual: hhmm(r.dep_actual),
    departed: !!r.dep_actual || ["active", "en-route", "landed"].includes(r.status),
  };
}

export function createMcpServer(store) {
  const { travellers, flights, lounges, outlets, cabs, bookings } = store;
  const assists = store.assists ?? [], reminders = store.reminders ?? [], used = store.loungeUsed ?? (store.loungeUsed = {});
  const newRef = () => "BKG-" + (1000 + bookings.length);
  const server = new McpServer({ name: "airport-agent-mcp", version: "2.2.0" });
  const loungePrice = (l, t) => Math.round(l.priceInr * (1 - (l.tierDiscountPct[t.tier] ?? 0) / 100));
  const spaces = (l) => l.capacity - (used[l.id] ?? 0);
  const sideOk = (spotSide, side) => spotSide === "both" || !side || spotSide === side;

  // 1
  server.registerTool("get_flight_status",
    { description: "Status of a flight: delay in minutes, new departure and arrival times, terminal, gate. live=true looks the flight up on AirLabs (needs AIRLABS_API_KEY); otherwise returns the flight saved in this trip.",
      inputSchema: { flight: z.string(), live: z.boolean().optional() } },
    async ({ flight, live }) => {
      if (live) {
        const key = (process.env.AIRLABS_API_KEY ?? "").trim();
        if (!key) return fail("The server has no AIRLABS_API_KEY. On your computer: put AIRLABS_API_KEY=your_key in a .env file in the project folder and restart npm run dev. On Vercel: add it under Settings → Environment Variables, then redeploy (a new variable only applies after a redeploy).");
        const get = async (path) => {
          const r = await fetch(`https://airlabs.co/api/v9/${path}&api_key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(8000) });
          const text = await r.text();
          let j; try { j = JSON.parse(text); } catch { throw new Error(`AirLabs answered HTTP ${r.status}, not JSON`); }
          if (j?.error) throw new Error(`AirLabs: ${j.error.message ?? j.error.code ?? JSON.stringify(j.error)}`);
          return j?.response;
        };
        try {
          // 1) Live flight info (works best once the aircraft is assigned or flying).
          const live = await get(`flight?flight_iata=${encodeURIComponent(flight)}`);
          if (live?.dep_time) return ok({ ...fromAirLabs(live, flight), via: "airlabs/flight" });
          // 2) Today's departures schedule from Delhi, which also carries estimated times and delays.
          const sched = await get(`schedules?dep_iata=DEL&flight_iata=${encodeURIComponent(flight)}`);
          const rows = (Array.isArray(sched) ? sched : []).filter(x => x?.dep_time);
          if (rows.length) {
            const now = Date.now();
            const pick = rows.sort((a, b) => Math.abs(Date.parse((a.dep_estimated ?? a.dep_time).replace(" ", "T")) - now) - Math.abs(Date.parse((b.dep_estimated ?? b.dep_time).replace(" ", "T")) - now))[0];
            return ok({ ...fromAirLabs(pick, flight), via: "airlabs/schedules" });
          }
          return fail(`AirLabs has no data for ${flight} right now (checked live flights and today's Delhi departures). Check the flight number, or try a flight departing in the next few hours.`);
        } catch (e) { return fail(e.name === "TimeoutError" ? "AirLabs took too long to answer. Try again." : e.message.startsWith("AirLabs") ? e.message : `Couldn't reach AirLabs (${e.message}).`); }
      }
      const f = flights[flight];
      if (!f) return fail(`Flight ${flight} is not in this trip`);
      const arrDelay = f.arrDelayMin ?? f.delayMin;
      return ok({ flight, ...f, newTime: f.scheduled ? addMin(f.scheduled, f.delayMin) : null, newArrival: f.arrival ? addMin(f.arrival, arrDelay) : null });
    });

  // 2
  server.registerTool("simulate_delay",
    { description: "DEMO ONLY: set a delay on the saved (booked-with-us) flight so the delay flow can be shown on demand.",
      inputSchema: { flight: z.string(), delayMin: z.number().int().min(0).max(600) } },
    async ({ flight, delayMin }) => {
      const f = flights[flight];
      if (!f) return fail(`Flight ${flight} not found`);
      if (f.source === "live") return fail("This is a live flight; its delay comes from AirLabs.");
      f.delayMin = delayMin; f.arrDelayMin = null;
      f.status = delayMin >= 15 ? "DELAYED" : "ON_TIME";
      return ok({ flight, status: f.status, delayMin, newTime: addMin(f.scheduled, delayMin), newArrival: f.arrival ? addMin(f.arrival, delayMin) : null });
    });

  // 3
  server.registerTool("get_traveller_profile",
    { description: "Traveller's loyalty tier, membership pass, points balance and saved preferences (demo profile).",
      inputSchema: { travellerId: z.string() } },
    async ({ travellerId }) => {
      const t = travellers[travellerId];
      return t ? ok({ travellerId, ...t }) : fail("Traveller not found");
    });

  // 4
  server.registerTool("check_lounge_eligibility",
    { description: "Lounges in the traveller's terminal (and domestic/international side for T3): walk-in price after any tier discount, points, whether there is space, and lounges that don't sell entry.",
      inputSchema: { travellerId: z.string(), airport: z.string(), terminal: z.string(), side: z.enum(["dom", "intl"]).optional() } },
    async ({ travellerId, airport, terminal, side }) => {
      const t = travellers[travellerId];
      if (!t) return fail("Traveller not found");
      const here = lounges.filter(l => l.airport === airport && l.terminal === terminal && sideOk(l.side, side));
      const list = here.filter(l => l.sold).map(l => ({
        loungeId: l.id, name: l.name, location: l.location, available: spaces(l) > 0, priceInr: loungePrice(l, t), fullPriceInr: l.priceInr,
        tierDiscountPct: l.tierDiscountPct[t.tier] ?? 0, pointsEarned: l.points }));
      const notSold = here.filter(l => !l.sold).map(l => ({ name: l.name, access: l.access }));
      return ok({ terminal, lounges: list, notSold, note: "Names, places and walk-in prices are real; spaces, tier discount and points are demo." });
    });

  // 5
  server.registerTool("book_lounge",
    { description: "Book a lounge. Only call AFTER the traveller has seen the price and said yes (userConfirmed=true).",
      inputSchema: { travellerId: z.string(), loungeId: z.string(), userConfirmed: z.boolean() } },
    async ({ travellerId, loungeId, userConfirmed }) => {
      if (!userConfirmed) return fail("Refused: the traveller has not confirmed the price");
      const t = travellers[travellerId], l = lounges.find(x => x.id === loungeId);
      if (!t || !l) return fail("Traveller or lounge not found");
      if (!l.sold) return fail("This lounge does not sell entry");
      if (spaces(l) <= 0) return fail("Lounge is full; offer another option");
      const priceInr = loungePrice(l, t);
      used[l.id] = (used[l.id] ?? 0) + 1; t.points += l.points;
      const b = { ref: newRef(), type: "lounge", travellerId, item: l.name, priceInr, pointsEarned: l.points };
      bookings.push(b);
      return ok({ booked: true, ...b, newPointsBalance: t.points });
    });

  // 6
  server.registerTool("list_gate_outlets",
    { description: "Outlets in the traveller's terminal (departures side) that can have food ready in the time available, with real menus and prices. Optional veg-only filter.",
      inputSchema: { airport: z.string(), terminal: z.string(), gate: z.string().optional(), minutesAvailable: z.number(), vegOnly: z.boolean().optional(), side: z.enum(["dom", "intl"]).optional() } },
    async ({ airport, terminal, gate, minutesAvailable, vegOnly, side }) => {
      const list = outlets
        .filter(o => o.airport === airport)
        .map(o => ({ o, spot: o.spots.find(sp => sp.terminal === terminal && sideOk(sp.side, side)) }))
        .filter(({ o, spot }) => spot && o.prepMin + 10 <= minutesAvailable)
        .map(({ o, spot }) => ({ outletId: o.id, name: o.name, where: spot.where, readyInMin: o.prepMin,
          menu: vegOnly ? o.menu.filter(m => m.veg) : o.menu }))
        .filter(o => o.menu.some(m => !m.drink))
        .sort((a, b) => a.readyInMin - b.readyInMin || b.menu.length - a.menu.length);
      return ok({ terminal, gate: gate ?? null, outlets: list, note: "Outlets, places, menus and prices are from Delhi Airport's site; prep times are estimates." });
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

  // 11
  server.registerTool("get_time_to_gate",
    { description: "Time to Gate: estimated walking minutes to the gate from the lounge, food court or security, plus when boarding starts and the gate closes for the flight's current departure time.",
      inputSchema: { flight: z.string() } },
    async ({ flight }) => {
      const f = flights[flight]; if (!f) return fail(`Flight ${flight} not found`);
      if (!f.terminal || !f.scheduled) return fail("Terminal or departure time unknown");
      const walk = WALK_MIN[f.terminal === "T3" ? `T3-${f.side === "intl" ? "intl" : "dom"}` : f.terminal];
      const dep = addMin(f.scheduled, f.delayMin);
      return ok({ flight, gate: f.gate, departs: dep, boardingStarts: addMin(dep, -30), gateCloses: addMin(dep, -20), walkMinFrom: walk, estimated: true });
    });

  // 12
  server.registerTool("set_gate_reminder",
    { description: "Set a 'time to leave for the gate' reminder. Only call AFTER the traveller agreed (userConfirmed=true).",
      inputSchema: { travellerId: z.string(), flight: z.string(), remindAt: z.string().regex(/^\d{2}:\d{2}$/), note: z.string(), userConfirmed: z.boolean() } },
    async ({ travellerId, flight, remindAt, note, userConfirmed }) => {
      if (!userConfirmed) return fail("Traveller has not confirmed. Ask first.");
      const ref = "RMD-" + (100 + reminders.length);
      reminders.push({ ref, travellerId, flight, remindAt, note });
      return ok({ set: true, ref, remindAt });
    });

  // 13
  server.registerTool("get_assist_booking",
    { description: "The traveller's Meet & Assist booking (escort, wheelchair, porter) linked to a flight, if any.",
      inputSchema: { travellerId: z.string(), flight: z.string() } },
    async ({ travellerId, flight }) => {
      const a = assists.find(x => x.traveller === travellerId && x.flight === flight && x.status === "CONFIRMED");
      return ok(a ? { found: true, assist: a } : { found: false });
    });

  // 14
  server.registerTool("reschedule_assist",
    { description: "Move a Meet & Assist escort to a new time. Only call AFTER the traveller agreed (userConfirmed=true).",
      inputSchema: { assistId: z.string(), newTime: z.string().regex(/^\d{2}:\d{2}$/), userConfirmed: z.boolean() } },
    async ({ assistId, newTime, userConfirmed }) => {
      if (!userConfirmed) return fail("Traveller has not confirmed. Ask first.");
      const a = assists.find(x => x.id === assistId); if (!a) return fail(`Assist booking ${assistId} not found`);
      const old = a.escortTime; a.escortTime = newTime;
      return ok({ rescheduled: true, assistId, oldTime: old, newTime });
    });

  return server;
}
