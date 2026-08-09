const { pool } = require("../config/db");

const AvisModel = {
  // Le fonctionnaire ajoute un avis sur une demande
  async create({ demandeId, fonctionnaireId, recommandation, commentaire }) {
    const [result] = await pool.query(
      "INSERT INTO avis (demande_id, fonctionnaire_id, recommandation, commentaire) VALUES (?, ?, ?, ?)",
      [demandeId, fonctionnaireId, recommandation, commentaire || null]
    );
    return { id: result.insertId, demandeId, fonctionnaireId, recommandation, commentaire };
  },

  // Tous les avis liés à une demande (avec nom du fonctionnaire)
  async findByDemande(demandeId) {
    const [rows] = await pool.query(
      `SELECT a.*, u.nom AS fonctionnaire_nom
       FROM avis a
       JOIN users u ON u.id = a.fonctionnaire_id
       WHERE a.demande_id = ?
       ORDER BY a.created_at DESC`,
      [demandeId]
    );
    return rows;
  },
};

module.exports = AvisModel;
