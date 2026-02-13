require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { runAgents } = require("./aiAgents.js");

const app = express();
app.use(cors());
app.use(express.json());

// In-memory storage for version history
const sessions = new Map();
app.get("/", (req, res) => {
  res.json({ 
    status: "Backend running",
    endpoints: ["/generate", "/history/:sessionId"]
  });
});

app.post("/generate", async (req, res) => {
  console.log("\n Request received:", req.body);
  
  const { message, sessionId = 'default', previousPlan, previousCode } = req.body;
   if (!message || !message.trim()) {
    return res.status(400).json({
      error: "UI description is required"
    });
  }
   try {
    // Run the 3-agent pipeline
    const result = await runAgents(message, previousPlan, previousCode);
    
    // Store in version history
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, []);
    }
    const history = sessions.get(sessionId);
    const version = {
      id: `v${history.length + 1}`,
      timestamp: new Date().toISOString(),
      userMessage: message,
      plan: result.plan,
      code: result.code,
      explanation: result.explanation,
    };
    
    history.push(version);
    
    console.log(` Generated version ${version.id}`);
 res.json({
      success: true,
      version: version.id,
      plan: result.plan,
      code: result.code,
      explanation: result.explanation,
    });
    
  } catch (e) {
    console.error(" BACKEND ERROR:", e);
    res.status(500).json({ 
      error: e.message || "Internal server error",
      details: process.env.NODE_ENV === 'development' ? e.stack : undefined
    });
  }
});
app.get("/history/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const history = sessions.get(sessionId) || [];
  
  res.json({
    sessionId,
    versions: history.map(v => ({
      id: v.id,
      timestamp: v.timestamp,
      userMessage: v.userMessage,
    })),
  });
});
app.get("/version/:sessionId/:versionId", (req, res) => {
  const { sessionId, versionId } = req.params;
  const history = sessions.get(sessionId) || [];
  const version = history.find(v => v.id === versionId);
  
  if (!version) {
    return res.status(404).json({ error: "Version not found" });
  }
  
  res.json(version);
});
app.post("/regenerate", async (req, res) => {
  const { sessionId = 'default' } = req.body;
  const history = sessions.get(sessionId) || [];
  
  if (history.length === 0) {
    return res.status(400).json({ error: "No history to regenerate" });
  }
  
  const lastVersion = history[history.length - 1];
  
  try {
    const result = await runAgents(lastVersion.userMessage);
    const version = {
      id: `v${history.length + 1}`,
      timestamp: new Date().toISOString(),
      userMessage: lastVersion.userMessage + " (regenerated)",
      plan: result.plan,
      code: result.code,
      explanation: result.explanation,
    };
    
    history.push(version);
    
    res.json({
      success: true,
      version: version.id,
      plan: result.plan,
      code: result.code,
      explanation: result.explanation,
    });
  } catch (e) {
    console.error("REGENERATE ERROR:", e);
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`\n Backend running on http://localhost:${PORT}`);
  console.log(`\nEndpoints:`);
  console.log(`  POST   /generate            - Generate UI from description`);
  console.log(`  GET    /history/:sessionId  - Get version history`);
  console.log(`  GET    /version/:sessionId/:versionId - Get specific version`);
  console.log(`  POST   /regenerate          - Regenerate current UI\n`);
});