// Specialist agents. Each does one job, calls only its own MCP tools, and returns OPTIONS (never books on its own).
import { addMin } from "./mcp-server.mjs";
import { TRAVELLER } from "./session.mjs";

export async function loungeAgent(s, flight) {
  const r = await s.call("Lounge agent", "check_lounge_eligibility", { travellerId: TRAVELLER, airport: flight.airport, terminal: flight.terminal, ...(flight.terminal === "T3" ? { side: flight.side } : {}) });
  const options = (r.lounges || []).filter(l => l.available);
  const full = (r.lounges || []).filter(l => !l.available).map(l => l.name);
  const notSold = (r.notSold || []).map(l => l.name);
  s.think("Lounge agent", (options.length
    ? `${options.length} lounge(s) with space in ${flight.terminal}${full.length ? `; skipped ${full.join(", ")} (full)` : ""}.`
    : "No lounge with space right now.") + (notSold.length ? ` Not offered (members/airline only): ${notSold.join(", ")}.` : ""));
  return { options };
}

export async function foodAgent(s, flight, profile) {
  const r = await s.call("Food agent", "list_gate_outlets", { airport: flight.airport, terminal: flight.terminal, ...(flight.gate ? { gate: flight.gate } : {}), minutesAvailable: flight.waitMin ?? flight.delayMin, vegOnly: !!profile.veg, ...(flight.terminal === "T3" ? { side: flight.side } : {}) });
  const options = r.outlets || [];
  s.think("Food agent", options.length
    ? `${options.length} outlet(s) in ${flight.terminal} departures can have food ready within ${flight.waitMin ?? flight.delayMin} min${profile.veg ? ", veg only (saved preference)" : ""}: ${options.slice(0, 4).map(o => o.name).join(", ")}${options.length > 4 ? "…" : ""}.`
    : `No outlet in ${flight.terminal} can have food ready in time.`);
  return { options };
}

export async function cabAgent(s, flight) {
  const r = await s.call("Cab agent", "get_cab_booking", { travellerId: TRAVELLER, flight: flight.flight });
  if (!r.found) { s.think("Cab agent", "No cab linked to this flight."); return { cab: null }; }
  // Keep the same gap between landing and pickup that the traveller originally chose.
  const gap = minutesBetween(flight.arrival, r.cab.pickupTime);
  const newPickup = addMin(r.cab.pickupTime, flight.delayMin);
  s.think("Cab agent", `Cab at ${r.cab.pickupAirport} ${r.cab.pickupTime} was ${gap} min after landing; new landing ${flight.newArrival}, so pickup should move to ${newPickup}.`);
  return { cab: r.cab, newPickup };
}

// Gate agent (Time to Gate): works out when to leave for the gate from where the traveller will be.
export async function gateAgent(s, flight) {
  const r = await s.call("Gate agent", "get_time_to_gate", { flight: flight.flight });
  if (r.error) { s.think("Gate agent", `No Time to Gate data: ${r.error}`); return { gate: null }; }
  const leaveBy = Object.fromEntries(Object.entries(r.walkMinFrom).map(([place, walk]) => [place, addMin(r.boardingStarts, -(walk + 5))]));
  s.think("Gate agent", `Boarding starts ${r.boardingStarts}, gate closes ${r.gateCloses}. From the lounge it's about ${r.walkMinFrom.lounge} min on foot (estimate), so leave by ${leaveBy.lounge} (5 min spare).`);
  return { gate: r, leaveBy };
}

// Assist agent (Meet & Assist): an escort booked for the old time would turn up ~2 hours early.
export async function assistAgent(s, flight) {
  const r = await s.call("Assist agent", "get_assist_booking", { travellerId: TRAVELLER, flight: flight.flight });
  if (!r.found) { s.think("Assist agent", "No Meet & Assist booked for this flight."); return { assist: null }; }
  const before = minutesBetween(r.assist.escortTime, flight.scheduled);
  const newTime = addMin(r.assist.escortTime, flight.delayMin);
  s.think("Assist agent", `${r.assist.service} at ${r.assist.escortTime} was ${before} min before departure; new departure ${flight.newTime}, so the escort should move to ${newTime}.`);
  return { assist: r.assist, newTime };
}

export function minutesBetween(a, b) {
  const m = (t) => { const [h, mm] = t.split(":").map(Number); return h * 60 + mm; };
  return (((m(b) - m(a)) % 1440) + 1440) % 1440;
}
