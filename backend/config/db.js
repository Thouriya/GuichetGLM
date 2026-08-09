const mysql = require("mysql2/promise");
require("dotenv").config();

// Pool de connexions MySQL (réutilisable, plus performant qu'une connexion unique)
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "mon_app",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Petit test de connexion au démarrage (facultatif mais pratique)
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log("✅ Connexion MySQL établie avec succès.");
    conn.release();
  } catch (err) {
    console.error("❌ Impossible de se connecter à MySQL :", err.message);
  }
}

module.exports = { pool, testConnection };
