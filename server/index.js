// server/index.js  (ESM, works with "type": "module")
import express from "express";
import dotenv from "dotenv";

dotenv.config();

const MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant"; // default model
const fetchFn = globalThis.fetch; // Node 18+ has fetch

const app = express();
app.use(express.json());

// helper: always send JSON
const j = (res, code, data) =>
  res.status(code).type("application/json").send(JSON.stringify(data));

// Health
app.get("/api/health", (_req, res) => {
  j(res, 200, {
    ok: true,
    hasKey: !!process.env.GROQ_API_KEY,
    model: MODEL,
    node: process.version
  });
});

app.post("/api/chat", async (req, res) => {
  const started = Date.now();
  try {
    const { message, history = [] } = req.body ?? {};
    if (!process.env.GROQ_API_KEY) return j(res, 500, { error: "Missing GROQ_API_KEY in .env" });
    if (!message || !String(message).trim()) return j(res, 400, { error: "Missing 'message' in body" });

    const payload = {
      model: MODEL,
      temperature: 0.3,
      messages: [
        { role: "system", content: "You are a concise, helpful website assistant. Prefer short, clear answers." },
        ...history,
        { role: "user", content: message }
      ]
    };

    // 20s timeout guard
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("Fetch timeout (20s)"), 20000);

    const groqRes = await fetchFn("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    }).finally(() => clearTimeout(timeout));

    const text = await groqRes.text();
    let body; try { body = JSON.parse(text); } catch { body = { raw: text }; }

    console.log("→ Groq status:", groqRes.status, "model:", MODEL);
    if (groqRes.status !== 200) console.log("→ Groq body:", body);

    if (!groqRes.ok) {
      // Bubble up exact provider error to the UI
      return j(res, groqRes.status, { error: "GroqError", status: groqRes.status, detail: body, took_ms: Date.now() - started });
    }

    const reply = body?.choices?.[0]?.message?.content ?? "";
    return j(res, 200, { reply, took_ms: Date.now() - started });
  } catch (err) {
    console.error("Server error:", err);
    return j(res, 500, { error: "ServerError", detail: String(err), took_ms: Date.now() - started });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`⚙️  API server on http://localhost:${PORT} (model: ${MODEL})`));
