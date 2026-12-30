// Verification suite for standalone kids' Calorie Counter (calories.html + netlify/functions/calories.mjs).
// Runs in-process against a fake Gemini server matching Google AI Studio's real request/response shapes.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

let pass = 0, fail = 0;
const ok = (cond, name) => {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ FAIL " + name); }
};

const SECRET = "testsecret";
const geminiReqs = [];
let nextGeminiStatus = 200;
let nextGeminiBody = null;

const readBody = (req) => new Promise((resolve) => {
  let b = "";
  req.on("data", (c) => b += c);
  req.on("end", () => resolve(b));
});

const geminiSrv = http.createServer(async (req, res) => {
  const raw = await readBody(req);
  let json = null;
  try { json = JSON.parse(raw); } catch {}
  geminiReqs.push({ url: req.url, method: req.method, headers: req.headers, body: json });
  res.writeHead(nextGeminiStatus, { "content-type": "application/json" });
  res.end(typeof nextGeminiBody === "string" ? nextGeminiBody : JSON.stringify(nextGeminiBody));
});
await new Promise((r) => geminiSrv.listen(0, "127.0.0.1", r));

process.env.BUCKY_NOTIFY_SECRET = SECRET;
process.env.GEMINI_API_KEY = "fake-gemini-key";
process.env.GEMINI_BASE_URL = `http://127.0.0.1:${geminiSrv.address().port}`;
delete process.env.GEMINI_CALORIES_MODEL;

const handler = (await import(new URL("../netlify/functions/calories.mjs", import.meta.url).href)).default;

async function call(body, { method = "POST", origin = "https://amenfarms.netlify.app", rawBody = null } = {}) {
  const req = new Request("http://localhost/.netlify/functions/calories", {
    method,
    headers: { "content-type": "application/json", origin },
    body: method === "POST" ? (rawBody !== null ? rawBody : JSON.stringify({ secret: SECRET, ...body })) : undefined,
  });
  const resp = await handler(req);
  const text = await resp.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: resp.status, headers: resp.headers, text, json };
}

const lastGem = () => geminiReqs[geminiReqs.length - 1];
const geminiReply = (text, extraParts = []) => ({
  candidates: [{
    content: {
      role: "model",
      parts: [...extraParts, { text }],
    },
  }],
});

console.log("— Gemini happy path —");
{
  nextGeminiStatus = 200;
  nextGeminiBody = geminiReply(JSON.stringify({
    name: "Cheese Pizza & Apple",
    total: 665,
    items: [
      { n: "2 slices cheese pizza", c: 570 },
      { n: "apple", c: 95 },
    ],
  }));
  const r = await call({ text: "2 slices cheese pizza and an apple" });
  const g = lastGem();
  ok(r.status === 200 && r.json && r.json.ok === true, "returns 200 ok:true");
  ok(r.json.name === "Cheese Pizza & Apple" && r.json.total === 665, "name and total pass through");
  ok(Array.isArray(r.json.items) && r.json.items.length === 2, "per-item breakdown has 2 items");
  ok(r.json.items[0].n === "2 slices cheese pizza" && r.json.items[0].c === 570, "first item matches");
  ok(r.json.items[1].n === "apple" && r.json.items[1].c === 95, "second item matches");
  ok(g.url === "/v1beta/models/gemini-3.5-flash-lite:generateContent", "calls gemini-3.5-flash-lite generateContent");
  ok(g.headers["x-goog-api-key"] === "fake-gemini-key", "sends GEMINI_API_KEY in x-goog-api-key header");
  ok(g.body.generationConfig.responseMimeType === "application/json", "requests JSON responseMimeType");
  ok(g.body.generationConfig.thinkingConfig === undefined, "omits thinkingConfig for gemini-3.5-flash-lite compatibility");
  ok(String(g.body.systemInstruction.parts[0].text).includes("STRICT JSON"), "systemInstruction sent");
  ok(g.body.contents[0].parts[0].text === "2 slices cheese pizza and an apple", "user text sent cleanly");
}

