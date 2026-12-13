// One request = one event from the app screen. Returns the updated screen data, the plan and the trace.
// Two modes:
//  - saved: a trip booked with us (flight 6E2134 from Delhi T1). Delays are simulated with the demo buttons.
//  - live:  any real flight from Delhi, looked up on AirLabs. The real delay, terminal and gate drive the plan.
import { openSession, TRAVELLER } from "./session.mjs";
import { buildPlan, RULES } from "./planner.mjs";
import { geminiFromEnv } from "./gemini.mjs";
import { addMin, normTerminal } from "./mcp-server.mjs";
import { dynamicOnly } from "./store.mjs";

async function execute(s, plan, approvedIds) {
  const ids = new Set(Array.isArray(approvedIds) ? approvedIds : []);
  const chosen = plan.items.filter(i => ids.has(i.id));
  if (!chosen.length) { s.think("Orchestrator", "Nothing selected, so nothing booked."); return; }
  s.think("Orchestrator", `Traveller approved ${chosen.map(i => i.id).join(", ")} → userConfirmed=true for those items only.`);
  const f = s.store.flights[s.flightId], gate = f.gate ?? "your gate";
  await Promise.all(chosen.map(async (it) => {
    s.handoff("Orchestrator", it.agent, `book approved item ${it.id}`);
    let r;
    if (it.type === "lounge") r = await s.call("Lounge agent", "book_lounge", { travellerId: TRAVELLER, loungeId: it.loungeId, userConfirmed: true });
    if (it.type === "food") r = await s.call("Food agent", "order_to_gate", { travellerId: TRAVELLER, outletId: it.outletId, items: it.foodItems, gate: String(gate), userConfirmed: true });
    if (it.type === "gate_reminder") r = await s.call("Gate agent", "set_gate_reminder", { travellerId: TRAVELLER, flight: s.flightId, remindAt: it.remindAt, note: f.gate ? `Leave the lounge for Gate ${f.gate}` : "Leave the lounge for your gate", userConfirmed: true });
    if (it.type === "assist") r = await s.call("Assist agent", "reschedule_assist", { assistId: it.assistId, newTime: it.newTime, userConfirmed: true });
    if (it.type === "cab") r = await s.call("Cab agent", "reschedule_cab", { cabId: it.cabId, newPickupTime: it.newPickup, userConfirmed: true });
    it.result = r?.error ? { ok: false, error: r.error } : { ok: true, ref: r?.ref ?? null };
  }));
  for (const it of plan.items) if (!ids.has(it.id)) it.result = { ok: false, skipped: true };
}

function view(s) {
  const d = s.store, f = d.flights[s.flightId], t = d.travellers[TRAVELLER];
  const arrDelay = f.arrDelayMin ?? f.delayMin;
  return {
    mode: d.mode,
    traveller: { name: t.name, tier: t.tier, memberPass: t.memberPass, points: t.points, veg: t.veg, travellingWith: t.travellingWith ?? null },
    flight: { number: s.flightId, source: f.source, airline: f.airline, from: f.from, to: f.to, terminal: f.terminal, side: f.side, gate: f.gate,
      status: f.status, liveStatus: f.liveStatus ?? null, delayMin: f.delayMin,
      scheduled: f.scheduled, newTime: f.scheduled ? addMin(f.scheduled, f.delayMin) : null,
      arrival: f.arrival, newArrival: f.arrival ? addMin(f.arrival, arrDelay) : null },
    cab: d.cabs.find(c => c.flight === s.flightId) ?? null,
    assist: (d.assists || []).find(a => a.flight === s.flightId) ?? null,
    reminders: d.reminders || [],
    bookings: d.bookings,
  };
}

