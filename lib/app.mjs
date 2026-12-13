// One request = one event from the app screen. Returns the updated screen data, the plan and the trace.
// Two modes:
//  - saved: a trip booked with us (flight 6E2134 from Delhi T1). Delays are simulated with the demo buttons.
//  - live:  any real flight from Delhi, looked up on AirLabs. The real delay, terminal and gate drive the plan.
import { openSession, TRAVELLER } from "./session.mjs";
import { buildPlan, RULES } from "./planner.mjs";
import { geminiFromEnv } from "./gemini.mjs";
import { addMin, normTerminal, minutesDiff } from "./mcp-server.mjs";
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
      status: f.status, liveStatus: f.liveStatus ?? null, delayMin: f.delayMin, waitMin: f.waitMin ?? null, checkedAt: f.checkedAt ?? null,
      scheduled: f.scheduled, newTime: f.scheduled ? addMin(f.scheduled, f.delayMin) : null,
      arrival: f.arrival, newArrival: f.arrival ? addMin(f.arrival, arrDelay) : null },
    cab: d.cabs.find(c => c.flight === s.flightId) ?? null,
    assist: (d.assists || []).find(a => a.flight === s.flightId) ?? null,
    reminders: d.reminders || [],
    bookings: d.bookings,
    tickets: d.tickets ?? [],
  };
}

// Live mode: look the flight up on AirLabs, then plan around its real delay.
// The page calls this again every few minutes while it watches a flight ("watch": true), so a delay is caught
// as soon as the airline publishes a new expected time, not when people are already at the gate.
const istNow = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16).replace("T", " ");
const BOARDING_BEFORE_DEP = 30;
// AviationStack's free plan has 100 requests a month, so watch it less often than AirLabs.
const watchEvery = () => (process.env.AIRLABS_API_KEY ? 5 : 15);

async function goLive(s, event, brain) {
  const flight = String(event.flight ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(flight)) return { message: "Enter a flight number like 6E2134 or AI2993." };
  const d = s.store, now = typeof event.now === "string" ? event.now : istNow();
  const same = d.mode === "live" && d.activeFlight === flight;
  s.think("Orchestrator", event.watch && same ? `Watching ${flight}: re-checking live status (${now.slice(11)} IST).` : `Live mode: looking up ${flight}.`);
  const live = await s.call("Orchestrator", "get_flight_status", { flight, live: true });
  if (live.error) return { message: live.error, watching: same && !!event.watch };
  if (live.from !== "DEL") return { message: `${flight} departs from ${live.from ?? "an unknown airport"}. Live mode covers Delhi (DEL) departures for now, because the lounge and food data is Delhi's.` };
  const terminal = live.terminal ?? (same ? d.flights[flight].terminal : null) ?? normTerminal(event.terminal);
  if (!terminal) return { message: `The flight data doesn't give a terminal for ${flight}. Pick T1, T2 or T3 and check again.`, needTerminal: true };
  if (!live.scheduled) return { message: `The flight data didn't return a departure time for ${flight}.` };
  if (live.cancelled) return { message: `${flight} is shown as cancelled. Please check with the airline.`, stopWatching: true };
  if (live.departed) return { message: `${flight} has already left${live.depActual ? ` (took off ${live.depActual})` : ""}. Pick a flight that hasn't departed yet.`, stopWatching: true };

  // How long until boarding, from the expected departure time and the clock in Delhi.
  const depAt = live.depEstimatedFull ?? live.depTimeFull;
  const toDep = depAt ? minutesDiff(now, depAt) : null;
  const waitMin = toDep == null ? null : toDep - BOARDING_BEFORE_DEP;
  s.think("Orchestrator", `Live data: ${flight} ${live.from}→${live.to}, ${terminal}${live.terminal ? "" : " (terminal chosen by you)"}${live.gate ? `, gate ${live.gate}` : ", gate not announced"}, ${live.delayMin} min late, expected off ${depAt ? depAt.slice(11) : "?"}${waitMin != null ? `, boarding in about ${waitMin} min` : ""} (via ${live.via ?? "AirLabs"}).`);

  const record = { ...live, terminal, waitMin, checkedAt: now.slice(11), status: live.delayMin >= RULES.delayedFrom ? "DELAYED" : "ON_TIME" };
  const oldDelay = same ? d.flights[flight].delayMin : null;
  if (same) Object.assign(d.flights[flight], record); // keep this flight's bookings
  else {
    // A new live flight: nothing was booked with us for it, so there is no cab or escort to move.
    delete d.travellers[TRAVELLER].travellingWith;
    for (const k of ["cabs", "assists", "reminders", "bookings", "tickets"]) (d[k] ??= []).length = 0; // in place: the MCP server holds these lists
    for (const k of Object.keys(d.loungeUsed)) delete d.loungeUsed[k];
    for (const k of Object.keys(d.flights)) delete d.flights[k];
    d.flights[flight] = record; d.mode = "live"; d.activeFlight = flight;
  }

  if (waitMin != null && waitMin <= 0) {
    s.think("Orchestrator", "Boarding has started or is about to: too late for a lounge or food.");
    return { plan: null, message: `Boarding for ${flight} has started or starts within minutes. Too late for a lounge or food: head to the gate.`, stopWatching: true };
  }
  // While watching, re-plan only when the airline announces a new delay (a change of 15 min or more).
  if (same && event.watch && s.plan && Math.abs(live.delayMin - oldDelay) < RULES.delayedFrom) {
    s.think("Orchestrator", `No new delay announced (still ${live.delayMin} min). Plan unchanged.`);
    return { plan: s.plan, message: null, watching: true, watchEveryMin: watchEvery() };
  }
  if (same && oldDelay !== live.delayMin) s.think("Orchestrator", `Delay changed: ${oldDelay} → ${live.delayMin} min. Re-planning.`);
  const r = await buildPlan(s, { llm: brain });
  const announced = same && live.delayMin >= RULES.delayedFrom && live.delayMin - oldDelay >= RULES.delayedFrom;
  const msg = announced ? `New delay announced for ${flight}: now ${live.delayMin} min late.`
    : r.plan ? null : `${flight} is on time or only slightly late (${live.delayMin} min). I'll keep checking and plan as soon as a delay is announced.`;
  return { plan: r.plan, message: msg ?? r.message ?? null, watching: true, watchEveryMin: watchEvery() };
}

