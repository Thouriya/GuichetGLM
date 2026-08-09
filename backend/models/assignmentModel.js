const { pool } = require("../config/db");

const AssignmentModel = {
  // L'admin assigne une demande à un ou plusieurs fonctionnaires
  async assign(demandeId, fonctionnaireIds) {
    const values = fonctionnaireIds.map((fid) => [demandeId, fid]);
    // INSERT IGNORE : si un fonctionnaire est déjà assigné, on ne duplique pas
    await pool.query(
      "INSERT IGNORE INTO demande_fonctionnaires (demande_id, fonctionnaire_id) VALUES ?",
      [values]
    );
  },

  // Tous les fonctionnaires assignés à une demande, avec leur avis (null si pas encore donné)
  async findByDemande(demandeId) {
    const [rows] = await pool.query(
      `SELECT
         u.id AS fonctionnaire_id,
         u.nom AS fonctionnaire_nom,
         a.id AS avis_id,
         a.recommandation,
         a.commentaire,
         a.created_at AS avis_created_at
       FROM demande_fonctionnaires df
       JOIN users u ON u.id = df.fonctionnaire_id
       LEFT JOIN avis a ON a.demande_id = df.demande_id AND a.fonctionnaire_id = df.fonctionnaire_id
       WHERE df.demande_id = ?
       ORDER BY u.nom`,
      [demandeId]
    );
    return rows.map((r) => ({
      fonctionnaire_id: r.fonctionnaire_id,
      fonctionnaire_nom: r.fonctionnaire_nom,
      avis: r.avis_id
        ? {
            id: r.avis_id,
            recommandation: r.recommandation,
            commentaire: r.commentaire,
            created_at: r.avis_created_at,
          }
        : null,
    }));
  },

  // Est-ce que ce fonctionnaire est assigné à cette demande ?
  async isAssigned(demandeId, fonctionnaireId) {
    const [rows] = await pool.query(
      "SELECT 1 FROM demande_fonctionnaires WHERE demande_id = ? AND fonctionnaire_id = ?",
      [demandeId, fonctionnaireId]
    );
    return rows.length > 0;
  },

  // Les demandes assignées à un fonctionnaire précis
  async findDemandeIdsByFonctionnaire(fonctionnaireId) {
    const [rows] = await pool.query(
      "SELECT demande_id FROM demande_fonctionnaires WHERE fonctionnaire_id = ?",
      [fonctionnaireId]
    );
    return rows.map((r) => r.demande_id);
  },
};

module.exports = AssignmentModel;
