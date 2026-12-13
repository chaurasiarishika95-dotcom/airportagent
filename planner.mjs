// The orchestrator. When a flight is delayed it builds a DELAY PLAN across services.
//  - AI mode (GEMINI_API_KEY set): Gemini decides which specialist agents to consult (via function calls,
//    run in parallel), then proposes a plan with its reasons.
//  - Rules mode (no key, or the AI fails): the same steps with fixed rules.
// Either way, code guardrails check every proposed item against what the agents actually returned:
// prices, points and times always come from the MCP tools, never from the AI. Nothing is booked here.
import { TRAVELLER } from "./session.mjs";
import { addMin } from "./mcp-server.mjs";
import { loungeAgent, foodAgent, cabAgent, gateAgent, assistAgent } from "./specialists.mjs";

export const RULES = { delayedFrom: 15, loungeMinDelay: 60, maxFoodItems: 3 };
// Time the traveller actually has before boarding: live flights know it from the clock; saved scenarios use the delay.
const waitOf = (f) => f.waitMin ?? f.delayMin;
const inr = (n) => `₹${n.toLocaleString("en-IN")}`;

// ---------------- reading the situation ----------------
async function readTrip(s) {
  const flight = await s.call("Orchestrator", "get_flight_status", { flight: s.flightId });
  const profile = await s.call("Orchestrator", "get_traveller_profile", { travellerId: TRAVELLER });
  return { flight, profile };
}

const AGENTS = {
  lounge: { name: "Lounge agent", run: (s, f) => loungeAgent(s, f), why: "a lounge for the wait" },
  food: { name: "Food agent", run: (s, f, p) => foodAgent(s, f, p), why: "food to the gate" },
  cab: { name: "Cab agent", run: (s, f) => cabAgent(s, f), why: "the cab after landing" },
  gate: { name: "Gate agent", run: (s, f) => gateAgent(s, f), why: "when to leave for the gate" },
  assist: { name: "Assist agent", run: (s, f) => assistAgent(s, f), why: "any Meet & Assist booking" },
};
const TYPE_AGENT = { lounge: "lounge", food: "food", cab: "cab", gate_reminder: "gate", assist: "assist" };
const ORDER = ["lounge", "food", "gate_reminder", "assist", "cab"];

async function consult(s, which, flight, profile, evidence, reasonFor) {
  await Promise.all(which.map(async (k) => {
    if (evidence[k]) return;
    s.handoff("Orchestrator", AGENTS[k].name, reasonFor?.(k) ?? `check ${AGENTS[k].why}`);
    evidence[k] = await AGENTS[k].run(s, flight, profile);
  }));
}

// ---------------- rules planner ----------------
async function rulesPlan(s, flight, profile) {
  const evidence = {};
  const long = waitOf(flight) >= RULES.loungeMinDelay;
  const which = ["cab", "assist", ...(long ? ["lounge", "gate"] : []), "food"];
  s.think("Orchestrator", `Rules mode. Delay ${flight.delayMin} min: consulting ${which.map(k => AGENTS[k].name).join(", ")} in parallel.`);
  await consult(s, which, flight, profile, evidence);
  const items = [];
  if (evidence.lounge?.options?.length && long) items.push({ type: "lounge", loungeId: evidence.lounge.options[0].loungeId, reason: "Long wait: a lounge is the most comfortable option." });
  else if (evidence.food?.options?.length) {
    const o = evidence.food.options[0];
    const pick = [o.menu.find(m => !m.drink), o.menu.find(m => m.drink)].filter(Boolean).map(m => m.item);
    items.push({ type: "food", outletId: o.outletId, foodItems: pick, reason: "Shorter wait: food brought to the gate." });
  }
  if (items[0]?.type === "lounge" && evidence.gate?.gate) items.push({ type: "gate_reminder", reason: "So you don't lose track of time in the lounge." });
  if (evidence.assist?.assist) items.push({ type: "assist", assistId: evidence.assist.assist.id, reason: "The escort would otherwise arrive too early." });
  if (evidence.cab?.cab) items.push({ type: "cab", cabId: evidence.cab.cab.id, reason: "Landing later, so move the pickup." });
  return { items, evidence, summary: null, via: "rules" };
}