export async function handleEvent({ event, state, llm } = {}) {
  const s = await openSession(event?.type === "reset" ? null : state, event?.scenario);
  const brain = llm === undefined ? geminiFromEnv() : llm; // tests may pass a fake LLM, or null for rules mode
  let message = null, needTerminal = false, watching = false, watchEveryMin = null, offerPerson = false;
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
      watching = r.stopWatching ? false : !!r.watching; watchEveryMin = r.watchEveryMin ?? null;
    } else if (type === "approve") {
      if (s.plan?.status !== "pending") message = "There's no plan waiting for approval.";
      else { await execute(s, s.plan, event.itemIds); s.plan.status = "done"; }
    } else if (type === "decline") {
      if (s.plan?.status === "pending") {
        s.plan.status = "declined";
        s.think("Orchestrator", "Traveller said not now. Nothing booked. Offering a person instead, in case they'd rather talk it through.");
        message = "No problem. Would you rather talk to a person? They'll already have your flight and this plan.";
        offerPerson = true;
      }
    } else if (type === "person") {
      const reason = s.plan?.status === "declined" ? "Traveller declined the delay plan and asked for a person" : "Traveller asked for a person";
      const plan = (s.plan?.items ?? []).map(i => ({ title: i.title, detail: i.detail, status: i.result?.ok ? "booked" : i.result?.skipped ? "not selected" : s.plan.status === "declined" ? "declined" : "offered" }));
      s.handoff("Orchestrator", "Support team (human)", "traveller asked for a person; passing the full context");
      const r = await s.call("Orchestrator", "create_support_ticket", { travellerId: TRAVELLER, flight: s.flightId, reason, plan });
      message = r.error ? "Connecting you to a person from the support team." : `Connecting you to a person. Ticket ${r.ticket.ref} already has your flight, the delay and the plan, so you won't need to explain again.`;
      const tk = s.store.tickets?.at(-1);
      if (tk && !r.error) {
        const counts = plan.reduce((m, p) => ((m[p.status] = (m[p.status] ?? 0) + 1), m), {});
        tk.summary = `${tk.flight} ${tk.route ?? ""} is ${tk.delayMin ?? 0} min late${tk.newDeparture ? ` (now departs ${tk.newDeparture})` : ""}. `
          + (plan.length ? `The agent suggested ${plan.length} item(s): ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}.` : "No plan had been made yet.");
        tk.told = message;
        tk.createdAt = new Date(Date.now() + 330 * 60000).toISOString().slice(11, 16);
      }
    } else if (type === "reset" || !type) {
      // fresh saved trip comes from openSession when no state is sent
    }
    return { view: view(s), plan: s.plan, message, needTerminal, watching, watchEveryMin, offerPerson, trace: s.trace, mode: brain ? "ai" : "rules",
      state: { data: dynamicOnly(s.store), plan: s.plan } };
  } finally {
    await s.close();
  }
}
