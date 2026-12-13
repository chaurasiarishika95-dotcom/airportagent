// The session's data. Two kinds:
//  - STATIC: Delhi lounges and outlets from lib/delhi-data.mjs (real names, places, menus and prices),
//    plus a few demo/estimated values (spaces left, prep time, points). Rebuilt every request, never sent to the browser.
//  - DYNAMIC: the trip, traveller, bookings, cab, Meet & Assist, reminders. Travels with each request
//    because serverless functions keep no memory.
import { DELHI } from "./delhi-data.mjs";

// ---------- static, built once ----------
const PREP_MIN = { "Quick service": 12, "Coffee shop": 10, Cafe: 10, "Bakery cafe": 10, Bakery: 8, "South Indian": 12, "Casual dining": 25, "Casual dining & bar": 25, Bar: 15, Dessert: 8 };

// "T3 International Departures" -> { terminal: "T3", side: "intl" }. Arrivals are skipped (the traveller is departing).
function departureSpot(loc) {
  const l = loc.toLowerCase(), terminal = loc.slice(0, 2);
  if (!/^T[123]/.test(terminal) || l.includes("arriv")) return null;
  if (!(l.includes("depart") || l.includes("sha"))) return null;
  const side = terminal !== "T3" ? "dom" : l.includes("international") ? "intl" : l.includes("domestic") ? "dom" : "both";
  return { terminal, side, where: loc };
}

export const OUTLETS = DELHI.outlets
  .map(o => {
    const menu = DELHI.menu.filter(m => m.outletId === o.id).map(m => ({ item: m.item, priceInr: m.priceInr, veg: m.veg, drink: m.drink }));
    menu.sort((a, b) => Number(a.drink) - Number(b.drink)); // food first, then drinks
    return { id: o.id, name: o.name, airport: "DEL", category: o.category, spots: o.locations.map(departureSpot).filter(Boolean),
      prepMin: PREP_MIN[o.category] ?? 15, menu, source: o.source };
  })
  .filter(o => o.menu.length && o.spots.length); // only outlets we have a menu for and that serve departing passengers

// Lounges that sell entry (others are membership or airline only and are reported as "not sold").
const DEMO_FULL = new Set(["L02"]); // Encalm Privé T1 shown as full in the demo, to show the guardrail at work
export const LOUNGES = DELHI.lounges
  .filter(l => /depart/i.test(l.area))
  .map(l => ({ id: l.id, name: `${l.name} ${l.terminal}`.replace(/\s+\(/, " (").replace(/(\(.*\)) (T\d)$/, "$2 $1"), airport: "DEL", terminal: l.terminal,
    side: /international/i.test(l.area) ? "intl" : /domestic/i.test(l.area) ? "dom" : l.terminal === "T3" ? "both" : "dom",
    location: l.location, priceInr: l.walkInInr, sold: l.walkInInr != null, access: l.access,
    capacity: DEMO_FULL.has(l.id) ? 0 : 20, points: l.walkInInr ? Math.floor(l.walkInInr / 10) : 0,
    tierDiscountPct: { Gold: 10, Platinum: 20 } }));

// Estimated walking minutes to the gate area (nothing official is published).
export const WALK_MIN = {
  T1: { lounge: 8, "food court": 6, security: 10 },
  T2: { lounge: 6, "food court": 5, security: 8 },
  "T3-dom": { lounge: 10, "food court": 8, security: 12 },
  "T3-intl": { lounge: 12, "food court": 10, security: 15 },
};

// Common Indian airports, to tell a domestic flight from an international one in live mode.
export const INDIA_IATA = new Set("AGR AMD ATQ AYJ BBI BDQ BHO BLR BOM CCJ CCU CJB COK DED DEL DGH GAU GAY GOI GOX GWL HBX HYD IDR IMF IXA IXB IXC IXD IXE IXG IXJ IXL IXM IXR IXS IXU IXZ JAI JDH JGA JLR JRH KNU LKO MAA NAG NMI PAT PNQ RAJ RDP RPR SAG SHL SLV STV SXR TCR TIR TRV TRZ UDR VGA VNS VTZ".split(" "));

// ---------- dynamic ----------
const SAVED_TRIP = () => ({
  mode: "saved",
  activeFlight: "6E2134",
  travellers: { U1: { name: "Asha", tier: "Gold", memberPass: "Amber", points: 2400, veg: true } },
  // Booked with us: Delhi T1 → Mumbai. A departure delay also pushes the arrival, which affects the cab at Mumbai.
  flights: {
    "6E2134": { source: "demo", airline: "IndiGo", from: "DEL", to: "BOM", airport: "DEL", terminal: "T1", side: "dom", gate: "18",
      scheduled: "19:50", arrival: "22:05", arrivalAirport: "BOM", delayMin: 0, arrDelayMin: null, status: "ON_TIME" },
  },
  cabs: [{ id: "C1", traveller: "U1", flight: "6E2134", pickupAirport: "BOM", pickupTerminal: "T1", pickupTime: "22:30", status: "CONFIRMED" }],
  assists: [],
  reminders: [],
  bookings: [],
  loungeUsed: {},
  tickets: [],
});

const ASSIST_SCENARIO = {
  companion: "Mother (72), needs a wheelchair",
  assist: { id: "A1", traveller: "U1", flight: "6E2134", airport: "DEL", terminal: "T1", service: "Meet & Assist: wheelchair escort to the gate for Mother",
    escortTime: "19:10", status: "CONFIRMED" }, // 40 min before the scheduled departure
};

const DYNAMIC_KEYS = ["mode", "activeFlight", "travellers", "flights", "cabs", "assists", "reminders", "bookings", "loungeUsed", "tickets"];

function valid(s) {
  return s && typeof s === "object" && s.travellers?.U1 && typeof s.activeFlight === "string" && s.flights?.[s.activeFlight]
    && Array.isArray(s.bookings) && Array.isArray(s.cabs);
}

export function createStore(saved, scenario) {
  let d;
  if (valid(saved)) {
    d = structuredClone(Object.fromEntries(DYNAMIC_KEYS.map(k => [k, saved[k]])));
    d.assists = Array.isArray(d.assists) ? d.assists : [];
    d.reminders = Array.isArray(d.reminders) ? d.reminders : [];
    d.loungeUsed = d.loungeUsed && typeof d.loungeUsed === "object" ? d.loungeUsed : {};
    d.tickets = Array.isArray(d.tickets) ? d.tickets : [];
  } else {
    d = SAVED_TRIP();
    if (scenario === "assist") {
      d.travellers.U1.travellingWith = ASSIST_SCENARIO.companion;
      d.assists.push(structuredClone(ASSIST_SCENARIO.assist));
    }
  }
  // Static data is attached but never serialised back to the browser (see dynamicOnly).
  Object.defineProperty(d, "lounges", { value: LOUNGES, enumerable: false });
  Object.defineProperty(d, "outlets", { value: OUTLETS, enumerable: false });
  return d;
}

export const dynamicOnly = (d) => Object.fromEntries(DYNAMIC_KEYS.map(k => [k, d[k]]));
