# Airport Delay Agent (prototype)

When a flight is delayed, the traveller shouldn't have to open a chat and ask for help. This agent acts first.

1. A delay comes in: from a trip booked with us, or from a **real flight's live status** (AirLabs).
2. An **AI orchestrator** decides which specialist agents to consult: **Lounge**, **Food**, **Gate** (Time to Gate), **Meet & Assist** or **Cab**. They work in parallel, and each can call only its own **MCP tools**.
3. It puts together **one delay plan**, for example "Encalm Lounge T1 for the wait + a reminder when to leave + move Mother's wheelchair escort to 21:00 + move your cab to 00:20".
4. **Guardrails in code** check every item before the traveller sees it.
5. The traveller ticks what they want and taps **Approve**. Only the approved items are booked.

Every step shows on the right of the screen: the orchestrator's thinking, each handoff, each tool call with its inputs and result, and each guardrail check.

## Two modes

| | Booked with us (saved scenarios) | Live flight |
|---|---|---|
| Flight | 6E2134, Delhi T1 → Mumbai, booked in the app | Any real flight departing Delhi (DEL), e.g. `AI2993` |
| Delay | Demo buttons: 1 h 50 min, 40 min, 10 min | The real delay from AirLabs (`dep_delayed`, or estimated − scheduled) |
| Terminal and gate | T1, Gate 18 | From AirLabs. If AirLabs has no terminal, the app asks you to pick T1, T2 or T3 |
| Cab and Meet & Assist | Booked with us, so the agent moves them (tick "Travelling with Mother" for the escort) | None: nothing was booked with us for this flight |
| Lounges and food | Delhi T1 | Delhi T1, T2 or T3, domestic or international side |

Live mode **watches** the flight: after you enter it, the page re-checks AirLabs every 5 minutes. As soon as the airline publishes a new expected time (15+ minutes late), the delay plan appears, so the traveller hears about it when the delay is announced, not at the gate. Plans use the time actually left before boarding (expected departure − 30 min − now, Delhi time): a long delay with little time left gets food, not a lounge. If boarding has started or the flight has left, it says so and stops watching. Each check is one or two AirLabs calls, so mind your plan's monthly limit.

Live mode needs a flight-data key: **`AVIATIONSTACK_API_KEY`** (aviationstack.com, free plan of 100 requests a month; the page then re-checks every 15 minutes) or **`AIRLABS_API_KEY`** (airlabs.co; used first if both are set; re-checks every 5 minutes). If a flight isn't delayed by 15 minutes or more, the app shows its real status and makes no plan.

## The Delhi data

`data/Delhi_Airport_Data_Sheet.xlsx` (and `data/delhi-airport.json`, used by `lib/delhi-data.mjs`), collected on 13 Dec 2026:

- **57 food outlets** across T1, T2 and T3 from Delhi Airport's official dining directory, with where they are.
- **116 menu items with real prices** from 23 outlet pages on newdelhiairport.in. The agent uses the 18 outlets that serve departing passengers and have a menu.
- **12 lounges** with location, hours, access and walk-in price (Encalm Lounge ₹2,550 for 2 hours in T1, T2 and T3 domestic; ₹4,150 T3 international; Privé, Xenia, Air India and Centurion lounges listed as not sold where they are members-only).
- **Demo / estimated** (nothing official exists): lounge spaces left, prep times, walking minutes to gates, the 10% Gold discount and points.

## AI plans, rules guard

| | What it decides |
|---|---|
| **AI planner** (Gemini, tool calling) | Which agents to consult, which options go in the plan, how to explain it |
| **Guardrails** (code) | Prices, points and times always come from the tools. Lounge must have space and sell entry. Food must be on that outlet's real menu, veg if the traveller is veg, in the traveller's terminal and side, and ready in time. Cab, escort and reminder times are worked out from the flight times. Any number in the AI's summary that isn't in the plan is removed. Nothing is booked without approval |
| **Rules planner** | Used when no AI key is set, or if the AI fails or times out. Same guardrails |

## What's inside

| Part | File | What it does |
|---|---|---|
| MCP server | `lib/mcp-server.mjs` | 14 tools: flight status (saved or live AirLabs), lounges, food, Time to Gate, reminders, Meet & Assist, cab, points, bookings |
| Delhi data | `lib/delhi-data.mjs`, `data/` | Outlets, menus, lounges (see above) |
| Session data | `lib/store.mjs` | Saved trip, live trip, bookings; demo values and estimates |
| Agents | `lib/specialists.mjs`, `lib/planner.mjs` | Lounge, Food, Gate, Assist and Cab agents; AI planner, rules planner, guardrails |
| App flow | `lib/app.mjs` | Saved delay, live lookup, approve / not now / talk to a person |
| APIs | `api/agent.js`, `api/mcp.js` | `POST /api/agent` for the page; `POST /api/mcp`, a public MCP endpoint any MCP client can use |
| Web page | `index.html` | Phone-style app screen, the two modes, live reasoning trace |
| Tests | `tests/run.mjs` | 61 checks, including a scripted fake AI and mocked AirLabs responses |

## Run it on your computer

Needs Node 18 or newer.

```bash
npm install
npm test        # 61 checks, should all pass
npm run dev     # open http://localhost:3000
```

To try live mode locally: copy `.env.example` to `.env`, put your key after `AIRLABS_API_KEY=`, then `npm run dev`. The terminal says whether it found the key. (This works on Windows, Mac and Linux.)

## Deploy to Vercel

1. Put this folder in a GitHub repo (`.gitignore` already leaves out `node_modules` and `.env`).
2. On vercel.com: **Add New → Project**, import the repo. Framework preset: **Other**. No build command.
3. Under **Settings → Environment Variables**, add `AVIATIONSTACK_API_KEY` or `AIRLABS_API_KEY` (live mode) and `GEMINI_API_KEY` (AI planner). See `.env.example`.
4. Deploy. The page is at your Vercel URL, the MCP endpoint at `https://<your-url>/api/mcp`.

The badge at the top right shows which planner made the plan: **AI (Gemini) + guardrails** or **rules**.

## Good to know
- **Live AirLabs and live Gemini are untested here** (no network access from where this was built). The tests use mocked AirLabs responses in the documented format and a scripted fake AI. Check once with your keys after deploying.
- **How live lookup works:** it asks AirLabs' live flight data first, then today's Delhi departures schedule (which also has estimated times), so a flight that hasn't taken off yet is still found.
- **AirLabs plan limits:** on some plans, terminal, gate or delay fields may be empty. The app then asks for the terminal, works the delay out from the estimated time if there is one, and shows "Gate: not yet".
- **Prices and outlets change.** The data sheet says where each value came from and what is an estimate.
- **Sessions:** serverless functions keep no memory, so the browser sends the trip back each time. "Reset" starts over.
