const express = require("express");
const router = express.Router();
const { listDemandes, giveAvis } = require("../controllers/fonctionnaireController");
const { requireAuth, requireRole } = require("../middleware/auth");

// Le fonctionnaire consulte les demandes et donne un avis
router.get("/demandes", requireAuth, requireRole("fonctionnaire"), listDemandes);
router.post("/demandes/:id/avis", requireAuth, requireRole("fonctionnaire"), giveAvis);

module.exports = router;
