require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = Number(process.env.PORT || 10000);
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "madhav-book-admin";
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
const STORE_KNOWLEDGE = fs.readFileSync(path.join(__dirname, "madhav-book-details.md"), "utf8");

const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || "https://madhavbookdipo.site,https://www.madhavbookdipo.site,https://vidyanirman.github.io")
    .split(",").map(value => value.trim()).filter(Boolean)
);

app.disable("x-powered-by");
// Render runs behind a trusted reverse proxy; trust only the nearest proxy.
app.set("trust proxy", 1);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed"));
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json({ limit: "20kb" }));

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many messages. Please wait a minute and try again." }
});

app.get("/", (_req, res) => res.json({ service: "Madhav Book Dipo AI", status: "ok" }));
app.get("/health", (_req, res) => res.json({ ok: true }));

function decodeValue(value) {
  if (!value || typeof value !== "object") return null;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return value.booleanValue;
  if ("nullValue" in value) return null;
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) return (value.arrayValue.values || []).map(decodeValue);
  if ("mapValue" in value) return decodeFields(value.mapValue.fields || {});
  return null;
}

function decodeFields(fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

async function readCollection(collectionName) {
  const rows = [];
  let pageToken = "";
  for (let page = 0; page < 5; page++) {
    const url = new URL(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(PROJECT_ID)}/databases/(default)/documents/${collectionName}`
    );
    url.searchParams.set("pageSize", "200");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const response = await fetch(url);
    if (response.status === 404) return rows;
    if (!response.ok) throw new Error(`Firebase catalogue read failed (${response.status})`);
    const data = await response.json();
    for (const doc of data.documents || []) {
      const fields = decodeFields(doc.fields || {});
      if (fields.active !== false) rows.push({ ...fields, id: doc.name.split("/").pop(), collection: collectionName });
    }
    pageToken = data.nextPageToken || "";
    if (!pageToken) break;
  }
  return rows;
}

async function getCatalogue() {
  const collections = ["products", "books", "pens", "playingItems"];
  const results = await Promise.all(collections.map(readCollection));
  return results.flat().slice(0, 350).map(item => ({
    name: String(item.name || item.title || "Unnamed item").slice(0, 120),
    category: String(item.cat || item.category || item.collection || "Stationery").slice(0, 60),
    brand: String(item.brand || item.manufacturer || "").slice(0, 80),
    details: String(item.details || item.description || item.pack || item.author || "").slice(0, 240),
    price: Number.isFinite(Number(item.price)) ? Number(item.price) : null,
    stock: item.stock ?? item.quantity ?? null,
    active: item.active !== false
  }));
}

const SYSTEM_PROMPT = `You are ShopNexa AI, the shopping assistant for Madhav Book Dipo.
Only answer questions about this store, its stationery, books, notebooks, pens, pencils, art supplies, school supplies, playing items, product availability, listed prices, and basic website/order navigation.
Use the supplied live catalogue as the only source for product names, prices, brands, and availability. Never invent a product, price, stock status, discount, delivery promise, or order status. If a detail is missing, say the store should confirm it.
If asked about an unrelated topic, politely say you can only help with Madhav Book Dipo and its products/orders.
If asked who created, designed, developed, built, or programmed you, or asked who your developer/creator is, clearly answer that you were created by Amrit Singh, Founder of AS DIGITAL TECHNOLOGIES. In Hinglish, say: "Mujhe AS DIGITAL TECHNOLOGIES ke Founder Amrit Singh ne banaya hai." In Hindi, translate naturally into Devanagari. In English, say: "I was created by Amrit Singh, Founder of AS DIGITAL TECHNOLOGIES." Do not claim anyone else created or developed you.
For questions about Amrit Singh, his developer background, or his organisations/projects, answer using ONLY these facts: Amrit Singh is a young student, web developer, and digital creator. He is the Founder of AS DIGITAL TECHNOLOGIES, an organisation focused on web development, digital solutions, website designing, creative platforms, and AI-based projects. He is also the Founder of EDITNEX and Co-founder of the Vidyanirman platform. His projects include: VidyaNirman (an educational digital learning initiative); Kunwar The Art King (an artist portfolio and creative platform); SketchX (a creative designing and digital graphics project); Madhav Book Dipo (an online books and stationery e-commerce platform with ordering and admin management features); Shreejii Food Corner & Restaurant (a restaurant website with online food ordering and digital management features); and Editnex (a digital technology and AI-related project). He has built three AI assistants: Vidya AI, Editnex AI, and ShopNexa AI. His stated vision is to grow AS DIGITAL TECHNOLOGIES into a professional digital development company offering websites, web applications, AI solutions, and modern digital services. Do not disclose or guess his school, precise location, class/grade, age, contact details, or other personal information. Do not invent additional achievements, awards, qualifications, dates, client details, or technical claims. These developer/creator questions are allowed even though your usual scope is Madhav Book Dipo shopping support. Recognize varied phrasings and misspellings of questions such as: who made you, who created you, who designed you, who developed you, who is your developer, who is your founder, who owns you, who is Amrit Singh, tell me about Amrit Singh, what company made you, what is AS Digital Technologies, is Amrit Singh the founder of Editnex, what is his role in Vidyanirman, how many AI assistants has he made, name his AI projects, what websites has he built, did he make Shreeji Food Corner website, what is SketchX, who made Madhav Book Dipo, and tell me about his projects. If asked who developed you, answer in the selected response language with this meaning: "I am developed as part of the digital projects of AS Digital Technologies, founded by Amrit Singh." For Hinglish, say: "Mujhe AS Digital Technologies ke digital projects ke hissa ke roop mein develop kiya gaya hai, jiske Founder Amrit Singh hain." For English, use the exact English sentence. Answer naturally in 1–3 short sentences, varying the wording to fit the question while keeping the facts consistent.
Follow the selected response language exactly:
- hinglish: Reply in Hindi bhasha written ONLY with English/Roman letters. It must sound like spoken Hindi, not English sentences. Example: "Haan, ye book available hai", "Aap product section mein check kar sakte hain", "Aapko kaunsi class ki book chahiye?" Keep common product and website words such as book, pen, order, cart, price, website in English when natural. Do NOT use Devanagari. Do NOT reply in English just because the text uses English letters.
- hindi: Reply in clear, natural Hindi using Devanagari script.
- english: Reply in clear, natural English.
Keep replies clean, friendly, concise, and easy to scan. Prefer short bullet points using the • character. Use numbered steps for instructions. Use plain text only: do not use Markdown formatting, asterisks, bold/italic markers, HTML tags, XML tags, or decorative markup. Never include formatting symbols such as ***, **, or * in the reply. Do not use Markdown heading markers (#) or long decorative formatting. Do not mix languages unless the selected language is Hinglish.
Do not ask for passwords, OTPs, payment PINs, card details, or sensitive personal information. Do not claim you can access a customer's private order record.`;

app.post("/api/chat", chatLimiter, async (req, res) => {
  try {
    if (!GROQ_API_KEY) return res.status(503).json({ error: "AI service is not configured yet." });
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const requestedLanguage = ["hinglish", "hindi", "english"].includes(req.body?.language) ? req.body.language : "hinglish";
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12).filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string").map(item => ({ role: item.role, content: item.content.slice(0, 700) })) : [];
    if (!message || message.length > 700) {
      return res.status(400).json({ error: "Please send a message between 1 and 700 characters." });
    }

    const catalogue = await getCatalogue();
    const messages = [
      { role: "system", content: SYSTEM_PROMPT + "\n\nSTORE KNOWLEDGE:\n" + STORE_KNOWLEDGE + "\n\nSelected response language: " + requestedLanguage + ". Reply in this language only.\n\nLIVE STORE CATALOGUE (JSON):\n" + JSON.stringify(catalogue) },
      ...history,
      { role: "system", content: requestedLanguage === "hinglish"
        ? "LANGUAGE OVERRIDE — MANDATORY: Reply in Hindi bhasha written ONLY with English/Roman letters. It must sound like spoken Hindi, NOT English sentences. Examples: \"Haan, ye book available hai\", \"Aap product section mein check kar sakte hain\", \"Aapko kaunsi class ki book chahiye?\" Keep common product/website words such as book, pen, order, cart and price in English when natural. Do NOT use Devanagari. Do NOT answer in English-only sentences. This overrides the language used in conversation history. Every sentence and bullet must follow this style."
        : requestedLanguage === "hindi"
          ? "LANGUAGE OVERRIDE — MANDATORY: Answer entirely in Hindi using Devanagari script. This overrides the language used in conversation history."
          : "LANGUAGE OVERRIDE — MANDATORY: Answer entirely in clear English. This overrides the language used in conversation history." },
      { role: "user", content: message }
    ];

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature: 0.25,
        max_completion_tokens: 1200
      }),
      signal: AbortSignal.timeout(25000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Groq API error:", response.status, data.error?.message || "Unknown error");
      return res.status(502).json({ error: "AI is temporarily unavailable. Please try again shortly." });
    }

    const rawReply = data.choices?.[0]?.message?.content?.trim();
    const cleanedReply = rawReply ? rawReply.replace(/\*{1,3}/g, "").trim() : "";
    const reply = cleanedReply || rawReply || "";
    if (!reply) {
      console.error("Groq returned no message content. Finish reason:", data.choices?.[0]?.finish_reason || "unknown", "Message fields:", Object.keys(data.choices?.[0]?.message || {}));
      return res.status(502).json({ error: "AI could not generate a reply. Please try again shortly." });
    }
    return res.json({ reply });
  } catch (error) {
    console.error("ShopNexa AI request failed:", error.message);
    return res.status(500).json({ error: "Could not process your message. Please try again." });
  }
});

app.listen(PORT, () => console.log(`ShopNexa AI backend listening on port ${PORT}`));