// ---------------- AI planner (function calling) ----------------
const DECLS = [
  { name: "consult_lounge_agent", description: "Ask the Lounge agent which lounges in the traveller's terminal have space, with tier price and points.", parameters: { type: "object", properties: { why: { type: "string" } } } },
  { name: "consult_food_agent", description: "Ask the Food agent which outlets can deliver to the gate within the delay, respecting food preferences.", parameters: { type: "object", properties: { why: { type: "string" } } } },
  { name: "consult_cab_agent", description: "Ask the Cab agent whether a cab is booked for after landing and what the new pickup time should be.", parameters: { type: "object", properties: { why: { type: "string" } } } },
  { name: "consult_gate_agent", description: "Ask the Gate agent (Time to Gate) when boarding starts and when to leave the lounge or food court to reach the gate.", parameters: { type: "object", properties: { why: { type: "string" } } } },
  { name: "consult_assist_agent", description: "Ask the Assist agent whether the traveller has Meet & Assist (escort, wheelchair, porter) booked that the delay affects.", parameters: { type: "object", properties: { why: { type: "string" } } } },
  { name: "propose_plan", description: "Propose the final delay plan for the traveller to approve. Only use options returned by the agents.",
    parameters: { type: "object", required: ["summary", "items"], properties: {
      summary: { type: "string", description: "One or two sentences to the traveller explaining the plan." },
      items: { type: "array", items: { type: "object", required: ["type", "reason"], properties: {
        type: { type: "string", enum: ["lounge", "food", "gate_reminder", "assist", "cab"] },
        loungeId: { type: "string" }, outletId: { type: "string" },
        foodItems: { type: "array", items: { type: "string" } }, cabId: { type: "string" }, assistId: { type: "string" },
        reason: { type: "string", description: "Why this item helps, in a few words." } } } } } } },
];
const FN_TO_AGENT = { consult_lounge_agent: "lounge", consult_food_agent: "food", consult_cab_agent: "cab", consult_gate_agent: "gate", consult_assist_agent: "assist" };

async function aiPlan(s, flight, profile, llm) {
  const evidence = {};
  const system = `You are the orchestrator of an airport travel assistant. A traveller's flight is delayed.
Decide which specialist agents to consult (you may call several at once), then call propose_plan.
Pick what genuinely helps for this delay length; it is fine to propose only one item, or none.
If the traveller is travelling with someone who needs assistance, check the Assist agent. If you suggest a lounge, a gate reminder helps.
Never invent prices, lounges, outlets or times: only use what the agents return. Prefer the traveller's saved preferences.
Booking happens only after the traveller approves.`;
  const situation = { flight: { number: flight.flight, from: flight.from, to: flight.to, delayMin: flight.delayMin, newDeparture: flight.newTime, newArrival: flight.newArrival, terminal: flight.terminal, side: flight.side, gate: flight.gate, minutesUntilBoarding: waitOf(flight) },
    traveller: { tier: profile.tier, memberPass: profile.memberPass, veg: profile.veg, travellingWith: profile.travellingWith ?? null } };
  const contents = [{ role: "user", parts: [{ text: `Situation: ${JSON.stringify(situation)}` }] }];
  for (let turn = 0; turn < 5; turn++) {
    const { content, model } = await llm({
      systemInstruction: { parts: [{ text: system }] }, contents,
      tools: [{ functionDeclarations: DECLS }], toolConfig: { functionCallingConfig: { mode: "ANY" } },
      generationConfig: { temperature: 0 },
    });
    const calls = content.parts.filter(p => p.functionCall).map(p => p.functionCall);
    if (!calls.length) throw new Error("AI returned no function call");
    contents.push({ role: "model", parts: content.parts });
    const proposal = calls.find(c => c.name === "propose_plan");
    if (proposal) {
      s.think("Orchestrator", `AI (${model}) proposed: ${proposal.args?.summary ?? "(no summary)"}`);
      return { items: Array.isArray(proposal.args?.items) ? proposal.args.items : [], evidence, summary: proposal.args?.summary ?? null, via: model };
    }
    const asked = calls.map(c => FN_TO_AGENT[c.name]).filter(Boolean);
    s.think("Orchestrator", `AI (${model}) decided to consult: ${asked.map(k => AGENTS[k].name).join(", ") || "nobody"}.`);
    const whyOf = Object.fromEntries(calls.filter(c => FN_TO_AGENT[c.name]).map(c => [FN_TO_AGENT[c.name], c.args?.why]));
    await consult(s, asked, flight, profile, evidence, (k) => whyOf[k] || `check ${AGENTS[k].why}`);
    contents.push({ role: "user", parts: calls.map(c => ({ functionResponse: { name: c.name, response: FN_TO_AGENT[c.name] ? evidence[FN_TO_AGENT[c.name]] : { error: "unknown function" } } })) });
  }
  throw new Error("AI did not finish a plan in 5 steps");
}

