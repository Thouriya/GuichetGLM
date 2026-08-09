const bcrypt = require("bcryptjs");
const UserModel = require("../models/userModel");
const DemandeModel = require("../models/demandeModel");
const DecisionModel = require("../models/decisionModel");
const AssignmentModel = require("../models/assignmentModel");
const { notifierAssignation, notifierDecision } = require("../utils/notifications");

const ROLES_VALIDES = ["user", "fonctionnaire", "admin"];

// GET /api/admin/users - liste de tous les utilisateurs
async function listUsers(req, res) {
  try {
    const users = await UserModel.findAll();
    return res.json({ users });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// POST /api/admin/users - crée un compte directement depuis l'admin
async function createUser(req, res) {
  try {
    const { nom, email, password, role } = req.body;

    if (!nom || !email || !password) {
      return res.status(400).json({ message: "Nom, email et mot de passe requis." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 6 caractères." });
    }
    if (!ROLES_VALIDES.includes(role)) {
      return res.status(400).json({ message: "Rôle invalide." });
    }

    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ message: "Cet email est déjà utilisé." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await UserModel.create({ nom, email, hashedPassword, role });

    return res.status(201).json({ message: "Compte créé.", user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// PATCH /api/admin/users/:id/role - change le rôle d'un utilisateur
async function updateUserRole(req, res) {
  try {
    const userId = Number(req.params.id);
    const { role } = req.body;

    if (!ROLES_VALIDES.includes(role)) {
      return res.status(400).json({ message: "Rôle invalide." });
    }
    if (userId === req.user.id) {
      return res.status(400).json({ message: "Vous ne pouvez pas changer votre propre rôle." });
    }

    const target = await UserModel.findById(userId);
    if (!target) {
      return res.status(404).json({ message: "Utilisateur introuvable." });
    }

    // Si on retire le rôle admin à quelqu'un, il doit rester au moins un
    // autre admin actif, sinon plus personne ne peut gérer les comptes.
    if (target.role === "admin" && role !== "admin") {
      const autresAdmins = await UserModel.countActiveAdmins(userId);
      if (autresAdmins === 0) {
        return res.status(400).json({
          message: "Impossible : il doit rester au moins un compte admin actif.",
        });
      }
    }

    await UserModel.updateRole(userId, role);
    return res.json({ message: "Rôle mis à jour." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// PATCH /api/admin/users/:id/actif - active ou désactive un compte
async function setUserActif(req, res) {
  try {
    const userId = Number(req.params.id);
    const { actif } = req.body;

    if (typeof actif !== "boolean") {
      return res.status(400).json({ message: "Le champ actif doit être vrai ou faux." });
    }
    if (userId === req.user.id) {
      return res.status(400).json({ message: "Vous ne pouvez pas désactiver votre propre compte." });
    }

    const target = await UserModel.findById(userId);
    if (!target) {
      return res.status(404).json({ message: "Utilisateur introuvable." });
    }

    if (target.role === "admin" && !actif) {
      const autresAdmins = await UserModel.countActiveAdmins(userId);
      if (autresAdmins === 0) {
        return res.status(400).json({
          message: "Impossible : il doit rester au moins un compte admin actif.",
        });
      }
    }

    await UserModel.setActif(userId, actif);
    return res.json({ message: actif ? "Compte réactivé." : "Compte désactivé." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// DELETE /api/admin/users/:id - supprime définitivement un compte
async function deleteUser(req, res) {
  try {
    const userId = Number(req.params.id);

    if (userId === req.user.id) {
      return res.status(400).json({ message: "Vous ne pouvez pas supprimer votre propre compte." });
    }

    const target = await UserModel.findById(userId);
    if (!target) {
      return res.status(404).json({ message: "Utilisateur introuvable." });
    }

    if (target.role === "admin") {
      const autresAdmins = await UserModel.countActiveAdmins(userId);
      if (autresAdmins === 0) {
        return res.status(400).json({
          message: "Impossible : il doit rester au moins un compte admin actif.",
        });
      }
    }

    // Suppression douce : le compte reste en base (historique préservé),
    // il est juste masqué et bloqué. Donc pas besoin de vérifier s'il a des
    // demandes/avis/décisions liés, contrairement à un vrai DELETE.
    await UserModel.remove(userId);
    return res.json({ message: "Compte supprimé." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// GET /api/admin/fonctionnaires - liste des fonctionnaires (pour choisir à qui assigner)
async function listFonctionnaires(req, res) {
  try {
    const users = await UserModel.findAll();
    const fonctionnaires = users.filter((u) => u.role === "fonctionnaire" && u.actif);
    return res.json({ fonctionnaires });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// GET /api/admin/demandes - liste toutes les demandes, avec les fonctionnaires
// assignés à chacune et leur avis respectif (null si pas encore rendu)
async function listDemandes(req, res) {
  try {
    const demandes = await DemandeModel.findAll();
    const withAssignations = await Promise.all(
      demandes.map(async (d) => ({
        ...d,
        assignations: await AssignmentModel.findByDemande(d.id),
        decision: await DecisionModel.findByDemande(d.id),
      }))
    );
    return res.json({ demandes: withAssignations });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// POST /api/admin/demandes/:id/assign - assigne la demande à un ou plusieurs fonctionnaires
async function assignDemande(req, res) {
  try {
    const demandeId = req.params.id;
    const { fonctionnaireIds } = req.body;

    if (!Array.isArray(fonctionnaireIds) || fonctionnaireIds.length === 0) {
      return res.status(400).json({ message: "Choisissez au moins un fonctionnaire." });
    }

    const demande = await DemandeModel.findById(demandeId);
    if (!demande) {
      return res.status(404).json({ message: "Demande introuvable." });
    }

    await AssignmentModel.assign(demandeId, fonctionnaireIds);

    // Notifie les fonctionnaires assignés (ne bloque jamais la réponse si l'email échoue)
    UserModel.findAll()
      .then((users) => {
        const fonctionnairesAssignes = users.filter((u) => fonctionnaireIds.includes(u.id));
        return notifierAssignation(demande, fonctionnairesAssignes);
      })
      .catch((err) => console.error("Notification assignation échouée :", err));

    // La demande passe "en cours" dès qu'elle est assignée
    if (demande.statut === "en_attente") {
      await DemandeModel.updateStatut(demandeId, "en_cours");
    }

    return res.json({ message: "Demande assignée." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// POST /api/admin/demandes/:id/decision - valide ou rejette une demande,
// après avoir consulté les avis de tous les fonctionnaires assignés
async function decideDemande(req, res) {
  try {
    const demandeId = req.params.id;
    const { decision, commentaire } = req.body;

    if (!["validee", "rejetee"].includes(decision)) {
      return res.status(400).json({ message: "Décision invalide (validee/rejetee)." });
    }

    const demande = await DemandeModel.findById(demandeId);
    if (!demande) {
      return res.status(404).json({ message: "Demande introuvable." });
    }

    const decisionCreee = await DecisionModel.create({
      demandeId,
      adminId: req.user.id,
      decision,
      commentaire,
    });
    await DemandeModel.updateStatut(demandeId, decision);

    // Notifie le demandeur (ne bloque jamais la réponse si l'email échoue)
    notifierDecision(demande, decisionCreee).catch((err) =>
      console.error("Notification décision échouée :", err)
    );

    return res.json({ message: `Demande ${decision === "validee" ? "validée" : "rejetée"}.` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

module.exports = {
  listUsers,
  listFonctionnaires,
  listDemandes,
  assignDemande,
  decideDemande,
  createUser,
  updateUserRole,
  setUserActif,
  deleteUser,
};
