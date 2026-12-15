const express = require("express");
const db = require("./config/db");
const { origins } = require("./config/env");
const scoreRoutes = require("./routes/scores");

const app = express();
// Allow browser requests from the configured frontend hosts.
app.use((req, res, next) => {
  const origin = req.get("Origin");
  res.vary("Origin");
  if (origin && origins.includes(origin)) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") {
    return res.sendStatus(origins.includes(origin) ? 204 : 403);
  }
  next();
});

// Report that the API process is running independently of MySQL.
app.get("/", (req, res) => {
  res.json({ service: "TypeRush API", status: "running" });
});

// Check that the configured database can execute a query.
app.get("/health/db", async (req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    await db.query({ sql: "SELECT 1", timeout: 3000 });
    res.json({ database: "connected" });
  } catch {
    res.status(503).json({ database: "unavailable" });
  }
});

app.use(express.json({ limit: "2kb" }));
app.use("/api/scores", scoreRoutes);

// Handle errors from route handlers and middleware.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err.code || err.message);
  res.sendStatus(err.status || 503);
});

module.exports = app;
