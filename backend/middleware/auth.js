const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");

// Vérifie que le token JWT est valide et attache l'utilisateur à req.user.
// On revérifie aussi en base que le compte existe encore et est actif :
// ça permet à une désactivation ou un changement de rôle par l'admin de
// prendre effet immédiatement, sans attendre l'expiration du token (7j).
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token manquant." });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await UserModel.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "Compte introuvable." });
    }
    if (!user.actif || user.supprime) {
      return res.status(403).json({ message: "Ce compte a été désactivé." });
    }

    req.user = { id: user.id, role: user.role, email: user.email };
    next();
  } catch (err) {
    console.error("Erreur requireAuth :", err.message);
    return res.status(401).json({ message: "Token invalide ou expiré." });
  }
}

// Vérifie que l'utilisateur connecté a l'un des rôles autorisés
// Usage : requireRole("admin") ou requireRole("admin", "fonctionnaire")
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user?.role)) {
      return res.status(403).json({ message: "Accès non autorisé pour ce rôle." });
    }
    next();
  };
}

// Alias conservé pour compatibilité
const requireAdmin = requireRole("admin");

module.exports = { requireAuth, requireAdmin, requireRole };
