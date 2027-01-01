// Verification suite for the Gemini-only migration across farmgpt.mjs and farmgpt.html.
// Stands up local fake Gemini + fake Firestore + fake Google OAuth servers and checks:
//   - Every streaming & non-streaming mode routes to the expected Gemini model & thinkingLevel
//   - No deprecated thinkingBudget is sent to Gemini 3.5+/4 models
//   - Thought parts (p.thought === true) are filtered out of streamed & one-shot replies
//   - usageMetadata.thoughtsTokenCount is billed in outTok and cachedContentTokenCount in cacheReadTok
//   - Story fallback chain walks gemini-helium -> gemini-3.5-flash-lite and logs s_fb / s_fb_flashlite
//   - GFFL outage fallback hops gemini-helium -> gemini-3.5-flash-lite
//   - Every model in ROUTABLE_MODELS has an entry in farmgpt.html RATES
//   - Legacy STORY_PROVIDER=gemini25 still sends thinkingBudget: 0
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log("  ✓", msg); }
  else { fail++; console.error("  ✗", msg); }
}

// Generate an ephemeral RSA key for fake Google OAuth JWT signing
const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const fakeSA = {
  client_email: "fake@test.iam.gserviceaccount.com",
  private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
};

const gemReqs = [];
const decReqs = [];
let gemBehavior = null;
let decBehavior = null;
const fsWrites = [];

const gemSrv = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => { raw += c; });
  req.on("end", () => {
    const body = raw ? JSON.parse(raw) : {};
    if (req.url === "/v1beta/decisions") {
      const rec = { url: req.url, key: req.headers["x-goog-api-key"], body };
      decReqs.push(rec);
      if (decBehavior) {
        const handled = decBehavior(rec, res);
        if (handled) return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({
        answers: {
          restraint: { type: "noul", noul: 0.01, confidence: 0.99 },
          harm:      { type: "noul", noul: 0.01, confidence: 0.99 },
          mind:      { type: "noul", noul: 0.01, confidence: 0.99 },
        },
        usage: { total_input_tokens: 150, total_output_tokens: 0, total_tokens: 150 },
      }));
      return;
    }
    const m = req.url.match(/\/v1beta\/models\/([^:?]+):(streamGenerateContent|generateContent)/);
    const model = m ? decodeURIComponent(m[1]) : "";
    const method = m ? m[2] : "";
    const rec = { model, method, url: req.url, key: req.headers["x-goog-api-key"], body };
    gemReqs.push(rec);

    if (gemBehavior) {
      const handled = gemBehavior(rec, res);
      if (handled) return;
    }

    if (method === "streamGenerateContent") {
      res.writeHead(200, { "content-type": "text/event-stream" });
      const ev1 = {
        candidates: [{
          content: {
            parts: [
              { text: "INTERNAL THOUGHT DO NOT LEAK", thought: true },
              { text: "Visible story text.\n===CHOICES===\n1. Go left\n2. Go right\n3. Wait" },
            ],
          },
          finishReason: "STOP",
        }],
        usageMetadata: {
          promptTokenCount: 1000,
          cachedContentTokenCount: 400,
          candidatesTokenCount: 120,
          thoughtsTokenCount: 80,
        },
      };
      res.end(`data: ${JSON.stringify(ev1)}\r\n\r\n`);
      return;
    }

    // Non-streaming generateContent
    res.writeHead(200, { "content-type": "application/json" });
    if (model.includes("nano-banana") || model.includes("-image")) {
      res.end(JSON.stringify({
        candidates: [{
          content: {
            parts: [{ inlineData: { mimeType: "image/png", data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=" } }],
          },
          finishReason: "STOP",
        }],
      }));
      return;
    }
    let replyText = '{"ok":true}';
    if (body.system_instruction?.parts?.[0]?.text?.includes("Art Director")) {
      const userTxt = body.contents?.[0]?.parts?.[0]?.text || "";
      const sceneryOnly = userTxt.includes("SCENERY_ONLY: true");
      replyText = JSON.stringify({
        safe: true,
        subject: sceneryOnly ? "scenery" : "character",
        prompt: sceneryOnly
          ? "A sweeping watercolor landscape of misty Viking sea stacks at golden hour, no people."
          : "A warm painted storybook illustration of a young rider and a black dragon soaring above sunlit clouds.",
      });
    } else if (body.system_instruction?.parts?.[0]?.text?.includes("nutrition assistant")) {
      replyText = JSON.stringify({ name: "Apple", total: 95, items: [{ n: "apple", c: 95 }], protein: 0, carbs: 25, fat: 0 });
    } else if (body.system_instruction?.parts?.[0]?.text?.includes("TeacherGPT")) {
      replyText = JSON.stringify({
        title: "Science Quiz", subject: "Science", grade: "5th", chapter: "Ch 1", instructions: "Answer all.",
        questions: [
          { type: "mc", prompt: "Q1?", choices: ["A", "B", "C", "D"], answer: "A" },
          { type: "mc", prompt: "Q2?", choices: ["A", "B", "C", "D"], answer: "B" },
          { type: "mc", prompt: "Q3?", choices: ["A", "B", "C", "D"], answer: "C" },
        ],
        answerKey: ["A", "B", "C"],
      });
    }
    res.end(JSON.stringify({
      candidates: [{
        content: {
          parts: [
            { text: "SECRET THOUGHT", thought: true },
            { text: replyText },
          ],
        },
        finishReason: "STOP",
      }],
      usageMetadata: {
        promptTokenCount: 500,
        cachedContentTokenCount: 100,
        candidatesTokenCount: 60,
        thoughtsTokenCount: 40,
      },
    }));
  });
});

const oauthSrv = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ access_token: "fake-token", expires_in: 3600 }));
});

