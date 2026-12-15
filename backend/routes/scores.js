const express = require("express");
const db = require("../config/db");

const router = express.Router();

// Check that a score field is a whole number within its allowed range.
function inRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

// GET /api/scores returns the ten fastest scores, optionally filtered by track.
router.get("/", async (req, res) => {
  const { track } = req.query;
  const filterByTrack = track !== undefined;

  if (filterByTrack && (typeof track !== "string" || !/^[012]$/.test(track))) {
    return res.sendStatus(400);
  }

  const [rows] = await db.execute(
    "SELECT driver, wpm, accuracy, track, car FROM scores " +
      (filterByTrack ? "WHERE track = ? " : "") +
      "ORDER BY wpm DESC, accuracy DESC, id LIMIT 10",
    filterByTrack ? [Number(track)] : [],
  );
  res.json(rows);
});

// POST /api/scores validates a completed race and saves it to the leaderboard.
router.post("/", async (req, res) => {
  const { driver, wpm, accuracy, track, car, ms } = req.body || {};
  if (
    typeof driver !== "string" ||
    !driver.trim() ||
    !/^[a-zA-Z0-9 _-]{1,14}$/.test(driver) ||
    !inRange(wpm, 1, 500) ||
    !inRange(accuracy, 0, 100) ||
    !inRange(track, 0, 2) ||
    !inRange(car, 0, 5) ||
    !inRange(ms, 1000, 4294967295)
  ) {
    return res.sendStatus(400);
  }

  await db.execute(
    "INSERT INTO scores (driver, wpm, accuracy, track, car, elapsed_ms) VALUES (?, ?, ?, ?, ?, ?)",
    [driver, wpm, accuracy, track, car, ms],
  );
  res.sendStatus(201);
});

module.exports = router;
