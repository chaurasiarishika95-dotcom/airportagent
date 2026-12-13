# Airport Delay Agent (prototype)

When a flight is delayed, an **orchestrator agent** checks the flight and the traveller, then hands off to a
**Lounge**, **Food** or **Cab** agent. Every action is an **MCP tool call**, shown live in a trace panel.
Nothing is booked until the traveller says yes to a specific offer.

**All data is sample data**, shaped like an airport companion app. Nothing is a real booking or real company data.

## What's inside

| Part | File | What it does |
|---|---|---|
| MCP server | `lib/mcp-server.mjs` | 10 tools (flight status, lounges, food to gate, cab, points, bookings) |
| Sample data | `lib/store.mjs` | Traveller, flights, lounges, outlets, cab. Clearly labelled "sample" |
| Agents | `lib/agents.mjs` | Orchestrator + Lounge, Food, Cab agents. Each may call only its own tools |
| AI layer (optional) | `lib/llm.mjs` | Gemini understands messages and polishes wording, with a number guard. Never decides actions |
| Agent API | `api/agent.js` | `POST /api/agent`, used by the web page |
| Public MCP endpoint | `api/mcp.js` | `POST /api/mcp`: any MCP client can list and call the 10 tools |
| Web page | `index.html` | Chat, voice input (Chrome/Edge), demo buttons, live trace |
| Tests | `tests/run.mjs` | 28 scenario and guardrail checks |

### The rules (starting values, to test)
- Delay of 90 min or more → Lounge agent offers a lounge with space (tier price and points shown)
- Delay of 25–89 min → Food agent offers outlets that reach the gate in time (veg preference respected)
- Under 25 min → no offer
- Arrival delay with a cab booked → Cab agent offers to move the pickup
- Upset traveller or a request for a person → handoff to a human (simulated)
- Booking tools refuse unless `userConfirmed=true`, which is only set when the traveller says yes to the pending offer

## Run it on your computer

Needs Node 18 or newer.

```bash
npm install
npm test        # 28 checks, should all pass
npm run dev     # open http://localhost:3000
```

## Deploy to Vercel

1. Put this folder in a GitHub repo (the `.gitignore` already leaves out `node_modules` and `.env`).
2. On vercel.com: **Add New → Project**, import the repo. Framework preset: **Other**. No build command needed.
3. Optional: under **Settings → Environment Variables**, add `GEMINI_API_KEY` and/or `AIRLABS_API_KEY` (see `.env.example`).
   Without them, the app works in rules mode with sample flight data.
4. Deploy. The page is at your Vercel URL, and the MCP endpoint at `https://<your-url>/api/mcp`.

Or with the Vercel CLI: `npm i -g vercel`, then `vercel` in this folder.

### Try the public MCP endpoint
With the MCP Inspector: `npx @modelcontextprotocol/inspector`, choose **Streamable HTTP**, and enter
`https://<your-url>/api/mcp`. You'll see the 10 tools and can call them. Each request uses a fresh copy of the
sample data, so bookings made there don't persist.

## Good to know
- **Sessions:** serverless functions don't keep memory, so the browser sends the session's sample data back each turn.
  "Reset" starts over.
- **Live flight data is untested here.** The AirLabs field names come from their docs. If a lookup fails, the tool
  falls back to sample data automatically. Check it once with your key.
- **Voice:** uses the browser's own speech recognition and speech output (best in Chrome or Edge).

## How to describe it
> "Agents talk to every service through MCP. Flight status can run on live data; lounge, food and cab tools use
> sample data shaped like a real airport app, so connecting real systems means changing what's inside each tool,
> not the agents."