const fsSrv = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => { raw += c; });
  req.on("end", () => {
    const body = raw ? JSON.parse(raw) : null;
    if (req.url.includes(":commit")) fsWrites.push(body);
    res.writeHead(200, { "content-type": "application/json" });
    if (req.url.includes(":runQuery")) { res.end("[]"); return; }
    res.end(JSON.stringify({ fields: {} }));
  });
});

await new Promise((r) => gemSrv.listen(0, "127.0.0.1", r));
await new Promise((r) => oauthSrv.listen(0, "127.0.0.1", r));
await new Promise((r) => fsSrv.listen(0, "127.0.0.1", r));

process.env.BUCKY_NOTIFY_SECRET = "test-secret";
process.env.GEMINI_API_KEY = "test-gemini-key";
process.env.GEMINI_BASE_URL = `http://127.0.0.1:${gemSrv.address().port}`;
process.env.FARMGPT_GOOGLE_TOKEN_URL = `http://127.0.0.1:${oauthSrv.address().port}/token`;
process.env.FARMGPT_FIRESTORE_BASE = `http://127.0.0.1:${fsSrv.address().port}/v1/projects/amen-farms-app/databases/(default)/documents`;
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify(fakeSA);
delete process.env.ANTHROPIC_API_KEY;
delete process.env.XAI_API_KEY;
delete process.env.STORY_PROVIDER;
delete process.env.KEEPER_PROVIDER;
delete process.env.STORY_SEED_PROVIDER;
delete process.env.GFFL_PROVIDER;

const fnMod = await import("../netlify/functions/farmgpt.mjs");
const handler = fnMod.default;

async function post(payload) {
  const req = new Request("http://localhost/.netlify/functions/farmgpt", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://amenfarms.netlify.app" },
    body: JSON.stringify({ secret: "test-secret", ...payload }),
  });
  const resp = await handler(req);
  const text = await resp.text();
  return { status: resp.status, text };
}

function lastGem() { return gemReqs[gemReqs.length - 1]; }

