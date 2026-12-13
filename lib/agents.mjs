// Orchestrator + three specialist agents. Every agent reaches data ONLY through MCP tool calls,
// and each specialist may call only its own tools. Rules decide every action; nothing is booked
// unless the traveller said yes to a specific pending offer.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createMcpServer, addMin } from "./mcp-server.mjs";
import { createStore } from "./store.mjs";
import { understand, polish } from "./llm.mjs";

const TRAVELLER = "U1";
const DEFAULT_FLIGHT = "6E2134";

const AGENTS = {
  Orchestrator: ["get_flight_status", "get_traveller_profile", "get_bookings", "simulate_delay"],
  "Lounge agent": ["check_lounge_eligibility", "book_lounge"],
  "Food agent": ["list_gate_outlets", "order_to_gate"],
  "Cab agent": ["get_cab_booking", "reschedule_cab"],
};

// Starting rules (to test, not final)
const RULES = { loungeMinDelay: 90, foodMinDelay: 25, delayedFrom: 15 };

async function openSession(saved) {
  const store = createStore(saved?.data);
  const convo = saved?.convo ?? { pending: null };
  const server = createMcpServer(store);
  const client = new Client({ name: "airport-orchestrator", version: "1.0.0" });
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  await server.connect(serverT);
  await client.connect(clientT);
  const trace = [];

  const call = async (agent, tool, args) => {
    if (!AGENTS[agent]?.includes(tool)) throw new Error(`${agent} is not allowed to call ${tool}`);
    const t0 = Date.now();
    const r = await client.callTool({ name: tool, arguments: args });
    const result = JSON.parse(r.content[0].text);
    trace.push({ kind: "tool", agent, tool, args, result, ms: Date.now() - t0 });
    return result;
  };
  const handoff = (from, to, why) => trace.push({ kind: "handoff", from, to, why });
  const note = (agent, text) => trace.push({ kind: "note", agent, text });
  const close = async () => { await client.close(); await server.close(); };
  return { store, convo, call, handoff, note, trace, close };
}

const inr = (n) => `₹${n.toLocaleString("en-IN")}`;

// ---------------- specialist agents ----------------
async function loungeAgent(s, flight, profile) {
  s.handoff("Orchestrator", "Lounge agent", `delay ${flight.delayMin} min ≥ ${RULES.loungeMinDelay}`);
  const r = await s.call("Lounge agent", "check_lounge_eligibility", { travellerId: TRAVELLER, airport: flight.airport, terminal: flight.terminal });
  const l = r.lounges?.find(x => x.available);
  if (!l) { s.note("Lounge agent", "No lounge with space; passing back"); return null; }
  s.convo.pending = { type: "lounge", loungeId: l.loungeId, name: l.name, priceInr: l.priceInr, points: l.pointsEarned, flight: flight.flight };
  const disc = l.tierDiscountPct ? ` (${profile.tier} price, ${l.tierDiscountPct}% off)` : "";
  return {
    text: `Your flight ${flight.flight} is delayed by ${flight.delayMin} minutes, new departure ${flight.newTime}. You have time to relax: ${l.name} is ${inr(l.priceInr)}${disc} and earns ${l.pointsEarned} points. Shall I book it?`,
    quick: ["Yes, book it", "Other options", "No thanks"],
  };
}

async function foodAgent(s, flight, profile, why) {
  s.handoff("Orchestrator", "Food agent", why);
  const r = await s.call("Food agent", "list_gate_outlets", { airport: flight.airport, terminal: flight.terminal, gate: flight.gate, minutesAvailable: flight.delayMin, vegOnly: !!profile.veg });
  const o = r.outlets?.[0];
  if (!o) { s.note("Food agent", "No outlet can deliver in time"); return null; }
  s.convo.pending = { type: "food_choose", outletId: o.outletId, outletName: o.name, menu: o.menu, gate: flight.gate, flight: flight.flight };
  const menu = o.menu.map(m => `${m.item} ${inr(m.priceInr)}`).join(", ");
  return {
    text: `${o.name} can deliver to Gate ${flight.gate} in about ${o.readyInMin} minutes${profile.veg ? " (veg, as you prefer)" : ""}: ${menu}. What would you like?`,
    quick: [...o.menu.map(m => m.item), "No thanks"],
  };
}

