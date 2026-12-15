const path = require("node:path");
const fs = require("node:fs");
const file = path.join(__dirname, "..", ".env");
if (fs.existsSync(file)) process.loadEnvFile(file);

// Read a port number and reject invalid values.
function port(key, fallback) {
  const value = Number(process.env[key] || fallback);
  if (!Number.isInteger(value) || value < 1 || value > 65535)
    throw new Error("Invalid " + key);
  return value;
}
const { HOST, DB_SOCKET, DB_HOST, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
const database = DB_NAME || "typerush";
if (!/^[a-zA-Z0-9_]{1,64}$/.test(database)) throw new Error("Invalid DB_NAME");
module.exports = {
  origins: (
    process.env.FRONTEND_ORIGINS ||
    "http://localhost:5173,http://127.0.0.1:5173"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  host: HOST || "127.0.0.1",
  port: port("PORT", 3001),
  db: {
    database,
    user: DB_USER || "root",
    password: DB_PASSWORD || "",
    ...(DB_SOCKET
      ? { socketPath: DB_SOCKET }
      : { host: DB_HOST || "127.0.0.1", port: port("DB_PORT", 3306) }),
  },
};
