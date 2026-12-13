// Optional Gemini layer. The AI only UNDERSTANDS the message and POLISHES wording.
// It never decides actions or confirms bookings: rules in agents.mjs do that.
// With no GEMINI_API_KEY, keyword rules are used instead, so the app always works.

const MODELS = ["gemini-2.5-flash-lite", "gemini-2.5-flash"];
const INTENTS = ["delay_help", "yes", "no", "other_options", "lounge", "food", "cab", "order_items", "bookings", "human", "other"];

async function gemini(prompt, { json = false } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(7000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0, ...(json ? { responseMimeType: "application/json" } : {}) },
        }),
      });
      if (!r.ok) continue;
      const j = await r.json();
      const text = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") ?? "";
      if (text) return { text, model };
    } catch { /* try the next model */ }
  }
  return null;
}

// ---------- understanding ----------
const FRUSTRATION = /\b(useless|ridiculous|angry|worst|pathetic|stupid|fed up|human|agent|person|manager|complain)\b/i;

export function ruleIntent(text, pendingType) {
  const t = text.toLowerCase().trim();
  if (FRUSTRATION.test(t)) return "human";
  if (/^(yes|yeah|yep|sure|ok|okay|haan|han|ha|confirm|go ahead|book it|do it|please do)\b/.test(t)) return "yes";
  if (/^(no|nope|nah|nahi|not now|no thanks|cancel)\b/.test(t)) return "no";
  if (/other option|something else|what else|options/.test(t)) return "other_options";
  if (/booking|my orders|what did i book|reservations/.test(t)) return "bookings";
  if (/\bcab|taxi|pickup|ride\b/.test(t)) return "cab";
  if (/lounge/.test(t)) return "lounge";
  if (pendingType === "food_choose") return "order_items";
  if (/food|eat|hungry|order|snack|chai|coffee|meal/.test(t)) return "food";
  if (/delay|late|flight|stuck|waiting/.test(t)) return "delay_help";
  return "other";
}

export async function understand(text, pendingType) {
  const fallback = { intent: ruleIntent(text, pendingType), via: "rules" };
  if (fallback.intent === "human") return fallback; // safety: never let the model talk us out of a handoff
  const res = await gemini(
    `You classify one message from an airport traveller talking to a travel assistant.
Return JSON only: {"intent": one of ${JSON.stringify(INTENTS)}}.
"yes"/"no" = answering a question the assistant just asked. "order_items" = naming food items to order.
"human" = upset or asking for a person. The assistant is currently waiting for: ${pendingType || "nothing"}.
Message: ${JSON.stringify(text)}`, { json: true });
  if (!res) return fallback;
  try {
    const intent = JSON.parse(res.text).intent;
    return INTENTS.includes(intent) ? { intent, via: res.model } : fallback;
  } catch { return fallback; }
}

// ---------- wording, with a number guard ----------
const numbers = (s) => (s.match(/\d+(?:[.,:]\d+)*/g) || []).sort().join("|");

export async function polish(draft) {
  const res = await gemini(
    `Rewrite this message from an airport assistant to sound warm and natural, in 1-3 short sentences.
Keep every number, price, time, gate and booking reference exactly as written. Do not add offers or facts.
Message: ${draft}`);
  if (!res) return { text: draft, via: "template" };
  const text = res.text.trim();
  // Number guard: if the AI changed or dropped any number, use the original wording.
  return numbers(text) === numbers(draft) ? { text, via: res.model } : { text: draft, via: "template (number guard)" };
}
