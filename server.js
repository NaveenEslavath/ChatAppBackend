import express from "express";
import cors from "cors";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MOCK_DIR = path.join(__dirname, "mock");
const SESSIONS_FILE = path.join(MOCK_DIR, "sessions.json");

// Create mock folder + file if needed
if (!fs.existsSync(MOCK_DIR)) fs.mkdirSync(MOCK_DIR);
if (!fs.existsSync(SESSIONS_FILE)) {
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify({ sessions: {} }, null, 2));
}

const app = express();
app.use(cors());
app.use(express.json());

// Helpers to load/save JSON
const loadSessions = () =>
  JSON.parse(fs.readFileSync(SESSIONS_FILE, "utf-8"));

const saveSessions = (data) =>
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(data, null, 2));

/* -------------------------------------------------------------
   1. START NEW CHAT
--------------------------------------------------------------*/
app.post("/api/session", (req, res) => {
  const data = loadSessions();
  const sessionId = uuidv4();

  // FIXED: req.body could be undefined
  const title =
    req.body?.title || `Chat ${Object.keys(data.sessions).length + 1}`;

  data.sessions[sessionId] = { title, messages: [] };
  saveSessions(data);

  return res.json({ sessionId, title });
});

/* -------------------------------------------------------------
   2. ASK A QUESTION
--------------------------------------------------------------*/
app.post("/api/session/:id/message", (req, res) => {
  const { id } = req.params;
  const { question } = req.body;

  if (!question) return res.status(400).json({ error: "Question is required" });

  const data = loadSessions();
  if (!data.sessions[id])
    return res.status(404).json({ error: "Session not found" });

  // Generate mock structured table data
  const rows = Array.from({ length: 5 }, (_, i) => ({
    id: i + 1,
    name: `Item ${i + 1}`,
    value: Math.floor(Math.random() * 1000),
    category: ["A", "B", "C"][Math.floor(Math.random() * 3)],
  }));

  const answer = {
    description: `Mock response for: "${question}"`,
    table: {
      columns: ["ID", "Name", "Value", "Category"],
      rows,
    },
  };

  data.sessions[id].messages.push({ role: "user", content: question });
  data.sessions[id].messages.push({ role: "assistant", content: answer });

  saveSessions(data);

  return res.json(answer);
});

/* -------------------------------------------------------------
   3. LIST ALL SESSIONS
--------------------------------------------------------------*/
app.get("/api/sessions", (req, res) => {
  const data = loadSessions();

  const list = Object.entries(data.sessions).map(([id, session]) => ({
    id,
    title: session.title,
  }));

  return res.json(list);
});

/* -------------------------------------------------------------
   4. GET FULL SESSION HISTORY
--------------------------------------------------------------*/
app.get("/api/session/:id", (req, res) => {
  const { id } = req.params;
  const data = loadSessions();
  const session = data.sessions[id];

  if (!session) return res.status(404).json({ error: "Session not found" });

  return res.json({ title: session.title, messages: session.messages });
});

/* -------------------------------------------------------------
   START SERVER
--------------------------------------------------------------*/
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