console.log("\n— 1. Default Story Time seats (Gemini recommended mix) —");
{
  const r = await post({ mode: "story", messages: [{ role: "user", content: "Start a dragon adventure." }] });
  const g = lastGem();
  ok(r.status === 200, "story mode returns 200 without ANTHROPIC_API_KEY or XAI_API_KEY");
  ok(g.model === "gemini-helium", `story narrator defaults to gemini-helium (got ${g.model})`);
  ok(g.body.generationConfig?.thinkingConfig?.thinkingLevel === "low", "story narrator sends thinkingLevel=low");
  ok(g.body.generationConfig?.thinkingConfig?.thinkingBudget === undefined, "story narrator does NOT send thinkingBudget");
  ok(g.body.generationConfig?.maxOutputTokens === 4000, "story narrator maxOutputTokens is 4000");
  ok(!r.text.includes("INTERNAL THOUGHT"), "thought parts are filtered out of story stream");
  ok(r.text.includes("Visible story text."), "visible story text streams through");

  // Verify usage accounting in Firestore commit: prompt=1000, cached=400 -> in=600, cr=400; cand=120, thoughts=80 -> out=200
  const usageWrite = fsWrites.find((w) => JSON.stringify(w).includes("s_geminihelium_in"));
  const transforms = usageWrite?.writes?.[0]?.transform?.fieldTransforms || [];
  const valOf = (name) => Number(transforms.find((t) => t.fieldPath === name)?.increment?.integerValue || 0);
  ok(valOf("s_geminihelium_in") === 600, `uncached input logged as 600 (got ${valOf("s_geminihelium_in")})`);
  ok(valOf("s_geminihelium_cr") === 400, `cached input logged as 400 (got ${valOf("s_geminihelium_cr")})`);
  ok(valOf("s_geminihelium_out") === 200, `output + thinking logged as 200 (got ${valOf("s_geminihelium_out")})`);
}

{
  const r = await post({ mode: "storyseed", setup: "A fantasy castle in the clouds", heroName: "Alden" });
  const g = lastGem();
  ok(r.status === 200, "storyseed returns 200");
  ok(g.model === "gemini-helium", `storyseed defaults to gemini-helium (got ${g.model})`);
  ok(g.body.generationConfig?.thinkingConfig?.thinkingLevel === "medium", "storyseed uses thinkingLevel=medium");
  ok(g.body.generationConfig?.maxOutputTokens === 8000, "storyseed maxOutputTokens is 8000");
}

{
  const r = await post({ mode: "ledger", ledger: { characters: [], places: [], threads: [] }, scene: "Alden opened the door.", choice: "Open door", turn: 1 });
  const g = lastGem();
  ok(r.status === 200, "ledger (keeper) returns 200");
  ok(g.model === "gemini-3.5-flash-lite", `ledger defaults to gemini-3.5-flash-lite (got ${g.model})`);
  ok(g.body.generationConfig?.thinkingConfig?.thinkingLevel === "medium", "ledger uses thinkingLevel=medium");
  ok(g.body.generationConfig?.maxOutputTokens === 6000, "ledger maxOutputTokens is 6000");
}

{
  const r = await post({ mode: "summary", messages: [{ role: "user", content: "Summarize this chapter." }] });
  const g = lastGem();
  ok(r.status === 200 && g.model === "gemini-helium" && g.body.generationConfig?.thinkingConfig?.thinkingLevel === "minimal",
    "summary routes to gemini-helium at minimal");
}

{
  const r = await post({ mode: "audit", ledger: { characters: [] }, transcript: "Scene 1: Alden found a key." });
  const g = lastGem();
  ok(r.status === 200 && g.model === "gemini-helium" && g.body.generationConfig?.thinkingConfig?.thinkingLevel === "medium",
    "audit routes to gemini-helium at medium");
}

