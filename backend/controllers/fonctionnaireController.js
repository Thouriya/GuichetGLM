const DemandeModel = require("../models/demandeModel");
const AvisModel = require("../models/avisModel");
const AssignmentModel = require("../models/assignmentModel");
const UserModel = require("../models/userModel");
const { notifierAvisAuxAdmins } = require("../utils/notifications");

// GET /api/fonctionnaire/demandes - liste UNIQUEMENT les demandes que
// l'admin a assignées à ce fonctionnaire précis
async function listDemandes(req, res) {
  try {
    const demandeIds = await AssignmentModel.findDemandeIdsByFonctionnaire(req.user.id);
    const demandes = await DemandeModel.findByIds(demandeIds);
    const withAvis = await Promise.all(
      demandes.map(async (d) => ({ ...d, avis: await AvisModel.findByDemande(d.id) }))
    );
    return res.json({ demandes: withAvis });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// POST /api/fonctionnaire/demandes/:id/avis - donne un avis sur une demande
// (uniquement si ce fonctionnaire y a bien été assigné par l'admin)
async function giveAvis(req, res) {
  try {
    const demandeId = req.params.id;
    const { recommandation, commentaire } = req.body;

    if (!["favorable", "defavorable"].includes(recommandation)) {
      return res.status(400).json({ message: "Recommandation invalide (favorable/defavorable)." });
    }

    const demande = await DemandeModel.findById(demandeId);
    if (!demande) {
      return res.status(404).json({ message: "Demande introuvable." });
    }

    const assigned = await AssignmentModel.isAssigned(demandeId, req.user.id);
    if (!assigned) {
      return res.status(403).json({ message: "Vous n'êtes pas assigné à cette demande." });
    }

    const existants = await AvisModel.findByDemande(demandeId);
    if (existants.some((a) => a.fonctionnaire_id === req.user.id)) {
      return res.status(400).json({ message: "Vous avez déjà donné un avis sur cette demande." });
    }

    const avis = await AvisModel.create({
      demandeId,
      fonctionnaireId: req.user.id,
      recommandation,
      commentaire,
    });

    // Notifie les admins (ne bloque jamais la réponse si l'email échoue)
    UserModel.findById(req.user.id)
      .then((fonctionnaire) => notifierAvisAuxAdmins(demande, avis, fonctionnaire?.nom || "Un fonctionnaire"))
      .catch((err) => console.error("Notification avis (admins) échouée :", err));

    return res.status(201).json({ message: "Avis enregistré.", avis });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

module.exports = { listDemandes, giveAvis };