async function cabAgent(s, flight) {
  s.handoff("Orchestrator", "Cab agent", `arrival delayed ${flight.delayMin} min`);
  const r = await s.call("Cab agent", "get_cab_booking", { travellerId: TRAVELLER, flight: flight.flight });
  if (!r.found) { s.note("Cab agent", "No cab linked to this flight"); return { text: `Your flight ${flight.flight} now lands at ${flight.newTime}. You don't have a cab booked with us for it.`, quick: [] }; }
  const newTime = addMin(r.cab.pickupTime, flight.delayMin);
  s.convo.pending = { type: "cab", cabId: r.cab.id, oldTime: r.cab.pickupTime, newTime, flight: flight.flight };
  return {
    text: `Your flight ${flight.flight} now lands at ${flight.newTime}, ${flight.delayMin} minutes late. Your cab is booked for ${r.cab.pickupTime}. Shall I move the pickup to ${newTime}?`,
    quick: ["Yes, move it", "No, keep it"],
  };
}

// ---------------- orchestrator ----------------
async function delayFlow(s, flightNo) {
  const flight = await s.call("Orchestrator", "get_flight_status", { flight: flightNo });
  if (flight.error) return { text: `I couldn't find flight ${flightNo} in your trips.`, quick: [] };
  const profile = await s.call("Orchestrator", "get_traveller_profile", { travellerId: TRAVELLER });
  if (flight.delayMin < RULES.delayedFrom) { s.convo.pending = null; return { text: `Good news: ${flight.flight} is on time, departing ${flight.scheduled}.`, quick: [] }; }
  if (flight.direction === "arrival") return cabAgent(s, flight);
  if (flight.delayMin >= RULES.loungeMinDelay) {
    const offer = await loungeAgent(s, flight, profile);
    if (offer) return offer;
    return (await foodAgent(s, flight, profile, "no lounge available")) ?? { text: `Your flight is delayed to ${flight.newTime}. I couldn't find a lounge or food option in time, sorry.`, quick: [] };
  }
  if (flight.delayMin >= RULES.foodMinDelay) {
    return (await foodAgent(s, flight, profile, `delay ${flight.delayMin} min: too short for a lounge`)) ?? { text: `Your flight is delayed to ${flight.newTime}.`, quick: [] };
  }
  s.convo.pending = null;
  return { text: `${flight.flight} is delayed by ${flight.delayMin} minutes, new departure ${flight.newTime}. That's short, so I won't suggest anything. I'll tell you if it changes.`, quick: [] };
}

async function confirmPending(s) {
  const p = s.convo.pending;
  s.note("Orchestrator", `Traveller said yes to the pending ${p.type} offer → userConfirmed=true`);
  if (p.type === "lounge") {
    s.handoff("Orchestrator", "Lounge agent", "book the confirmed lounge");
    const r = await s.call("Lounge agent", "book_lounge", { travellerId: TRAVELLER, loungeId: p.loungeId, userConfirmed: true });
    s.convo.pending = null;
    if (r.error) return { text: `Sorry, that didn't go through: ${r.error}.`, quick: ["Other options"] };
    return { text: `Done. ${r.item} is booked, ref ${r.ref}, ${inr(r.priceInr)}. You earned ${r.pointsEarned} points; your balance is ${r.newPointsBalance.toLocaleString("en-IN")}.`, quick: ["My bookings"] };
  }
  if (p.type === "food_confirm") {
    s.handoff("Orchestrator", "Food agent", "place the confirmed order");
    const r = await s.call("Food agent", "order_to_gate", { travellerId: TRAVELLER, outletId: p.outletId, items: p.items, gate: p.gate, userConfirmed: true });
    s.convo.pending = null;
    if (r.error) return { text: `Sorry, that didn't go through: ${r.error}.`, quick: [] };
    return { text: `Ordered. ${r.item}, ${inr(r.priceInr)}, delivered to Gate ${r.gate} in about ${r.readyInMin} minutes, ref ${r.ref}. You earned ${r.pointsEarned} points.`, quick: ["My bookings"] };
  }
  if (p.type === "cab") {
    s.handoff("Orchestrator", "Cab agent", "move the confirmed pickup");
    const r = await s.call("Cab agent", "reschedule_cab", { cabId: p.cabId, newPickupTime: p.newTime, userConfirmed: true });
    s.convo.pending = null;
    if (r.error) return { text: `Sorry, that didn't go through: ${r.error}.`, quick: [] };
    return { text: `Done. Your cab pickup moved from ${r.oldPickupTime} to ${r.newPickupTime}.`, quick: [] };
  }
  return { text: "There's nothing waiting for your confirmation right now.", quick: [] };
}

