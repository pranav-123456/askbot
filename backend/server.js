// AskBot backend: receives chat messages from the frontend and asks Google Gemini.
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// ===================== LLM CONFIG (Gemini) =====================
// Put your key in backend/.env (local) or in Render's Environment tab (production):
//   GEMINI_API_KEY=your_key_here
// Get a key at https://aistudio.google.com/apikey
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const SYSTEM_PROMPT =
  process.env.SYSTEM_PROMPT ||
  "You are AskBot, a friendly and concise assistant. Answer clearly; use short paragraphs or lists.";
// ===============================================================

// CORS: allow your Vercel domain(s). Comma-separated list, or "*" for any origin.
const allowed = (process.env.ALLOWED_ORIGINS || "*").split(",").map((s) => s.trim());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowed.includes("*") || allowed.includes(origin)) return cb(null, true);
      cb(new Error("Origin not allowed by CORS: " + origin));
    },
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => res.json({ name: "AskBot API", status: "ok" }));
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", model: GEMINI_MODEL, keyConfigured: Boolean(GEMINI_API_KEY) })
);

// POST /api/chat  body: { messages: [{ role: "user" | "model", text: "..." }, ...] }
app.post("/api/chat", async (req, res) => {
  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const cleaned = messages
    .filter((m) => m && typeof m.text === "string" && m.text.trim())
    .slice(-20) // keep the last 20 turns of history
    .map((m) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: m.text.slice(0, 8000) }],
    }));

  if (!cleaned.length || cleaned[cleaned.length - 1].role !== "user") {
    return res.status(400).json({ error: "Send at least one user message." });
  }
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set on the server." });
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: cleaned,
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      console.error("Gemini error:", data);
      return res.status(502).json({ error: data?.error?.message || "Gemini request failed." });
    }
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") ||
      "(No response — the answer may have been blocked by safety filters.)";
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error talking to Gemini." });
  }
});

app.listen(PORT, () => console.log(`AskBot API listening on http://localhost:${PORT}`));