// Live mode: look the flight up on AirLabs, then plan around its real delay.
async function goLive(s, event, brain) {
  const flight = String(event.flight ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(flight)) return { message: "Enter a flight number like 6E2134 or AI2993." };
  s.think("Orchestrator", `Live mode: looking up ${flight} on AirLabs.`);
  const live = await s.call("Orchestrator", "get_flight_status", { flight, live: true });
  if (live.error) return { message: live.error };
  if (live.from !== "DEL") return { message: `${flight} departs from ${live.from ?? "an unknown airport"}. Live mode covers Delhi (DEL) departures for now, because the lounge and food data is Delhi's.` };
  const terminal = live.terminal ?? normTerminal(event.terminal);
  if (!terminal) return { message: `AirLabs doesn't give a terminal for ${flight}. Pick T1, T2 or T3 and check again.`, needTerminal: true };
  if (!live.scheduled) return { message: `AirLabs didn't return a departure time for ${flight}.` };
  s.think("Orchestrator", `Live data: ${flight} ${live.from}→${live.to}, ${terminal}${live.terminal ? "" : " (chosen by you; AirLabs had none)"}${live.gate ? `, gate ${live.gate}` : ", gate not announced"}, ${live.delayMin} min late (status: ${live.liveStatus ?? "unknown"}).`);
  // Replace the trip with the live flight. Nothing was booked with us for it, so there is no cab or escort to move.
  const t = s.store.travellers[TRAVELLER];
  delete t.travellingWith;
  // (Change the lists in place: the MCP server holds references to them.)
  const d = s.store;
  for (const k of ["cabs", "assists", "reminders", "bookings"]) d[k].length = 0;
  for (const k of Object.keys(d.loungeUsed)) delete d.loungeUsed[k];
  for (const k of Object.keys(d.flights)) delete d.flights[k];
  d.flights[flight] = { ...live, terminal, status: live.delayMin >= RULES.delayedFrom ? "DELAYED" : "ON_TIME" };
  d.mode = "live"; d.activeFlight = flight;
  const r = await buildPlan(s, { llm: brain });
  return { plan: r.plan, message: r.message ?? null };
}

export async function handleEvent({ event, state, llm } = {}) {
  const s = await openSession(event?.type === "reset" ? null : state, event?.scenario);
  const brain = llm === undefined ? geminiFromEnv() : llm; // tests may pass a fake LLM, or null for rules mode
  let message = null, needTerminal = false;
  try {
    const type = event?.type;
    if (type === "delay") {
      if (s.store.mode === "live") message = "This is a live flight: its delay comes from AirLabs. Switch to saved scenarios to simulate delays.";
      else {
        const delayMin = Math.max(0, Math.min(600, Number(event.delayMin) || 0));
        s.think("Orchestrator", `Delay alert received for ${s.flightId} (+${delayMin} min). Building a plan without waiting for the traveller to ask.`);
        await s.call("Orchestrator", "simulate_delay", { flight: s.flightId, delayMin });
        const r = await buildPlan(s, { llm: brain });
        s.plan = r.plan; message = r.message ?? null;
      }
    } else if (type === "live") {
      const r = await goLive(s, event, brain);
      if (r.plan !== undefined) s.plan = r.plan;
      message = r.message ?? null; needTerminal = !!r.needTerminal;
    } else if (type === "approve") {
      if (s.plan?.status !== "pending") message = "There's no plan waiting for approval.";
      else { await execute(s, s.plan, event.itemIds); s.plan.status = "done"; }
    } else if (type === "decline") {
      if (s.plan?.status === "pending") { s.plan.status = "declined"; s.think("Orchestrator", "Traveller said not now. Nothing booked; will re-plan if the delay changes."); }
    } else if (type === "person") {
      s.trace.push({ kind: "handoff", from: "Orchestrator", to: "Support team (human)", why: "traveller asked for a person" });
      message = "Connecting you to a person from the support team.";
    } else if (type === "reset" || !type) {
      // fresh saved trip comes from openSession when no state is sent
    }
    return { view: view(s), plan: s.plan, message, needTerminal, trace: s.trace, mode: brain ? "ai" : "rules",
      state: { data: dynamicOnly(s.store), plan: s.plan } };
  } finally {
    await s.close();
  }
}
