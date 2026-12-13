// SAMPLE DATA ONLY. Shaped like an airport companion app; nothing here is real company or partner data.
// Serverless functions don't keep memory between requests, so each session's data travels with the
// request (the browser sends it back each turn). createStore() gives a fresh copy for a new session.

const INITIAL = {
  travellers: {
    U1: { name: "Asha (sample)", tier: "Gold", memberPass: "Amber", points: 2400, veg: true },
  },
  flights: {
    "6E2134": { airport: "DEL", terminal: "T1", gate: "32", scheduled: "19:50", delayMin: 0, status: "ON_TIME", direction: "departure" },
    "AI0542": { airport: "DEL", terminal: "T3", gate: null, scheduled: "23:10", delayMin: 0, status: "ON_TIME", direction: "arrival" },
  },
  lounges: [
    { id: "L1", name: "T1 Lounge – sample", airport: "DEL", terminal: "T1", priceInr: 1499, capacityLeft: 12, points: 150, tierDiscountPct: { Gold: 10, Platinum: 20 } },
    { id: "L2", name: "T3 Lounge – sample", airport: "DEL", terminal: "T3", priceInr: 1999, capacityLeft: 0, points: 200, tierDiscountPct: { Gold: 10, Platinum: 20 } },
  ],
  outlets: [
    { id: "F1", name: "Gate Café – sample", airport: "DEL", terminal: "T1", nearGates: ["30", "31", "32", "33"], prepMin: 15, veg: true,
      menu: [{ item: "Veg wrap", priceInr: 320 }, { item: "Masala chai", priceInr: 140 }, { item: "Paneer sandwich", priceInr: 290 }] },
    { id: "F2", name: "Grill Corner – sample", airport: "DEL", terminal: "T1", nearGates: ["30", "31", "32"], prepMin: 20, veg: false,
      menu: [{ item: "Chicken burger", priceInr: 450 }, { item: "Cold coffee", priceInr: 220 }] },
  ],
  cabs: [
    { id: "C1", traveller: "U1", flight: "AI0542", pickupAirport: "DEL", pickupTerminal: "T3", pickupTime: "23:40", status: "CONFIRMED" },
  ],
  bookings: [],
};

export function createStore(saved) {
  // Accept a saved session only if it has the expected shape; otherwise start fresh.
  if (saved && typeof saved === "object" && saved.travellers && saved.flights && Array.isArray(saved.bookings)) {
    return structuredClone(saved);
  }
  return structuredClone(INITIAL);
}
