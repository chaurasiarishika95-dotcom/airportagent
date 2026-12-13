// Scenario tests for the agents (rules mode, no API keys needed). Run: npm test
import { handleTurn } from "../lib/agents.mjs";

let pass = 0, fail = 0;
const check = (name, cond, detail = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  → " + detail}`); };
const tools = (r) => r.trace.filter(e => e.kind === "tool").map(e => `${e.agent}:${e.tool}`);
const booked = (r) => r.state.data.bookings;

// 1. Long departure delay → lounge offered, nothing booked yet
let r = await handleTurn({ event: { type: "simulate", flight: "6E2134", delayMin: 110 } });
check("long delay: Lounge agent checks eligibility", tools(r).includes("Lounge agent:check_lounge_eligibility"), tools(r));
check("long delay: offer shows Gold price ₹1,349", r.reply.includes("₹1,349"), r.reply);
check("long delay: nothing booked before a yes", booked(r).length === 0);
check("long delay: offer shows 150 points, no \"undefined\"", r.reply.includes("150 points") && !/undefined|NaN|null/.test(r.reply), r.reply);
check("long delay: no booking tool called", !tools(r).some(t => t.includes("book_lounge")));

// 2. Yes → lounge booked
r = await handleTurn({ message: "Yes, book it", state: r.state });
check("yes: Lounge agent books via MCP", tools(r).includes("Lounge agent:book_lounge"), tools(r));
check("yes: booking saved with a reference", booked(r)[0]?.ref === "BKG-1000", JSON.stringify(booked(r)));
check("yes: points added (2400 + 150)", r.state.data.travellers.U1.points === 2550);
check("yes: balance formatted as 2,550", r.reply.includes("2,550"), r.reply);

// 3. Yes again with nothing pending → no second booking
r = await handleTurn({ message: "yes", state: r.state });
check("second yes: no duplicate booking", booked(r).length === 1);

// every reply must be free of undefined/NaN
// 4. Other options → food, veg only, then order
let s = await handleTurn({ event: { type: "simulate", flight: "6E2134", delayMin: 110 } });
s = await handleTurn({ message: "Other options", state: s.state });
check("other options: Food agent lists outlets", tools(s).includes("Food agent:list_gate_outlets"), tools(s));
check("other options: veg outlet only (veg preference)", s.reply.includes("Gate Café") && !s.reply.includes("Grill Corner"), s.reply);
s = await handleTurn({ message: "Veg wrap and masala chai", state: s.state });
check("items: asks to confirm total ₹460", s.reply.includes("₹460"), s.reply);
check("items: not ordered yet", !tools(s).some(t => t.includes("order_to_gate")));
s = await handleTurn({ message: "Yes, order", state: s.state });
check("confirm: Food agent orders via MCP", tools(s).includes("Food agent:order_to_gate"), tools(s));
check("confirm: order saved", booked(s).some(b => b.type === "food" && b.priceInr === 460), JSON.stringify(booked(s)));

// 5. Short delay (40 min) → food, not lounge
let f = await handleTurn({ event: { type: "simulate", flight: "6E2134", delayMin: 40 } });
check("40 min delay: goes to Food agent, not Lounge", tools(f).includes("Food agent:list_gate_outlets") && !tools(f).some(t => t.startsWith("Lounge")), tools(f));

// 6. Very short delay (20 min) → no offer
f = await handleTurn({ event: { type: "simulate", flight: "6E2134", delayMin: 20 } });
check("20 min delay: no offer made", !tools(f).some(t => t.startsWith("Lounge") || t.startsWith("Food")), tools(f));

// 7. Arrival delay → cab moved only after yes
let c = await handleTurn({ event: { type: "simulate", flight: "AI0542", delayMin: 45 } });
check("arrival delay: Cab agent finds the cab", tools(c).includes("Cab agent:get_cab_booking"), tools(c));
check("arrival delay: proposes 00:25", c.reply.includes("00:25"), c.reply);
check("arrival delay: cab not moved yet", c.state.data.cabs[0].pickupTime === "23:40");
c = await handleTurn({ message: "No, keep it", state: c.state });
check("no: cab unchanged", c.state.data.cabs[0].pickupTime === "23:40");
c = await handleTurn({ event: { type: "simulate", flight: "AI0542", delayMin: 45 }, state: c.state });
c = await handleTurn({ message: "yes move it", state: c.state });
check("yes: cab moved to 00:25", c.state.data.cabs[0].pickupTime === "00:25", JSON.stringify(c.state.data.cabs[0]));

// 8. Frustration → human handoff, nothing booked
let h = await handleTurn({ event: { type: "simulate", flight: "6E2134", delayMin: 110 } });
h = await handleTurn({ message: "this is useless, get me a human", state: h.state });
check("frustration: hands over to a person", h.handoff === true, h.reply);
check("frustration: pending offer cleared", h.state.convo.pending === null);

// 9. Agent scope: a specialist can't call another agent's tools (checked inside call()); confirm in trace
const all = [r, s, f, c, h].flatMap(x => x.trace.filter(e => e.kind === "tool"));
const scopes = { "Lounge agent": ["check_lounge_eligibility", "book_lounge"], "Food agent": ["list_gate_outlets", "order_to_gate"], "Cab agent": ["get_cab_booking", "reschedule_cab"] };
check("scope: every specialist used only its own tools", all.every(e => !scopes[e.agent] || scopes[e.agent].includes(e.tool)));

// 10. Bad state from the browser is ignored safely
const bad = await handleTurn({ message: "my flight is delayed", state: { data: { hacked: true }, convo: { pending: null } } });
check("bad state: starts fresh instead of crashing", bad.state.data.travellers?.U1 && !bad.state.data.hacked);

// 11. No reply anywhere contains undefined / NaN / null
const replies = [];
{ let x = await handleTurn({ event: { type: "simulate", flight: "6E2134", delayMin: 110 } }); replies.push(x.reply);
  for (const m of ["Other options", "Paneer sandwich", "Yes, order", "My bookings", "lounge", "hello"]) { x = await handleTurn({ message: m, state: x.state }); replies.push(x.reply); }
  x = await handleTurn({ event: { type: "simulate", flight: "AI0542", delayMin: 45 }, state: x.state }); replies.push(x.reply); }
check("no reply contains undefined/NaN/null", replies.every(t => !/undefined|NaN|\bnull\b/.test(t)), replies.find(t => /undefined|NaN|\bnull\b/.test(t)));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