// ---------------- guardrails: turn proposals into checked plan items ----------------
export function applyGuardrails(s, proposed, evidence, flight) {
  const out = []; const seen = new Set();
  for (const p of proposed) {
    const type = p?.type;
    if (!ORDER.includes(type) || seen.has(type)) { s.guard(`Dropped "${type}": unknown or duplicate item`, false); continue; }
    if (type === "lounge") {
      const l = evidence.lounge?.options?.find(o => o.loungeId === p.loungeId);
      if (!l) { s.guard(`Dropped lounge ${p.loungeId ?? "?"}: not an available option from the Lounge agent`, false); continue; }
      if (waitOf(flight) < RULES.loungeMinDelay) { s.guard(`Dropped lounge: only ${waitOf(flight)} min before boarding, under ${RULES.loungeMinDelay} min`, false); continue; }
      s.guard(`Lounge "${l.name}": has space; price ${inr(l.priceInr)} and ${l.pointsEarned} points taken from the tool`, true);
      out.push({ type, agent: "Lounge agent", loungeId: l.loungeId, title: l.name, detail: `${profile_tier(l)}${inr(l.priceInr)} for 2 hrs · +${l.pointsEarned} points · ${l.location}`, priceInr: l.priceInr, points: l.pointsEarned, reason: p.reason });
    }
    if (type === "food") {
      const o = evidence.food?.options?.find(x => x.outletId === p.outletId);
      if (!o) { s.guard(`Dropped food from ${p.outletId ?? "?"}: outlet can't reach the gate in time`, false); continue; }
      const wanted = (Array.isArray(p.foodItems) ? p.foodItems : []).slice(0, RULES.maxFoodItems);
      const lines = wanted.map(w => o.menu.find(m => m.item.toLowerCase() === String(w).toLowerCase())).filter(Boolean);
      if (!lines.length) { s.guard(`Dropped food: none of ${JSON.stringify(wanted)} is on ${o.name}'s menu`, false); continue; }
      if (lines.length < wanted.length) s.guard(`Removed items not on ${o.name}'s menu`, false);
      const total = lines.reduce((a, m) => a + m.priceInr, 0);
      s.guard(`Food from "${o.name}": ${lines.length} item(s) on the menu, ready in ${o.readyInMin} min; total ${inr(total)} computed from menu prices`, true);
      out.push({ type, agent: "Food agent", outletId: o.outletId, foodItems: lines.map(m => m.item), title: `${lines.map(m => m.item).join(" + ")} to ${flight.gate ? `Gate ${flight.gate}` : "your gate"}`, detail: `${o.name} (${o.where}) · ready in ~${o.readyInMin} min · ${inr(total)}`, priceInr: total, points: Math.floor(total / 10), reason: p.reason });
    }
    if (type === "cab") {
      const c = evidence.cab;
      if (!c?.cab || (p.cabId && p.cabId !== c.cab.id)) { s.guard("Dropped cab change: no matching cab booking", false); continue; }
      s.guard(`Cab: new pickup ${c.newPickup} computed from the new landing time, not by the AI`, true);
      out.push({ type, agent: "Cab agent", cabId: c.cab.id, newPickup: c.newPickup, title: `Move Mumbai cab to ${c.newPickup}`, detail: `was ${c.cab.pickupTime} · lands ${flight.newArrival} now · free`, priceInr: 0, points: 0, reason: p.reason });
    }
    if (type === "gate_reminder") {
      const g = evidence.gate;
      if (!g?.gate) { s.guard("Dropped gate reminder: no Time to Gate data", false); continue; }
      if (!proposed.some(x => x?.type === "lounge") || !out.some(x => x.type === "lounge")) { s.guard("Dropped gate reminder: only needed when the traveller is waiting in a lounge", false); continue; }
      const esc = evidence.assist?.assist ? evidence.assist.newTime : null;
      if (esc) {
        const at = addMin(esc, -5);
        s.guard(`Gate reminder: ${at} = 5 min before the escort at ${esc}, so the escort and the reminder match (computed, not from the AI)`, true);
        out.push({ type, agent: "Gate agent", remindAt: at, title: `Remind me at ${at} to get ready`, detail: `escort meets you at the lounge at ${esc} · boarding ${g.gate.boardingStarts} · free`, priceInr: 0, points: 0, reason: p.reason });
      } else {
        const at = g.leaveBy.lounge;
        s.guard(`Gate reminder: ${at} = boarding ${g.gate.boardingStarts} minus ${g.gate.walkMinFrom.lounge}-min walk minus 5 min spare (computed, not from the AI)`, true);
        out.push({ type, agent: "Gate agent", remindAt: at, title: `Remind me to leave the lounge at ${at}`, detail: `~${g.gate.walkMinFrom.lounge}-min walk to ${flight.gate ? `Gate ${flight.gate}` : "the gate"} · boarding ${g.gate.boardingStarts} · free`, priceInr: 0, points: 0, reason: p.reason });
      }
    }
    if (type === "assist") {
      const a = evidence.assist;
      if (!a?.assist || (p.assistId && p.assistId !== a.assist.id)) { s.guard("Dropped Meet & Assist change: no matching booking", false); continue; }
      s.guard(`Meet & Assist: new escort time ${a.newTime} keeps the same gap before departure (computed, not from the AI)`, true);
      out.push({ type, agent: "Assist agent", assistId: a.assist.id, newTime: a.newTime, title: `Move Mother's wheelchair escort to ${a.newTime}`, detail: `was ${a.assist.escortTime} · Meet & Assist · free`, priceInr: 0, points: 0, reason: p.reason });
    }
    seen.add(type);
  }
  out.sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
  return out.map((it, i) => ({ id: `P${i + 1}`, ...it }));
}
const profile_tier = (l) => (l.tierDiscountPct ? `Gold price (${l.tierDiscountPct}% off) · ` : "");