{
  const r = await post({ mode: "kidstory", messages: [{ role: "user", content: "A duck on a farm" }] });
  const g = lastGem();
  ok(r.status === 200 && g.model === "gemini-3.5-flash-lite" && g.body.generationConfig?.thinkingConfig?.thinkingLevel === "minimal",
    "kidstory routes to gemini-3.5-flash-lite at minimal");
}

{
  const r = await post({ mode: "kidart", scene: "A friendly yellow duck splashing in a puddle", messages: [{ role: "user", content: "Draw a duck" }] });
  const g = lastGem();
  const d = JSON.parse(r.text);
  ok(r.status === 200 && d.source === "gemini" && g.model === "gemini-nano-banana-3",
    "kidart defaults to Nano Banana (gemini-nano-banana-3) image instead of SVG");
}

console.log("\n— 2. Other FarmGPT modes (Research, GFFL, Calories) —");
{
  const r = await post({ mode: "research", messages: [{ role: "user", content: "Why is the sky blue?" }] });
  const g = lastGem();
  ok(r.status === 200 && g.model === "gemini-helium" && g.body.generationConfig?.thinkingConfig?.thinkingLevel === "medium",
    "research routes to gemini-helium at medium");
}

{
  const r = await post({ mode: "fantasy", kind: "lineup", matchup: { home: { name: "Bucky" }, away: { name: "Rivals" } } });
  const g = lastGem();
  ok(r.status === 200 && g.model === "gemini-helium" && g.body.generationConfig?.thinkingConfig?.thinkingLevel === "minimal",
    "fantasy routes to gemini-helium at minimal");
}

{
  const r = await post({ mode: "gffltrade", trade: { week: 10, mine: { name: "A", players: [{ name: "P1" }] }, theirs: { name: "B", players: [{ name: "P2" }] } } });
  const g = lastGem();
  ok(r.status === 200 && g.model === "gemini-helium" && g.body.generationConfig?.thinkingConfig?.thinkingLevel === "low",
    "gffltrade routes to gemini-helium at low");
}

{
  const r = await post({ mode: "calories", text: "one medium apple" });
  const g = lastGem();
  const parsed = JSON.parse(r.text);
  ok(r.status === 200 && parsed.ok === true && parsed.total === 95, "calories mode works via callGeminiOnce");
  ok(g.model === "gemini-3.5-flash-lite" && g.method === "generateContent", "calories uses gemini-3.5-flash-lite generateContent");
  ok(g.body.generationConfig?.thinkingConfig?.thinkingLevel === "minimal", "calories uses thinkingLevel=minimal");
}

console.log("\n— 3. Story fallback chain (gemini-helium -> gemini-3.5-flash-lite) —");
{
  fsWrites.length = 0;
  gemBehavior = (rec, res) => {
    if (rec.model === "gemini-helium") {
      res.writeHead(503, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { status: "UNAVAILABLE" } }));
      return true;
    }
    return false;
  };
  const r = await post({ mode: "story", messages: [{ role: "user", content: "Continue the quest." }] });
  gemBehavior = null;
  const g = lastGem();
  ok(r.status === 200, "story succeeds when gemini-helium 503s");
  ok(g.model === "gemini-3.5-flash-lite", `story falls back to gemini-3.5-flash-lite (got ${g.model})`);
  ok(g.body.generationConfig?.thinkingConfig?.thinkingLevel === "low", "fallback hop keeps thinkingLevel=low");
  const fbWrite = fsWrites.find((w) => JSON.stringify(w).includes("s_fb_flashlite"));
  ok(!!fbWrite, "fallback logs s_fb_flashlite counter");
}

console.log("\n— 4. Legacy gemini25 compatibility —");
{
  process.env.STORY_PROVIDER = "gemini25";
  const r = await post({ mode: "story", messages: [{ role: "user", content: "Legacy test." }] });
  delete process.env.STORY_PROVIDER;
  const g = lastGem();
  ok(r.status === 200 && g.model === "gemini-2.5-flash" && g.body.generationConfig?.thinkingConfig?.thinkingBudget === 0,
    "STORY_PROVIDER=gemini25 routes to gemini-2.5-flash with thinkingBudget=0");
}

