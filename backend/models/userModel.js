const { pool } = require("../config/db");

const ROLES_VALIDES = ["user", "fonctionnaire", "admin"];

const UserModel = {
  // Trouve un utilisateur par email
  async findByEmail(email) {
    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    return rows[0];
  },

  // Trouve un utilisateur par id (sans le mot de passe)
  async findById(id) {
    const [rows] = await pool.query(
      "SELECT id, nom, email, role, actif, supprime, created_at FROM users WHERE id = ?",
      [id]
    );
    return rows[0];
  },

  // Crée un nouvel utilisateur
  async create({ nom, email, hashedPassword, role = "user" }) {
    const [result] = await pool.query(
      "INSERT INTO users (nom, email, password, role) VALUES (?, ?, ?, ?)",
      [nom, email, hashedPassword, role]
    );
    return { id: result.insertId, nom, email, role, actif: true, supprime: false };
  },

  // Liste tous les utilisateurs (réservé Admin) - les comptes supprimés
  // (suppression douce) n'apparaissent plus dans la liste
  async findAll() {
    const [rows] = await pool.query(
      "SELECT id, nom, email, role, actif, created_at FROM users WHERE supprime = FALSE ORDER BY created_at DESC"
    );
    return rows;
  },

  // Change le rôle d'un utilisateur
  async updateRole(id, role) {
    await pool.query("UPDATE users SET role = ? WHERE id = ?", [role, id]);
  },

  // Active ou désactive un compte (empêche la connexion sans supprimer les données)
  async setActif(id, actif) {
    await pool.query("UPDATE users SET actif = ? WHERE id = ?", [actif, id]);
  },

  // "Supprime" un compte : suppression DOUCE uniquement. Le compte n'est
  // jamais retiré de la base (on garde l'historique des demandes/avis/
  // décisions liés) ; il est simplement marqué supprime=TRUE et actif=FALSE,
  // ce qui le masque de la liste et bloque toute connexion.
  async remove(id) {
    await pool.query("UPDATE users SET supprime = TRUE, actif = FALSE WHERE id = ?", [id]);
  },

  // Combien d'admins actifs (et non supprimés) existent, en excluant
  // éventuellement un id donné (utile pour ne jamais se retrouver sans
  // aucun admin utilisable)
  async countActiveAdmins(excludeId = null) {
    const [rows] = await pool.query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND actif = TRUE AND supprime = FALSE AND id != ?",
      [excludeId || 0]
    );
    return rows[0].total;
  },
};

module.exports = UserModel;
module.exports.ROLES_VALIDES = ROLES_VALIDES;

