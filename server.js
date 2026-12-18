const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "creators.json");

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function readCreators() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]");
    const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch (e) { console.error("Creator storage read failed:", e.message); return []; }
}
function writeCreators(items) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));
}
const clean = v => String(v || "").trim().slice(0, 120);
const validUrl = v => {
  try { const u = new URL(v); return ["http:", "https:"].includes(u.protocol) ? u.toString() : ""; }
  catch { return ""; }
};

app.get("/health", (req, res) => res.json({ ok: true, app: "youtuber-battle", time: new Date().toISOString() }));
app.get("/api/creators", (req, res) => res.json({ creators: readCreators() }));

app.post("/api/creators", (req, res) => {
  const name = clean(req.body.name);
  if (!name) return res.status(400).json({ error: "Creator name is required." });
  const items = readCreators();
  const existing = items.find(x => x.name.toLowerCase() === name.toLowerCase());
  if (existing) return res.json({ creator: existing, creators: items, existing: true });
  const creator = {
    id: "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    name,
    channelUrl: validUrl(req.body.channelUrl),
    image: validUrl(req.body.image),
    addedAt: new Date().toISOString()
  };
  items.unshift(creator);
  writeCreators(items);
  res.status(201).json({ creator, creators: items });
});

app.delete("/api/creators/:id", (req, res) => {
  const before = readCreators();
  const after = before.filter(x => x.id !== req.params.id);
  if (after.length === before.length) return res.status(404).json({ error: "Creator not found." });
  writeCreators(after);
  res.json({ ok: true, creators: after });
});

// Public YouTube search page proxy. YouTube may rate-limit automated requests;
// manual add remains available in the game if search is unavailable.
app.get("/api/discover", async (req, res) => {
  const q = clean(req.query.q);
  if (!q) return res.status(400).json({ error: "Enter a creator name to search." });
  try {
    const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(q + " channel");
    const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; YouTuberBattle/1.0)", "Accept-Language": "en-US,en;q=0.9" }, signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error("YouTube search is temporarily unavailable.");
    const html = await response.text();
    const found = new Map();
    const re = /"channelRenderer":\s*\{[\s\S]*?"channelId":"(UC[\w-]+)"[\s\S]*?"title":\s*\{"runs":\s*\[\{"text":"([^"]+)"/g;
    let m;
    while ((m = re.exec(html)) && found.size < 12) {
      const name = m[2].replace(/\\u([\da-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\n/g, " ").trim();
      const id = m[1];
      if (name && id) found.set(id, { id, name, channelUrl: "https://www.youtube.com/channel/" + id });
    }
    res.json({ results: [...found.values()], note: found.size ? "" : "YouTube did not return readable channel results. You can add a creator manually." });
  } catch (e) {
    res.status(502).json({ error: "Automatic YouTube search is temporarily unavailable. You can still add creators manually.", results: [] });
  }
});

app.get("/game", (req, res) => res.sendFile(path.join(__dirname, "public", "game.html")));
app.get("/", (req, res) => res.redirect("/game"));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: "Server error." }); });
app.listen(PORT, () => console.log("YouTuber Battle running on port " + PORT));
