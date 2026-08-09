const { pool } = require("../config/db");

const DecisionModel = {
  // L'admin enregistre sa décision finale sur une demande
  async create({ demandeId, adminId, decision, commentaire }) {
    const [result] = await pool.query(
      "INSERT INTO decisions (demande_id, admin_id, decision, commentaire) VALUES (?, ?, ?, ?)",
      [demandeId, adminId, decision, commentaire || null]
    );
    return { id: result.insertId, demandeId, adminId, decision, commentaire };
  },

  // Dernière décision prise sur une demande (avec le nom de l'admin)
  async findByDemande(demandeId) {
    const [rows] = await pool.query(
      `SELECT dc.*, u.nom AS admin_nom
       FROM decisions dc
       JOIN users u ON u.id = dc.admin_id
       WHERE dc.demande_id = ?
       ORDER BY dc.created_at DESC
       LIMIT 1`,
      [demandeId]
    );
    return rows[0] || null;
  },
};

module.exports = DecisionModel;
