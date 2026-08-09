const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");

function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

const ALLOWED_ROLES = ["user", "fonctionnaire", "admin"];

// POST /api/auth/signup
async function signup(req, res) {
  try {
    const { nom, email, password, role } = req.body;

    if (!nom || !email || !password) {
      return res.status(400).json({ message: "Tous les champs sont requis." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Le mot de passe doit contenir au moins 6 caractères." });
    }

    const finalRole = ALLOWED_ROLES.includes(role) ? role : "user";

    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ message: "Cet email est déjà utilisé." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await UserModel.create({ nom, email, hashedPassword, role: finalRole });

    const token = generateToken(user);
    return res.status(201).json({
      message: "Compte créé avec succès.",
      token,
      user: { id: user.id, nom: user.nom, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email et mot de passe requis." });
    }

    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Identifiants invalides." });
    }

    if (!user.actif || user.supprime) {
      return res.status(403).json({ message: "Ce compte a été désactivé. Contactez un administrateur." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: "Identifiants invalides." });
    }

    const token = generateToken(user);
    return res.json({
      message: "Connexion réussie.",
      token,
      user: { id: user.id, nom: user.nom, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

// GET /api/auth/me
async function me(req, res) {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });
    return res.json({ user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Erreur serveur." });
  }
}

module.exports = { signup, login, me };