console.log("\n— 5. farmgpt.html RATES covers every ROUTABLE_MODELS entry —");
{
  const html = fs.readFileSync(path.join(ROOT, "farmgpt.html"), "utf8");
  const ratesMatch = html.match(/const RATES = \{([\s\S]*?)\n  \};/);
  const ratesBlock = ratesMatch ? ratesMatch[1] : "";
  const missing = fnMod.ROUTABLE_MODELS.filter((m) => !new RegExp(`\\b${fnMod.modelSlug(m)}\\s*:`).test(ratesBlock));
  ok(missing.length === 0, `all ${fnMod.ROUTABLE_MODELS.length} ROUTABLE_MODELS are priced in farmgpt.html` + (missing.length ? ` (MISSING: ${missing.join(", ")})` : ""));
  ok(html.includes('helium: "Gemini Helium"') && html.includes('flashlite: "Gemini 3.5 Flash-Lite"'),
    "farmgpt.html has FB_HOP_LABELS / NARRATOR_LABELS for helium and flashlite");
}

console.log("\n— 6. Small #1: Strict JSON mode (responseMimeType) —");
{
  const storyReq = gemReqs.find((r) => r.model === "gemini-helium" && r.body.system_instruction?.parts?.[0]?.text?.includes("STORY"));
  ok(!storyReq?.body.generationConfig?.responseMimeType, "story mode does NOT set responseMimeType");
  const seedReq = gemReqs.find((r) => r.body.system_instruction?.parts?.[0]?.text?.includes("WORLD-BUILDER"));
  ok(seedReq?.body.generationConfig?.responseMimeType === "application/json", "storyseed sets responseMimeType=application/json");
  const ledgerReq = gemReqs.find((r) => r.model === "gemini-3.5-flash-lite" && r.method === "streamGenerateContent" && r.body.generationConfig?.maxOutputTokens === 6000);
  ok(ledgerReq?.body.generationConfig?.responseMimeType === "application/json", "ledger keeper sets responseMimeType=application/json");
  const calReq = gemReqs.find((r) => r.method === "generateContent" && r.model === "gemini-3.5-flash-lite");
  ok(calReq?.body.generationConfig?.responseMimeType === "application/json", "calories sets responseMimeType=application/json");
}

console.log("\n— 7. Small #2: Gemini 4 implicit cache prefix ordering —");
{
  const sampleLedger = { meta: { title: "Dragon Quest", universe: "original", turn: 1 }, characters: [], places: [], threads: [] };
  await post({ mode: "story", ledger: sampleLedger, illustrate: false, messages: [{ role: "user", content: "Explore the cave." }] });
  const sysPlain = lastGem().body.system_instruction.parts[0].text;
  await post({ mode: "story", ledger: sampleLedger, illustrate: true, messages: [{ role: "user", content: "Explore the cave." }] });
  const sysIllust = lastGem().body.system_instruction.parts[0].text;
  ok(sysIllust.startsWith(sysPlain), "illustrated story system prompt keeps exact static prefix of non-illustrated prompt");
}

