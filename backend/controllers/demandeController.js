const { genererDossierPDF } = require("../utils/pdfDossier");
const DemandeModel = require("../models/demandeModel");
const AvisModel = require("../models/avisModel");
const DecisionModel = require("../models/decisionModel");
const { notifierNouvelleDemande } = require("../utils/notifications");

const TYPES_CONSTRUCTION_VALIDES = [
  "villa",
  "immeuble",
  "cafe",
  "hotel",
  "hopital",
  "restaurant",
  "ferme",
  "serre",
];

// Vérifie que la parcelle est bien un Polygon GeoJSON avec au moins 3 sommets
// (un contour fermé a besoin d'au moins 3 points distincts + le point de
// fermeture qui répète le premier).
function parcelleValide(parcelle) {
  if (!parcelle || typeof parcelle !== "object") return false;
  if (parcelle.type !== "Polygon") return false;
  if (!Array.isArray(parcelle.coordinates) || parcelle.coordinates.length === 0) return false;

  const anneauExterieur = parcelle.coordinates[0];
  if (!Array.isArray(anneauExterieur) || anneauExterieur.length < 4) return false;

  return anneauExterieur.every(
    (point) =>
      Array.isArray(point) &&
      point.length === 2 &&
      typeof point[0] === "number" &&
      typeof point[1] === "number"
  );
}

// POST /api/demandes - un user soumet une nouvelle demande
async function createDemande(req, res) {
  try {
    const { titre, description, type_construction, parcelle } = req.body;

    if (!titre || !description) {
      return res.status(400).json({ message: "Titre et description requis." });
    }
    if (!type_construction || !TYPES_CONSTRUCTION_VALIDES.includes(type_construction)) {
      return res.status(400).json({ message: "Type de construction invalide." });
    }
    if (!parcelleValide(parcelle)) {
      return res.status(400).json({ message: "Veuillez dessiner le contour de la parcelle sur la carte." });
    }

    const demande = await DemandeModel.create({
      userId: req.user.id,
      titre,
      description,
      typeConstruction: type_construction,
      parcelleGeojson: parcelle,
    });

    // Notifie les admins (ne bloque jamais la réponse si l'email échoue)
    notifierNouvelleDemande(demande).catch((err) =>
      console.error("Notification nouvelle demande échouée :", err)
    );

    return res.status(201).json({ message: "Demande soumise.", demande });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// GET /api/demandes/mine - le user voit ses propres demandes (+ avis + décision)
async function myDemandes(req, res) {
  try {
    const demandes = await DemandeModel.findByUser(req.user.id);
    const withDetails = await Promise.all(
      demandes.map(async (d) => ({
        ...d,
        avis: await AvisModel.findByDemande(d.id),
        decision: await DecisionModel.findByDemande(d.id),
      }))
    );
    return res.json({ demandes: withDetails });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// GET /api/demandes/:id/pdf - le demandeur télécharge le dossier de SA demande en PDF
async function telechargerDossier(req, res) {
  try {
    const demande = await DemandeModel.findById(req.params.id);

    if (!demande) {
      return res.status(404).json({ message: "Demande introuvable." });
    }
    if (demande.user_id !== req.user.id) {
      return res.status(403).json({ message: "Cette demande ne vous appartient pas." });
    }

    const avis = await AvisModel.findByDemande(demande.id);
    const decision = await DecisionModel.findByDemande(demande.id);

    genererDossierPDF(demande, avis, decision, res);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

module.exports = { createDemande, myDemandes, telechargerDossier  };