console.log("— model override & thought-part filtering —");
{
  process.env.GEMINI_CALORIES_MODEL = "gemini-2.5-flash-lite";
  nextGeminiStatus = 200;
  nextGeminiBody = geminiReply(
    "```json\n" + JSON.stringify({ name: "Banana", total: 105, items: [] }) + "\n```",
    [{ thought: true, text: "thinking about bananas" }],
  );
  const r = await call({ text: "banana" });
  ok(lastGem().url === "/v1beta/models/gemini-2.5-flash-lite:generateContent", "GEMINI_CALORIES_MODEL override honored");
  ok(r.status === 200 && r.json.ok === true && r.json.total === 105, "skips thought part and strips code fences");
  ok(r.json.items.length === 1 && r.json.items[0].n === "Banana" && r.json.items[0].c === 105, "empty items falls back to single item");
  delete process.env.GEMINI_CALORIES_MODEL;
}

console.log("— defensive parsing & upstream errors —");
{
  nextGeminiStatus = 200;
  nextGeminiBody = geminiReply(JSON.stringify({ error: "not food" }));
  const r = await call({ text: "my soccer cleats" });
  ok(r.status === 200 && r.json.ok === false && /food/i.test(r.json.message), "not-food returns gentle ok:false");
}
{
  nextGeminiStatus = 200;
  nextGeminiBody = geminiReply("Probably about 300 calories.");
  const r = await call({ text: "pancakes" });
  ok(r.status === 502, "prose reply (no JSON) returns 502");
}
{
  nextGeminiStatus = 200;
  nextGeminiBody = geminiReply(JSON.stringify({ name: "Bad", total: -10 }));
  const r = await call({ text: "pancakes" });
  ok(r.status === 502, "negative total returns 502");
}
{
  nextGeminiStatus = 429;
  nextGeminiBody = { error: { code: 429, message: "quota exceeded" } };
  const r = await call({ text: "pancakes" });
  ok(r.status === 502, "Gemini HTTP 429 returns 502");
}
{
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const r = await call({ text: "apple" });
  ok(r.status === 500 && /GEMINI_API_KEY/.test(r.json.error), "missing GEMINI_API_KEY returns 500");
  process.env.GEMINI_API_KEY = savedKey;
}

console.log("— input validation, CORS & auth —");
{
  const rOpt = await call({}, { method: "OPTIONS" });
  ok(rOpt.status === 204 && rOpt.headers.get("access-control-allow-origin") === "https://amenfarms.netlify.app", "OPTIONS preflight returns 204 with CORS");
  const rGet = await call({}, { method: "GET" });
  ok(rGet.status === 405, "GET returns 405");
  const rBadJson = await call({}, { rawBody: "{not json" });
  ok(rBadJson.status === 400, "invalid JSON returns 400");
  const rEmpty = await call({ text: "   " });
  ok(rEmpty.status === 400, "empty text returns 400");
  const rWrong = await call({ secret: "WRONG", text: "apple" });
  ok(rWrong.status === 401, "wrong secret returns 401");

  nextGeminiStatus = 200;
  nextGeminiBody = geminiReply(JSON.stringify({ name: "Long Meal", total: 200, items: [{ n: "snack", c: 200 }] }));
  await call({ text: "x".repeat(1200) });
  ok(lastGem().body.contents[0].parts[0].text.length === 500, "over-long text truncated to 500 chars");
}

console.log("— calories.html static hygiene —");
{
  const html = fs.readFileSync(path.join(repoRoot, "calories.html"), "utf8");
  ok(!/<link[^>]+rel=["']manifest["']/i.test(html), "deliberately omits manifest link for standalone home-screen shortcut");
  ok(/\[hidden\]\s*\{\s*display:\s*none/i.test(html), "has explicit [hidden]{display:none} rule");
  ok(html.includes("/.netlify/functions/calories"), "calls standalone /.netlify/functions/calories endpoint");
  ok(!html.includes("/.netlify/functions/farmgpt"), "does not call farmgpt");
  ok(!/gstatic\.com\/firebasejs|initializeApp|getFirestore/i.test(html), "has no Firebase/Firestore dependency");
  ok(!/\p{Extended_Pictographic}/u.test(html), "carries no emoji in app chrome");
}

console.log(`\n${pass}/${pass + fail} checks passed`);
geminiSrv.close();
process.exit(fail ? 1 : 0);
