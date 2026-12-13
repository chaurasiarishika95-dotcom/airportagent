// Tests: saved scenarios (rules + scripted fake AI), guardrails, approvals, Meet & Assist, and LIVE mode with
// mocked AirLabs responses. Run: npm test   (no API keys or network needed)
import { handleEvent } from "../lib/app.mjs";
import { fromAirLabs } from "../lib/mcp-server.mjs";
import { OUTLETS, LOUNGES } from "../lib/store.mjs";

let pass = 0, fail = 0;
const check = (name, cond, detail = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  → " + JSON.stringify(detail)}`); };
const tools = (r) => r.trace.filter(e => e.kind === "tool").map(e => `${e.agent}:${e.tool}`);
const guards = (r) => r.trace.filter(e => e.kind === "guard");
const byType = (x, t) => x.plan?.items.find(i => i.type === t);
const fakeAI = (turns) => { let i = 0; return async () => { const t = turns[Math.min(i++, turns.length - 1)]; if (t instanceof Error) throw t; return { content: { role: "model", parts: t.map(fc => ({ functionCall: fc })) }, model: "fake-ai" }; }; };
const idOf = (name) => OUTLETS.find(o => o.name === name).id;

// ---------- 0. Delhi data ----------
check("data: outlets with menus in T1, T2 and T3 departures", ["T1", "T2", "T3"].every(t => OUTLETS.some(o => o.spots.some(s => s.terminal === t))));
check("data: every sold lounge has a real walk-in price", LOUNGES.filter(l => l.sold).every(l => l.priceInr > 0));

// ---------- 1. Saved scenario, rules mode: long delay ----------
let r = await handleEvent({ event: { type: "delay", delayMin: 110 }, llm: null });
check("saved: plan built proactively", r.plan?.status === "pending" && r.plan.items.map(i => i.type).join() === "lounge,gate_reminder,cab", r.plan?.items);
check("saved: Encalm Lounge T1 at Gold price ₹2,295 (₹2,550 walk-in − 10%), +255 points", byType(r, "lounge").title === "Encalm Lounge T1" && byType(r, "lounge").priceInr === 2295 && byType(r, "lounge").points === 255);
check("saved: full Encalm Privé skipped, Centurion not offered", !JSON.stringify(r.plan).includes("Privé") && !JSON.stringify(r.plan).includes("Centurion"));
check("saved: cab moved to 00:20", byType(r, "cab").newPickup === "00:20");
check("saved: leave lounge 20:57 = boarding 21:10 − 8 min − 5 spare", byType(r, "gate_reminder").remindAt === "20:57");
check("saved: nothing booked before approval", r.state.data.bookings.length === 0);
check("saved: static Delhi data not sent to the browser", !("lounges" in r.state.data) && JSON.stringify(r.state).length < 6000);

// ---------- 2. Approve subset, then all ----------
let a = await handleEvent({ event: { type: "approve", itemIds: ["P3"] }, state: r.state, llm: null });
check("approve subset: only cab moved", a.view.cab.pickupTime === "00:20" && a.state.data.bookings.length === 0 && a.plan.items[0].result?.skipped);
let a2 = await handleEvent({ event: { type: "approve", itemIds: ["P1"] }, state: a.state, llm: null });
check("approve again after done: refused", a2.message && a2.state.data.bookings.length === 0);
let all = await handleEvent({ event: { type: "approve", itemIds: ["P1", "P2", "P3"] }, state: r.state, llm: null });
check("approve all: lounge booked, reminder set, points 2400 + 255", all.plan.items[0].result?.ref === "BKG-1000" && all.view.reminders[0]?.remindAt === "20:57" && all.view.traveller.points === 2655);

// ---------- 3. 40-minute delay: real T1 menu ----------
let f = await handleEvent({ event: { type: "delay", delayMin: 40 }, llm: null });
check("40 min: food, not lounge", byType(f, "food") && !byType(f, "lounge"), f.plan?.items);
check("40 min: Rajma Chawal + Cappuccino from Cafeccino (Gate 17), ₹422 from the real menu", byType(f, "food").title.startsWith("Rajma Chawal + Cappuccino") && byType(f, "food").priceInr === 422);
check("40 min: cab moved to 23:10", byType(f, "cab").newPickup === "23:10");
let sd = await handleEvent({ event: { type: "delay", delayMin: 10 }, llm: null });
check("10 min: no plan", sd.plan === null && !!sd.message);

// ---------- 4. Meet & Assist scenario ----------
let fam0 = await handleEvent({ event: { type: "reset", scenario: "assist" }, llm: null });
let fam = await handleEvent({ event: { type: "delay", delayMin: 110 }, state: fam0.state, llm: null });
check("assist: lounge, reminder, escort, cab", fam.plan.items.map(i => i.type).join() === "lounge,gate_reminder,assist,cab");
check("assist: escort 19:10 → 21:00, reminder 20:55", byType(fam, "assist").newTime === "21:00" && byType(fam, "gate_reminder").remindAt === "20:55");

// ---------- 5. AI mode ----------
let ai = await handleEvent({ event: { type: "delay", delayMin: 110 }, llm: fakeAI([
  [{ name: "consult_lounge_agent", args: {} }, { name: "consult_cab_agent", args: {} }],
  [{ name: "propose_plan", args: { summary: "You're 110 minutes late, so I've found you a lounge and moved your cab to 00:20.", items: [{ type: "lounge", loungeId: "L01", reason: "rest" }, { type: "cab", cabId: "C1", reason: "landing later" }] } }],
]) });
check("AI: planned by the AI, consulted only chosen agents", ai.plan.plannedBy === "fake-ai" && !tools(ai).includes("Food agent:list_gate_outlets"));
check("AI: summary kept", ai.plan.summary.startsWith("You're 110"));
let bad = await handleEvent({ event: { type: "delay", delayMin: 110 }, llm: fakeAI([
  [{ name: "consult_lounge_agent", args: {} }, { name: "consult_food_agent", args: {} }],
  [{ name: "propose_plan", args: { summary: "Privé for just ₹999!", items: [
    { type: "lounge", loungeId: "L02", reason: "nicer" },
    { type: "food", outletId: idOf("Burger King"), foodItems: ["Crispy Veg Burger"], reason: "x" },
    { type: "food", outletId: idOf("Cafeccino"), foodItems: ["Pizza"], reason: "x" },
    { type: "spa", reason: "x" },
  ] } }],
]) });
check("guard: full lounge dropped", !byType(bad, "lounge"));
check("guard: outlet in another terminal dropped", !bad.plan.items.some(i => i.outletId === idOf("Burger King")));
check("guard: item not on the menu dropped", !bad.plan.items.some(i => (i.foodItems || []).includes("Pizza")));
check("guard: invented price removed", !bad.plan.summary.includes("999") && guards(bad).filter(g => !g.ok).length >= 4);
let down = await handleEvent({ event: { type: "delay", delayMin: 110 }, llm: fakeAI([new Error("timeout")]) });
check("AI down: falls back to rules", down.plan.plannedBy === "rules" && down.plan.items.length === 3);

// ---------- 6. LIVE mode (AirLabs mocked) ----------
const realFetch = globalThis.fetch;
const reply = (obj) => ({ status: 200, text: async () => JSON.stringify(obj), json: async () => obj });
const mockAirLabs = (response, schedules = { response: [] }) => { globalThis.fetch = async (url) => reply(String(url).includes("/schedules?") ? schedules : String(url).includes("airlabs.co") ? response : {}); };
let nokey = await handleEvent({ event: { type: "live", flight: "AI2993" }, llm: null });
check("live: without AIRLABS_API_KEY, says how to add it (.env locally, redeploy on Vercel)", /\.env/.test(nokey.message) && /redeploy/.test(nokey.message) && nokey.view.mode === "saved");
process.env.AIRLABS_API_KEY = "test-key";

mockAirLabs({ response: { flight_iata: "AI2993", airline_iata: "AI", dep_iata: "DEL", dep_terminal: "3", dep_gate: "41", dep_time: "2026-12-13 18:00", dep_estimated: "2026-12-13 19:35", arr_iata: "BLR", arr_time: "2026-12-13 20:50", arr_estimated: "2026-12-13 22:20", status: "scheduled", dep_delayed: 95, arr_delayed: 90 } });
let live = await handleEvent({ event: { type: "live", flight: "ai 2993", now: "2026-12-13 16:00" }, llm: null });
check("live: flight card shows the real AirLabs data", live.view.mode === "live" && live.view.flight.number === "AI2993" && live.view.flight.terminal === "T3" && live.view.flight.gate === "41" && live.view.flight.newTime === "19:35" && live.view.flight.newArrival === "22:20", live.view.flight);
check("live: domestic side of T3 (BLR is in India)", live.view.flight.side === "dom");
check("live: plan uses T3 domestic lounge, no cab or escort (nothing booked with us)", byType(live, "lounge")?.title === "Encalm Lounge T3 (Domestic)" && !byType(live, "cab") && !byType(live, "assist"), live.plan?.items);
check("live: gate reminder uses T3 domestic walking estimate", byType(live, "gate_reminder")?.remindAt === "18:50");
let liveOk = await handleEvent({ event: { type: "approve", itemIds: live.plan.items.map(i => i.id) }, state: live.state, llm: null });
check("live: approve books the lounge", liveOk.view.bookings[0]?.item === "Encalm Lounge T3 (Domestic)");
let liveDelay = await handleEvent({ event: { type: "delay", delayMin: 50 }, state: live.state, llm: null });
check("live: demo delay buttons refused for a live flight", /live flight/.test(liveDelay.message) && liveDelay.view.flight.delayMin === 95);

mockAirLabs({ response: { flight_iata: "6E6049", dep_iata: "DEL", dep_terminal: null, dep_time: "2026-12-13 10:00", dep_estimated: "2026-12-13 10:40", arr_iata: "DXB", arr_time: "2026-12-13 12:30", status: "scheduled", dep_delayed: null, arr_delayed: null } });
let noTerm = await handleEvent({ event: { type: "live", flight: "6E6049", now: "2026-12-13 09:30" }, llm: null });
check("live: no terminal from AirLabs → asks the user to pick", noTerm.needTerminal === true && noTerm.view.mode === "saved");
let withTerm = await handleEvent({ event: { type: "live", flight: "6E6049", terminal: "T3", now: "2026-12-13 09:30" }, llm: null });
check("live: delay worked out from estimated time (40 min), international side", withTerm.view.flight.delayMin === 40 && withTerm.view.flight.side === "intl");
check("live: 40 min at T3 international → food from an international-side outlet", !!byType(withTerm, "food") && OUTLETS.find(o => o.id === byType(withTerm, "food").outletId).spots.some(s => s.terminal === "T3" && s.side !== "dom"), withTerm.plan?.items);

mockAirLabs({ response: { flight_iata: "6E2001", dep_iata: "BOM", dep_terminal: "1", dep_time: "2026-12-13 10:00", arr_iata: "DEL", status: "scheduled" } });
let notDel = await handleEvent({ event: { type: "live", flight: "6E2001" }, llm: null });
check("live: non-Delhi departure explained", /Delhi \(DEL\) departures/.test(notDel.message));
mockAirLabs({ response: { flight_iata: "UK955", dep_iata: "DEL", dep_terminal: "3", dep_time: "2026-12-13 10:00", dep_estimated: "2026-12-13 10:05", arr_iata: "BOM", arr_time: "2026-12-13 12:10", status: "scheduled", dep_delayed: 5 } });
let onTime = await handleEvent({ event: { type: "live", flight: "UK955", now: "2026-12-13 08:00" }, llm: null });
check("live: on time → no plan, real status shown", onTime.plan === null && onTime.view.flight.delayMin === 5 && onTime.view.mode === "live");
mockAirLabs({ error: { message: "Invalid API Key" } });
let badKey = await handleEvent({ event: { type: "live", flight: "AI2993" }, llm: null });
check("live: AirLabs error shown plainly", /Invalid API Key/.test(badKey.message));
mockAirLabs({ response: {} }, { response: [
  { flight_iata: "C6558", dep_iata: "DEL", dep_terminal: "3", dep_time: "2026-12-13 12:10", dep_estimated: "2026-12-13 13:10", arr_iata: "TAS", arr_time: "2026-12-13 14:30", status: "scheduled", dep_delayed: 60 } ] });
let viaSched = await handleEvent({ event: { type: "live", flight: "C6 558", now: "2026-12-13 11:00" }, llm: null });
check("live: empty live-flight answer → falls back to today's Delhi schedule", viaSched.view.flight.delayMin === 60 && viaSched.view.flight.side === "intl" && viaSched.trace.some(e => e.result?.via === "AirLabs schedules"), viaSched.message);
mockAirLabs({ response: {} }, { response: [] });
let nothing = await handleEvent({ event: { type: "live", flight: "C6558" }, llm: null });
check("live: nothing anywhere → clear message", /no data for C6558/.test(nothing.message));
globalThis.fetch = async () => ({ status: 403, text: async () => "<html>Forbidden</html>" });
let html = await handleEvent({ event: { type: "live", flight: "C6558" }, llm: null });
check("live: non-JSON answer reported with its HTTP status", /HTTP 403/.test(html.message));
// ---- announced early, watched, departed, boarding ----
const flightAt = (delay, extra = {}) => ({ response: { flight_iata: "6E2041", airline_iata: "6E", dep_iata: "DEL", dep_terminal: "1", dep_gate: "12",
  dep_time: "2026-12-13 15:00", dep_estimated: delay ? `2026-12-13 ${String(15 + Math.floor(delay / 60)).padStart(2, "0")}:${String(delay % 60).padStart(2, "0")}` : "2026-12-13 15:00",
  arr_iata: "BOM", arr_time: "2026-12-13 17:10", status: "scheduled", dep_delayed: delay, ...extra } });
mockAirLabs(flightAt(0));
let w0 = await handleEvent({ event: { type: "live", flight: "6E2041", now: "2026-12-13 12:00" }, llm: null });
check("watch: on time 3 h before departure → no plan, keeps watching", w0.plan === null && w0.watching === true && /keep checking/.test(w0.message));
mockAirLabs(flightAt(90));
let w1 = await handleEvent({ event: { type: "live", flight: "6E2041", watch: true, now: "2026-12-13 12:10" }, state: w0.state, llm: null });
check("watch: delay announced → plan appears with a 'new delay' message", w1.plan?.status === "pending" && /New delay announced/.test(w1.message) && w1.watching, w1.message);
check("watch: plan uses time left before boarding (16:30 − 30 − 12:10 = 230 min) → lounge", byType(w1, "lounge")?.title === "Encalm Lounge T1" && w1.view.flight.waitMin === 230);
mockAirLabs(flightAt(95));
let w2 = await handleEvent({ event: { type: "live", flight: "6E2041", watch: true, now: "2026-12-13 12:15" }, state: w1.state, llm: null });
check("watch: small change (90 → 95 min) keeps the same plan", w2.plan?.items.map(i => i.id).join() === w1.plan.items.map(i => i.id).join() && !w2.message && w2.watching);
let w2ok = await handleEvent({ event: { type: "approve", itemIds: ["P1"] }, state: w2.state, llm: null });
mockAirLabs(flightAt(160));
let w3 = await handleEvent({ event: { type: "live", flight: "6E2041", watch: true, now: "2026-12-13 12:30" }, state: w2ok.state, llm: null });
check("watch: a further delay re-plans and keeps earlier bookings", w3.plan?.status === "pending" && w3.view.bookings.length === 1 && /160 min/.test(w3.message));
mockAirLabs(flightAt(20));
let late = await handleEvent({ event: { type: "live", flight: "6E2041", now: "2026-12-13 14:40" }, llm: null });
check("boarding about to start (14:40, boarding 14:50) → food only, no lounge", !byType(late, "lounge") && late.view.flight.waitMin === 10, late.plan?.items);
let tooLate = await handleEvent({ event: { type: "live", flight: "6E2041", now: "2026-12-13 14:55" }, llm: null });
check("boarding started → no plan, says head to the gate, stops watching", tooLate.plan === null && /head to the gate/.test(tooLate.message) && tooLate.watching === false);
mockAirLabs(flightAt(30, { status: "active", dep_actual: "2026-12-13 15:32" }));
let gone = await handleEvent({ event: { type: "live", flight: "6E2041", now: "2026-12-13 16:00" }, llm: null });
check("already departed → says so, stops watching", /already left \(took off 15:32\)/.test(gone.message) && gone.watching === false);
let badNo = await handleEvent({ event: { type: "live", flight: "hello" }, llm: null });
check("live: bad flight number rejected", /flight number/.test(badNo.message));
check("live: arrival delay falls back to departure delay", fromAirLabs({ dep_time: "2026-12-13 10:00", dep_delayed: 30, arr_time: "2026-12-13 12:00" }, "X1").arrDelayMin === 30);
// ---- AviationStack (used when there is no AirLabs key) ----
delete process.env.AIRLABS_API_KEY; process.env.AVIATIONSTACK_API_KEY = "av-test";
const avRow = (date, est, extra = {}) => ({ flight_date: date, flight_status: "scheduled", airline: { iata: "6E" },
  departure: { iata: "DEL", terminal: "2", gate: "7", delay: 75, scheduled: `${date}T15:00:00+00:00`, estimated: `${date}T${est}:00+00:00`, actual: null },
  arrival: { iata: "BLR", scheduled: `${date}T17:45:00+00:00`, estimated: null, delay: null }, flight: { iata: "6E2215" }, ...extra });
let avUrl = "";
globalThis.fetch = async (url) => { avUrl = String(url); return reply(avUrl.includes("aviationstack.com") ? { data: [avRow("2026-12-12", "15:10"), avRow("2026-12-13", "16:15")] } : {}); };
let av = await handleEvent({ event: { type: "live", flight: "6E 2215", now: "2026-12-13 12:00" }, llm: null });
check("AviationStack: today's row picked, local times read as Delhi time", av.view.flight.newTime === "16:15" && av.view.flight.delayMin === 75 && av.view.flight.terminal === "T2" && av.view.flight.gate === "7", av.view.flight);
check("AviationStack: arrival delay falls back to departure delay (17:45 + 75 = 19:00)", av.view.flight.newArrival === "19:00");
check("AviationStack: T2 lounge planned, watched every 15 min (free plan has 100 requests)", byType(av, "lounge")?.title === "Encalm Lounge T2" && av.watchEveryMin === 15);
check("AviationStack: request goes to the flights endpoint with flight_iata", /api\.aviationstack\.com\/v1\/flights\?access_key=av-test&flight_iata=6E2215/.test(avUrl));
globalThis.fetch = async () => reply({ data: [avRow("2026-12-13", "15:00", { flight_status: "cancelled" })] });
let avCx = await handleEvent({ event: { type: "live", flight: "6E2215", now: "2026-12-13 12:00" }, llm: null });
check("AviationStack: cancelled flight said plainly", /cancelled/.test(avCx.message) && avCx.watching === false);
globalThis.fetch = async () => reply({ error: { code: "invalid_access_key", message: "You have not supplied a valid API Access Key." } });
let avBad = await handleEvent({ event: { type: "live", flight: "6E2215" }, llm: null });
check("AviationStack: key error shown plainly", /AviationStack: You have not supplied a valid API Access Key/.test(avBad.message));
delete process.env.AVIATIONSTACK_API_KEY;
globalThis.fetch = realFetch;

// ---------- 6b. Not now → offer a person → ticket with the plan ----------
let dec = await handleEvent({ event: { type: "decline" }, state: r.state, llm: null });
check("not now: nothing booked, a person is offered", dec.plan.status === "declined" && dec.offerPerson === true && dec.state.data.bookings.length === 0);
let tk = await handleEvent({ event: { type: "person" }, state: dec.state, llm: null });
const ticket = tk.view.tickets[0];
check("person after not now: ticket carries flight, delay and the declined plan", ticket?.flight === "6E2134" && ticket.delayMin === 110 && ticket.plan.length === 3 && ticket.plan.every(x => x.status === "declined") && /declined/.test(ticket.reason), ticket);
check("person: message names the ticket", /TKT-5000/.test(tk.message));
let tk2 = await handleEvent({ event: { type: "person" }, state: all.state, llm: null });
check("person after approving: ticket lists what was booked", tk2.view.tickets[0].bookings.some(b => /Encalm Lounge T1/.test(b)) && tk2.view.tickets[0].plan.some(x => x.status === "booked"));

// ---------- 7. Reset, person, bad state, scope ----------
let back = await handleEvent({ event: { type: "reset" }, state: liveOk.state, llm: null });
check("reset: back to the saved trip", back.view.mode === "saved" && back.view.flight.number === "6E2134");
let p = await handleEvent({ event: { type: "person" }, state: r.state, llm: null });
check("person: hands over to support", p.trace.some(e => e.kind === "handoff" && /human/.test(e.to)));
let weird = await handleEvent({ event: { type: "approve", itemIds: ["P1"] }, state: { data: { hacked: true }, plan: null }, llm: null });
check("bad state: ignored safely", weird.view.mode === "saved" && weird.state.data.bookings.length === 0);
const every = [r, a, all, f, fam, ai, bad, down, live, liveOk, withTerm].flatMap(x => x.trace.filter(e => e.kind === "tool"));
const scope = { "Lounge agent": ["check_lounge_eligibility", "book_lounge"], "Food agent": ["list_gate_outlets", "order_to_gate"], "Cab agent": ["get_cab_booking", "reschedule_cab"], "Gate agent": ["get_time_to_gate", "set_gate_reminder"], "Assist agent": ["get_assist_booking", "reschedule_assist"] };
check("scope: every specialist used only its own tools", every.every(e => !scope[e.agent] || scope[e.agent].includes(e.tool)));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
