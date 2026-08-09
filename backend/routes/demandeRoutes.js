const express = require("express");
const router = express.Router();
const { createDemande, myDemandes, telechargerDossier  } = require("../controllers/demandeController");
const { requireAuth } = require("../middleware/auth");

router.post("/", requireAuth, createDemande);
router.get("/mine", requireAuth, myDemandes);
router.get("/:id/pdf", requireAuth, telechargerDossier);


module.exports = router;
