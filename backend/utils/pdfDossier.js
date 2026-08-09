const PDFDocument = require("pdfkit");

const STATUT_LABELS = {
  en_attente: "En attente",
  en_cours: "En cours d'examen",
  validee: "Validée",
  rejetee: "Rejetée",
};

// Génère le PDF du dossier d'une demande et l'envoie directement dans la
// réponse HTTP (res). `demande` doit contenir les colonnes de la table demandes.
function genererDossierPDF(demande, avis, decision, res) {
 
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="dossier-demande-${demande.id}.pdf"`
  );

  doc.pipe(res);

  doc
    .fontSize(18)
    .text("Guichet Guelmim - Dossier de demande", { align: "center" })
    .moveDown(1.5);

  doc.fontSize(11);

  const ligne = (label, valeur) => {
    doc.font("Helvetica-Bold").text(`${label} : `, { continued: true });
    doc.font("Helvetica").text(valeur ?? "-");
    doc.moveDown(0.5);
  };

  ligne("N° de demande", `#${demande.id}`);
  ligne("Titre", demande.titre);
  ligne("Type de construction", demande.type_construction);
  ligne("Statut", STATUT_LABELS[demande.statut] || demande.statut);
  ligne("Zone", demande.zone_id || "Non déterminée");
  ligne("Date de soumission", new Date(demande.created_at).toLocaleString("fr-FR"));
  ligne("Dernière mise à jour", new Date(demande.updated_at).toLocaleString("fr-FR"));

  doc.moveDown(1);
  doc.font("Helvetica-Bold").text("Description :");
  doc.font("Helvetica").text(demande.description || "-", { align: "justify" });


  // --- Contour de la parcelle (coordonnées GPS) ---
  if (demande.parcelle_geojson) {
    try {
      const geojson =
        typeof demande.parcelle_geojson === "string"
          ? JSON.parse(demande.parcelle_geojson)
          : demande.parcelle_geojson;

      const points = geojson?.coordinates?.[0] || [];

      if (points.length > 0) {
        doc.moveDown(1.2);
        doc
          .font("Helvetica-Bold")
          .fontSize(12)
          .fillColor("black")
          .text("Contour de la parcelle (coordonnées GPS) :");
        doc.moveDown(0.3);

        doc.font("Helvetica").fontSize(10);
        points.forEach((point, index) => {
          const [lng, lat] = point;
          doc.text(`Point ${index + 1} : ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
        });
      }
    } catch (err) {
      // GeoJSON invalide : on ignore simplement cette section, ça ne doit
      // jamais empêcher le reste du PDF de se générer.
      console.error("Parcelle illisible dans le PDF :", err);
    }
  }
  // --- Avis des fonctionnaires ---
  if (avis && avis.length > 0) {
    doc.moveDown(1.5);
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor("black")
      .text("Avis des fonctionnaires :");
    doc.moveDown(0.4);

    avis.forEach((a) => {
      const label = a.recommandation === "favorable" ? "Favorable" : "Défavorable";
      doc
        .font("Helvetica")
        .fontSize(11)
        .fillColor("black")
        .text(`${a.fonctionnaire_nom} — ${label}`);
      if (a.commentaire) {
        doc.font("Helvetica-Oblique").fontSize(10).text(a.commentaire);
      }
      doc.moveDown(0.3);
    });
  }

  // --- Décision finale ---
  if (decision) {
    doc.moveDown(1);
    const texteDecision = decision.decision === "validee" ? "VALIDÉE" : "REJETÉE";
    const couleur = decision.decision === "validee" ? "#2e7d32" : "#c62828";

    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(couleur)
      .text(`Décision finale : ${texteDecision}`);

    if (decision.commentaire) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("black")
        .text(decision.commentaire);
    }
    doc.fillColor("black");
  }

  doc.moveDown(2);
  doc
    .fontSize(9)
    .fillColor("gray")
    .text(`Document généré automatiquement le ${new Date().toLocaleString("fr-FR")}.`, {
      align: "center",
    });

  doc.end();
}

module.exports = { genererDossierPDF };