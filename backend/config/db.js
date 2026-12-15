const mysql = require("mysql2/promise");
const config = require("./env");

// Share one MySQL connection pool across all routes.
const db = mysql.createPool({ ...config.db, connectionLimit: 5 });

module.exports = db;