// ---------------- entry point ----------------
export async function buildPlan(s, { llm } = {}) {
  const { flight, profile } = await readTrip(s);
  if (flight.error) return { plan: null, message: flight.error };
  s.think("Orchestrator", `Flight ${flight.flight} delayed ${flight.delayMin} min: departs ${flight.newTime}, lands ${flight.newArrival}. Traveller is ${profile.tier}${profile.veg ? ", vegetarian" : ""}${profile.travellingWith ? `, travelling with ${profile.travellingWith}` : ""}.${flight.waitMin != null ? ` About ${flight.waitMin} min until boarding.` : ""}`);
  if (flight.delayMin < RULES.delayedFrom) {
    s.think("Orchestrator", `Under ${RULES.delayedFrom} min: no plan needed.`);
    return { plan: null, flight, message: `${flight.flight} is on time or only slightly late. Nothing to do.` };
  }
  let result;
  if (llm) {
    try { result = await aiPlan(s, flight, profile, llm); }
    catch (e) { s.think("Orchestrator", `AI planning failed (${e.message}); falling back to rules.`); }
  }
  if (!result) result = await rulesPlan(s, flight, profile);
  // Make sure the agents behind every proposed item were actually consulted.
  const needed = [...new Set(result.items.map(i => TYPE_AGENT[i?.type]).filter(Boolean))];
  await consult(s, needed, flight, profile, result.evidence);
  const items = applyGuardrails(s, result.items, result.evidence, flight);
  const total = items.reduce((a, i) => a + i.priceInr, 0), points = items.reduce((a, i) => a + i.points, 0);
  const fallback = items.length ? `Your flight is ${flight.delayMin} minutes late. Here's what I've lined up; approve and I'll book it.` : "I couldn't find anything worth booking for this delay.";
  let summary = result.summary || fallback;
  // Number guard: the AI's sentence may only mention numbers that appear in the checked plan or the flight.
  const allowed = new Set((JSON.stringify(items) + JSON.stringify([flight.delayMin, flight.newTime, flight.newArrival, flight.gate, flight.flight, flight.terminal])).match(/\d+/g) || []);
  const bad = (summary.match(/\d+/g) || []).filter(n => !allowed.has(n));
  if (result.summary && bad.length) { s.guard(`AI summary mentioned numbers not in the plan (${bad.join(", ")}); replaced with a standard message`, false); summary = fallback; }
  return { flight, plan: { status: "pending", items, total, points, summary, plannedBy: result.via, delayMin: flight.delayMin } };
}
