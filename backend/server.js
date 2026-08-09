require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { testConnection } = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const demandeRoutes = require("./routes/demandeRoutes");
const fonctionnaireRoutes = require("./routes/fonctionnaireRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Sert les documents uploadés (accessibles via http://localhost:5000/uploads/...)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/demandes", demandeRoutes);
app.use("/api/fonctionnaire", fonctionnaireRoutes);
app.use("/api/admin", adminRoutes);

// Route de santé
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({ message: "Route introuvable." });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`🚀 Serveur backend démarré sur http://localhost:${PORT}`);
  await testConnection();
});
