const { pool } = require("../config/db");

// mysql2 renvoie les colonnes JSON telles que MySQL les transmet, c'est-à-dire
// en texte brut (string), pas déjà converties en objet JS. Sans ce parsing
// explicite, tout le code qui attend un objet ({ type: "Polygon", ... })
// reçoit une chaîne de caractères à la place (et échoue silencieusement :
// ex. "Zone détectée" tombe toujours sur "Hors zone définie").
function parseParcelle(row) {
  if (row && typeof row.parcelle_geojson === "string") {
    try {
      row.parcelle_geojson = JSON.parse(row.parcelle_geojson);
    } catch {
      row.parcelle_geojson = null;
    }
  }
  return row;
}

const DemandeModel = {
  // Crée une nouvelle demande (par un user)
  async create({ userId, titre, description, typeConstruction, parcelleGeojson }) {
    const [result] = await pool.query(
      "INSERT INTO demandes (user_id, titre, description, type_construction, parcelle_geojson) VALUES (?, ?, ?, ?, ?)",
      [userId, titre, description, typeConstruction, JSON.stringify(parcelleGeojson)]
    );
    return {
      id: result.insertId,
      user_id: userId,
      titre,
      description,
      type_construction: typeConstruction,
      parcelle_geojson: parcelleGeojson,
      statut: "en_attente",
    };
  },

  // Liste les demandes d'un user précis
  async findByUser(userId) {
    const [rows] = await pool.query(
      "SELECT * FROM demandes WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );
    return rows.map(parseParcelle);
  },

  // Liste toutes les demandes (avec nom du demandeur), pour le fonctionnaire
  async findAll() {
    const [rows] = await pool.query(
      `SELECT d.*, u.nom AS demandeur_nom, u.email AS demandeur_email
       FROM demandes d
       JOIN users u ON u.id = d.user_id
       ORDER BY d.created_at DESC`
    );
    return rows.map(parseParcelle);
  },

  // Un sous-ensemble précis de demandes (ex: celles assignées à un fonctionnaire)
  async findByIds(ids) {
    if (!ids || ids.length === 0) return [];
    const [rows] = await pool.query(
      `SELECT d.*, u.nom AS demandeur_nom, u.email AS demandeur_email
       FROM demandes d
       JOIN users u ON u.id = d.user_id
       WHERE d.id IN (?)
       ORDER BY d.created_at DESC`,
      [ids]
    );
    return rows.map(parseParcelle);
  },

  // Une seule demande, avec infos du demandeur
  async findById(id) {
    const [rows] = await pool.query(
      `SELECT d.*, u.nom AS demandeur_nom, u.email AS demandeur_email
       FROM demandes d
       JOIN users u ON u.id = d.user_id
       WHERE d.id = ?`,
      [id]
    );
    return parseParcelle(rows[0]);
  },

  // Met à jour le statut d'une demande (ex: fonctionnaire -> en_cours)
  async updateStatut(id, statut) {
    await pool.query("UPDATE demandes SET statut = ? WHERE id = ?", [statut, id]);
  },

  async updateDocument(id, documentPath) {
    await pool.query("UPDATE demandes SET document_path = ? WHERE id = ?", [documentPath, id]);
  },
  
};

module.exports = DemandeModel;
