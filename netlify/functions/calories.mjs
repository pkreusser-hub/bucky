// Standalone Gemini calorie-estimator endpoint for calories.html (kids' quick calorie counter).
// POST JSON { secret, text } -> { ok: true, name, total, items: [{ n, c }] }
//                            or { ok: false, message } when input is not food/drink.
//
// Env vars:
//   BUCKY_NOTIFY_SECRET  - shared family passphrase (same as farmgpt.mjs / notify.mjs)
//   GEMINI_API_KEY       - Google AI Studio API key
//   GEMINI_CALORIES_MODEL - optional model override (default: gemini-3.5-flash-lite)
//   GEMINI_BASE_URL      - optional base URL override for local/unit tests

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const ALLOWED_ORIGINS = new Set([
  "https://amenfarms.netlify.app",
  "https://goatfantasyleague.com",
  "https://www.goatfantasyleague.com",
  "http://localhost:8080",
  "http://localhost:3000",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:3000",
]);

const CALORIE_SYSTEM = `You are a friendly nutrition assistant estimating calories for a quick food checker used by kids and parents.
The user message is one or more food or drink items — possibly with quantities, brands, or restaurant names.
- Use stated quantities when given; otherwise assume a typical serving (standard restaurant/brand serving if named, typical home serving otherwise).
- Reply with STRICT JSON only — no prose, no markdown fences:
  {"name":"Short Meal Label","total":415,"items":[{"n":"turkey sandwich","c":320},{"n":"apple","c":95}]}
- "name": short title-style label for what was entered, at most 40 characters.
- "items": 1 to 12 per-item calorie estimates; "n" is a short readable item name (include quantity if stated, e.g. "2 slices pepperoni pizza"), and "c" is calories rounded to the nearest 5.
- Component calories in "items" must sum to "total".
- If the input does not describe food or drink at all, reply with exactly {"error":"not food"}.`;

function corsHeaders(origin) {
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://amenfarms.netlify.app";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
}

function jsonResponse(status, obj, headers) {
  return new Response(JSON.stringify(obj), { status, headers });
}

export function parseCalorieJSON(text) {
  if (!text) return null;
  let s = String(text).trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    const obj = JSON.parse(s.slice(start, end + 1));
    if (!obj || typeof obj !== "object") return null;
    if (obj.error) return { notFood: true };
    const total = Math.round(Number(obj.total));
    if (!Number.isFinite(total) || total < 0 || total > 20000) return null;
    const rawItems = Array.isArray(obj.items) ? obj.items : [];
    const items = rawItems
      .map((it) => ({
        n: String(it && it.n || "").replace(/\s+/g, " ").trim().slice(0, 80),
        c: Math.round(Number(it && it.c)),
      }))
      .filter((it) => it.n && Number.isFinite(it.c) && it.c >= 0 && it.c <= 20000)
      .slice(0, 12);
    const name = String(obj.name || "").replace(/\s+/g, " ").trim().slice(0, 60)
      || (items.length === 1 ? items[0].n : "Food");
    if (!items.length) items.push({ n: name, c: total });
    return { name, total, items };
  } catch {
    return null;
  }
}

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .filter((p) => p && typeof p.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("\n")
    .trim();
}

async function callGeminiCalories(text) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { ok: false, status: 500, error: "Server misconfigured: GEMINI_API_KEY is not set" };

  const model = process.env.GEMINI_CALORIES_MODEL || DEFAULT_MODEL;
  const base = (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com").replace(/\/+$/, "");
  const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const payload = {
    systemInstruction: { parts: [{ text: CALORIE_SYSTEM }] },
    contents: [{ role: "user", parts: [{ text }] }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 600,
      responseMimeType: "application/json",
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  let resp;
  try {
    resp = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return { ok: false, status: 502, error: "Couldn't reach Gemini right now — try again" };
  }

  let data = null;
  try { data = await resp.json(); } catch {}
  if (!resp.ok) {
    const upstreamMsg = String(data?.error?.message || "").slice(0, 200);
    console.error("Gemini calories upstream error:", resp.status, upstreamMsg);
    return {
      ok: false,
      status: 502,
      error: "The calorie estimator isn't reachable right now",
      upstreamStatus: resp.status,
      upstreamError: upstreamMsg || undefined,
    };
  }

  const replyText = extractGeminiText(data);
  const parsed = parseCalorieJSON(replyText);
  if (!parsed) {
    return { ok: false, status: 502, error: "Couldn't read that estimate — try rewording it" };
  }
  return { ok: true, parsed };
}

export default async (req) => {
  const headers = corsHeaders(req.headers.get("origin") || "");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return jsonResponse(405, { error: "POST only" }, headers);

  const familySecret = process.env.BUCKY_NOTIFY_SECRET;
  if (!familySecret) {
    return jsonResponse(500, { error: "Server misconfigured: BUCKY_NOTIFY_SECRET is not set" }, headers);
  }

  let body;
  try { body = await req.json(); } catch {
    return jsonResponse(400, { error: "Invalid JSON" }, headers);
  }

  if (!body || body.secret !== familySecret) {
    return jsonResponse(401, { error: "Wrong family password" }, headers);
  }

  const text = String(body.text || "").replace(/\s+/g, " ").trim().slice(0, 500);
  if (!text) return jsonResponse(400, { error: "Type a food or drink first" }, headers);

  const result = await callGeminiCalories(text);
  if (!result.ok) {
    const errBody = { error: result.error };
    if (result.upstreamStatus) errBody.upstreamStatus = result.upstreamStatus;
    if (result.upstreamError) errBody.upstreamError = result.upstreamError;
    return jsonResponse(result.status, errBody, headers);
  }

  const { parsed } = result;
  if (parsed.notFood) {
    return jsonResponse(200, {
      ok: false,
      message: "That didn't look like a food or drink — try naming what you're eating.",
    }, headers);
  }

  return jsonResponse(200, {
    ok: true,
    name: parsed.name,
    total: parsed.total,
    items: parsed.items,
  }, headers);
};
