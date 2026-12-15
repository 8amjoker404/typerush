const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../app");
const db = require("../config/db");

test("leaderboard writes, filtering and validation", async (t) => {
  const connection = await db.getConnection();
  // Run the router's queries on one connection so the test can roll them back.
  t.mock.method(db, "execute", connection.execute.bind(connection));
  const server = app.listen(0, "127.0.0.1");
  try {
    await connection.beginTransaction();
    const url = "http://127.0.0.1:" + server.address().port + "/api/scores";
    // Submit a race result for the given track.
    const post = (track) =>
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driver: "TestDriver",
          car: 4,
          track,
          wpm: 500,
          accuracy: 100,
          ms: 3000,
        }),
      });
    assert.equal((await post(5)).status, 400);
    assert.equal((await post(2)).status, 201);
    const results = await (await fetch(url + "?track=2")).json();
    assert.ok(
      results.some((row) => row.driver === "TestDriver" && row.car === 4),
    );
    assert.ok(results.every((row) => row.track === 2));
  } finally {
    server.close();
    await connection.rollback();
    connection.release();
    await db.end();
  }
});
