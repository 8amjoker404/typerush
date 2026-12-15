const { host, port } = require("./config/env");
const db = require("./config/db");
const app = require("./app");
const server = app.listen(port, host, () =>
  console.log("TypeRush running at http://" + host + ":" + port),
);

// Finish pending requests before closing the database pool.
function shutdown() {
  server.close(() => db.end());
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
