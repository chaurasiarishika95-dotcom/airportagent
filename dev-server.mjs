// Local server that behaves like Vercel: serves index.html and the /api functions.
// Run: npm run dev   then open http://localhost:3000
import http from "node:http";
import { readFile } from "node:fs/promises";
import agent from "./api/agent.js";
import mcp from "./api/mcp.js";

// Read .env and .env.local from this folder (no extra package needed). Keys already set in the shell win.
for (const name of [".env", ".env.local"]) {
  try {
    const text = await readFile(new URL(`./${name}`, import.meta.url), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
      if (!m || line.trim().startsWith("#")) continue;
      const value = m[2].replace(/^(['"])(.*)\1$/, "$2");
      if (value && process.env[m[1]] === undefined) process.env[m[1]] = value;
    }
  } catch { /* no such file */ }
}
const PORT = Number(process.env.PORT) || 3000;

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === "/api/agent" || url.pathname === "/api/mcp") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    try { req.body = raw ? JSON.parse(raw) : undefined; } catch { req.body = raw; }
    return (url.pathname === "/api/agent" ? agent : mcp)(req, res);
  }
  if (url.pathname === "/" || url.pathname === "/index.html") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(await readFile(new URL("./index.html", import.meta.url)));
  }
  res.statusCode = 404; res.end("Not found");
}).listen(PORT, () => {
  console.log(`Airport agent running at http://localhost:${PORT}`);
  const flightKey = process.env.AIRLABS_API_KEY ? "AirLabs" : process.env.AVIATIONSTACK_API_KEY ? "AviationStack" : null;
  console.log(`Flight data key (live mode): ${flightKey ?? "NOT found: add AVIATIONSTACK_API_KEY (or AIRLABS_API_KEY) to .env and restart"}`);
  console.log(`Gemini key (AI planner): ${process.env.GEMINI_API_KEY ? "found" : "not set: rules planner will be used"}`);
});
