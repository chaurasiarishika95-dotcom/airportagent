// Local server that behaves like Vercel: serves index.html and the /api functions.
// Run: npm run dev   then open http://localhost:3000
import http from "node:http";
import { readFile } from "node:fs/promises";
import agent from "./api/agent.js";
import mcp from "./api/mcp.js";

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
}).listen(PORT, () => console.log(`Airport agent running at http://localhost:${PORT}`));