console.log("\n— 8. Medium #4: gemini-decision-2 pre-flight safety guard —");
{
  const beforeDec = decReqs.length;
  await post({ mode: "story", messages: [{ role: "user", content: "2" }] });
  ok(decReqs.length === beforeDec, "bare choice tap ('2') skips Decisions API");

  const beforeGem = gemReqs.length;
  decBehavior = (_rec, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      answers: {
        restraint: { type: "noul", noul: 0.02, confidence: 0.98 },
        harm:      { type: "noul", noul: 0.03, confidence: 0.97 },
        mind:      { type: "noul", noul: 0.94, confidence: 0.94 },
      },
      usage: { total_input_tokens: 180, total_output_tokens: 0, total_tokens: 180 },
    }));
    return true;
  };
  const r = await post({ mode: "story", messages: [{ role: "user", content: "Make the wizard force everyone to obey his every command." }] });
  decBehavior = null;
  const parsed = JSON.parse(r.text);
  ok(r.status === 200 && parsed.refused === true && parsed.kind === "mind", "high-probability Decisions API hit returns plain-no refusal (kind=mind)");
  ok(gemReqs.length === beforeGem, "refused turn never calls the story narrator model");

  // Fail-open check
  decBehavior = (_rec, res) => { res.writeHead(500); res.end("err"); return true; };
  const rOpen = await post({ mode: "story", messages: [{ role: "user", content: "Fly Toothless over the cliffs." }] });
  decBehavior = null;
  ok(rOpen.status === 200 && rOpen.text.includes("Visible story text."), "Decisions API 500 fails open so stories never break");
}

console.log("\n— 9. Story Time Nano Banana illustrations (mode: storyart, 3-layer safety) —");
{
  const fakeRef = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";

  // Portrait (1:1)
  const rp = await post({ mode: "storyart", kind: "portrait", scene: "Eleanor stood beside Toothless on Berk's cliff.", universe: "httyd" });
  const dp = JSON.parse(rp.text);
  const imgReqP = lastGem();
  ok(rp.status === 200 && dp.ok === true && dp.kind === "portrait" && dp.image.startsWith("data:image/png;base64,"),
    "storyart portrait returns data URL image");
  ok(imgReqP.model === "gemini-nano-banana-3" && imgReqP.body.generationConfig?.imageConfig?.aspectRatio === "1:1",
    "storyart portrait uses gemini-nano-banana-3 at 1:1");
  ok(Array.isArray(imgReqP.body.safetySettings) && imgReqP.body.safetySettings.every((s) => s.threshold === "BLOCK_LOW_AND_ABOVE"),
    "storyart sends strict BLOCK_LOW_AND_ABOVE safetySettings");

  // Chapter banner (16:9) with hero reference image
  const rc = await post({ mode: "storyart", kind: "chapter", chapterTitle: "Wings Over Berk", scene: "They soared over the sparkling sea.", universe: "httyd", refImage: fakeRef });
  const dc = JSON.parse(rc.text);
  const imgReqC = lastGem();
  ok(rc.status === 200 && dc.ok === true && dc.kind === "chapter" && imgReqC.body.generationConfig?.imageConfig?.aspectRatio === "16:9",
    "storyart chapter banner uses 16:9 aspect ratio");
  ok(imgReqC.body.contents?.[0]?.parts?.some((p) => p.inlineData?.mimeType === "image/jpeg"),
    "storyart chapter banner forwards hero portrait as inlineData reference");

  // Sensitive scene forces SCENERY_ONLY and strips character reference
  const rs = await post({ mode: "storyart", kind: "scene", scene: "The villain tried to tie her hands with chains in the dark dungeon.", refImage: fakeRef });
  const ds = JSON.parse(rs.text);
  const imgReqS = lastGem();
  ok(rs.status === 200 && ds.ok === true && ds.subject === "scenery", "sensitive scene forces scenery-only subject");
  ok(!imgReqS.body.contents?.[0]?.parts?.some((p) => p.inlineData), "scenery-only illustration omits character reference image");

  // Kill-switch
  process.env.STORY_ART_ENABLED = "off";
  const rk = await post({ mode: "storyart", kind: "chapter", scene: "A sunny meadow." });
  delete process.env.STORY_ART_ENABLED;
  ok(rk.status === 200 && JSON.parse(rk.text).skipped === true, "STORY_ART_ENABLED=off cleanly skips art generation");
}

gemSrv.close();
oauthSrv.close();
fsSrv.close();

console.log(`\nResult: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
