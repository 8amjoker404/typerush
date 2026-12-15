const fs = require("node:fs");
const { db: config } = require("../config/env");
const mysql = require("mysql2/promise");

// Create the database before selecting it and applying the scores schema.
async function migrate() {
  const db = await mysql.createConnection({ ...config, database: undefined });
  try {
    const database = db.escapeId(config.database);
    await db.query(
      "CREATE DATABASE IF NOT EXISTS " + database + " CHARACTER SET utf8mb4",
    );
    await db.query("USE " + database);
    await db.query(fs.readFileSync(__dirname + "/001_scores.sql", "utf8"));
    console.log((await db.query("SELECT COUNT(*) AS scores FROM scores"))[0]);
  } finally {
    await db.end();
  }
}

migrate().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
