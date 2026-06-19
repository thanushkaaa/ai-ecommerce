const mysql = require("mysql2");
require("dotenv").config();

const connectionConfig = process.env.DATABASE_URL || {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "ai_ecommerce",
  port: process.env.DB_PORT || 3306
};

const db = mysql.createConnection(connectionConfig);

db.connect((err) => {
  if (err) {
    console.log("❌ DB connection failed:", err);
  } else {
    console.log("✅ MySQL connected successfully");
  }
});

module.exports = db;