function pickItems(text, menu) {
  const t = text.toLowerCase();
  return menu.filter(m => t.includes(m.item.toLowerCase()));
}

export async function handleTurn({ message = "", event = null, state = null } = {}) {
  const s = await openSession(state);
  let out, understoodVia = "rules";
  try {
    if (event?.type === "simulate") {
      await s.call("Orchestrator", "simulate_delay", { flight: event.flight, delayMin: event.delayMin });
      out = await delayFlow(s, event.flight);
    } else if (event?.type === "reset") {
      out = { text: "Fresh start. Tap a delay button or tell me your flight.", quick: [] };
    } else {
      const text = String(message).slice(0, 500);
      const p = s.convo.pending;
      const u = await understand(text, p?.type);
      understoodVia = u.via;
      s.note("Orchestrator", `Understood intent: ${u.intent} (${u.via})`);
      const flightInText = text.toUpperCase().match(/\b([A-Z0-9]{2}\s?\d{3,4})\b/)?.[1]?.replace(/\s/g, "");

      if (u.intent === "human") {
        s.convo.pending = null;
        out = { text: "I'm sorry this has been frustrating. I'm connecting you to a person from our support team now (sample: no real handoff in this demo).", quick: [], handoff: true };
      } else if (u.intent === "yes" && p && p.type !== "food_choose") {
        out = await confirmPending(s);
      } else if (u.intent === "no" && p) {
        s.convo.pending = null;
        out = { text: "No problem, I won't book anything. I'll let you know if your flight changes again.", quick: [] };
      } else if ((u.intent === "order_items" || u.intent === "yes" || u.intent === "food") && p?.type === "food_choose") {
        const items = pickItems(text, p.menu);
        if (!items.length) out = { text: `Which items would you like from ${p.outletName}? ${p.menu.map(m => m.item).join(", ")}.`, quick: p.menu.map(m => m.item) };
        else {
          const total = items.reduce((a, m) => a + m.priceInr, 0);
          s.convo.pending = { ...p, type: "food_confirm", items: items.map(m => m.item), total };
          out = { text: `${items.map(m => m.item).join(" and ")} from ${p.outletName} to Gate ${p.gate}, total ${inr(total)}. Shall I place the order?`, quick: ["Yes, order", "No thanks"] };
        }
      } else if (u.intent === "other_options" || u.intent === "food") {
        const f = await s.call("Orchestrator", "get_flight_status", { flight: p?.flight || DEFAULT_FLIGHT });
        const prof = await s.call("Orchestrator", "get_traveller_profile", { travellerId: TRAVELLER });
        out = (await foodAgent(s, f, prof, "traveller asked for food")) ?? { text: "I couldn't find a food option that reaches your gate in time.", quick: [] };
      } else if (u.intent === "lounge") {
        const f = await s.call("Orchestrator", "get_flight_status", { flight: p?.flight || DEFAULT_FLIGHT });
        const prof = await s.call("Orchestrator", "get_traveller_profile", { travellerId: TRAVELLER });
        out = (await loungeAgent(s, f, prof)) ?? { text: "Sorry, no lounge in your terminal has space right now.", quick: ["Other options"] };
      } else if (u.intent === "cab") {
        out = await delayFlow(s, "AI0542");
      } else if (u.intent === "bookings") {
        const r = await s.call("Orchestrator", "get_bookings", { travellerId: TRAVELLER });
        out = { text: r.bookings.length ? `Your bookings: ${r.bookings.map(b => `${b.item} (${b.ref}, ${inr(b.priceInr)})`).join("; ")}.` : "You haven't booked anything yet.", quick: [] };
      } else if (u.intent === "delay_help" || flightInText) {
        out = await delayFlow(s, flightInText || p?.flight || DEFAULT_FLIGHT);
      } else if (u.intent === "yes") {
        out = { text: "There's nothing waiting for your confirmation right now.", quick: [] };
      } else {
        out = { text: "I can help when your flight is delayed: a lounge, food to your gate, or moving your cab. Try a delay button, or tell me your flight.", quick: ["My flight 6E2134 is delayed"] };
      }
    }
    const polished = await polish(out.text);
    return { reply: polished.text, wordedBy: polished.via, understoodBy: understoodVia, quick: out.quick ?? [], handoff: !!out.handoff, trace: s.trace, state: { data: s.store, convo: s.convo } };
  } finally {
    await s.close();
  }
}
