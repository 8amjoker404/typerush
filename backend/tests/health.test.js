const assert = require("node:assert/strict");
const test = require("node:test");
const app = require("../app");
const db = require("../config/db");
const { origins } = require("../config/env");

test("API health, independent database failures and cross-origin requests", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(async () => {
    server.close();
    await db.end();
  });
  const base = "http://127.0.0.1:" + server.address().port;
  const headers = { Origin: origins[0] };
  const check = await fetch(base + "/health/db", { headers });
  assert.equal(check.status, 200);
  assert.equal(check.headers.get("access-control-allow-origin"), origins[0]);
  assert.equal(
    (await fetch(base + "/api/scores", { method: "OPTIONS", headers })).status,
    204,
  );
  assert.equal(
    (
      await fetch(base + "/api/scores", {
        method: "OPTIONS",
        headers: { Origin: "https://invalid.example" },
      })
    ).status,
    403,
  );
  t.mock.method(db, "query", async () => {
    throw Error("offline");
  });
  assert.equal((await fetch(base + "/health/db")).status, 503);
  assert.equal((await (await fetch(base)).json()).status, "running");
  assert.equal((await fetch(base + "/index.html")).status, 404);
});
