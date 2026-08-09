const express = require("express");
const router = express.Router();
const {
  listUsers,
  listFonctionnaires,
  listDemandes,
  assignDemande,
  decideDemande,
  createUser,
  updateUserRole,
  setUserActif,
  deleteUser,
} = require("../controllers/adminController");
const { requireAuth, requireRole } = require("../middleware/auth");

// Toutes les routes admin nécessitent : connecté + rôle admin
router.get("/users", requireAuth, requireRole("admin"), listUsers);
router.post("/users", requireAuth, requireRole("admin"), createUser);
router.patch("/users/:id/role", requireAuth, requireRole("admin"), updateUserRole);
router.patch("/users/:id/actif", requireAuth, requireRole("admin"), setUserActif);
router.delete("/users/:id", requireAuth, requireRole("admin"), deleteUser);
router.get("/fonctionnaires", requireAuth, requireRole("admin"), listFonctionnaires);
router.get("/demandes", requireAuth, requireRole("admin"), listDemandes);
router.post("/demandes/:id/assign", requireAuth, requireRole("admin"), assignDemande);
router.post("/demandes/:id/decision", requireAuth, requireRole("admin"), decideDemande);

module.exports = router;
