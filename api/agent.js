// POST /api/agent  { message?, event?, state? }  →  { reply, quick, trace, state, ... }
import { handleTurn } from "../lib/agents.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.statusCode = 405; res.setHeader("Allow", "POST"); return res.end("Method Not Allowed"); }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    if (JSON.stringify(body).length > 50_000) { res.statusCode = 413; return res.end("Too large"); }
    const out = await handleTurn({ message: body.message, event: body.event, state: body.state });
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(out));
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Something went wrong. Please try again." }));
  }
}
