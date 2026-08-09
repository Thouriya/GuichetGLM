const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");

// Exemple de route protégée accessible à tout utilisateur connecté
router.get("/dashboard", requireAuth, (req, res) => {
  res.json({
    message: `Bienvenue ${req.user.email}`,
    role: req.user.role,
  });
});

module.exports = router;
