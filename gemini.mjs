// Minimal Gemini client for function calling. Returns null when no key is set, so callers fall back to rules.
// Tests pass their own `llm` function instead, so the agent loop can be tested without a network.
const MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];

export function geminiFromEnv() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  return async (body) => {
    let lastErr;
    for (const model of MODELS) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) { lastErr = new Error(`${model} HTTP ${r.status}`); continue; }
        const j = await r.json();
        const content = j?.candidates?.[0]?.content;
        if (content?.parts?.length) return { content, model };
        lastErr = new Error(`${model} returned no content`);
      } catch (e) { lastErr = e; }
    }
    throw lastErr ?? new Error("Gemini unavailable");
  };
}
