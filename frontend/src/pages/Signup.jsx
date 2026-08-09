import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthBrandPanel from "../components/AuthBrandPanel";

const ROLES = [
  { value: "user", label: "Utilisateur" },
  { value: "fonctionnaire", label: "Fonctionnaire" },
  { value: "admin", label: "Admin" },
];

export default function Signup() {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await signup(nom, email, password, role);
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "fonctionnaire") navigate("/fonctionnaire");
      else navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'inscription.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <AuthBrandPanel
        eyebrow="Plateforme de demandes"
        title="Un dossier, trois regards, une décision."
        text="Créez votre compte pour déposer une demande, l'instruire, ou statuer dessus."
      />

      <div className="auth-form-panel">
        <form className="auth-card" onSubmit={handleSubmit}>
          <p className="auth-form-eyebrow">Bienvenue</p>
          <h2>Créer un compte</h2>

          {error && <p className="error-msg">{error}</p>}

          <label>
            Nom
            <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Votre nom complet" required />
          </label>

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              required
            />
          </label>

          <label>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6 caractères minimum"
              minLength={6}
              required
            />
          </label>

          <div>
            <span className="role-select-label">Rôle</span>
            <div className="role-select-bar">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={role === r.value ? "role-option active" : "role-option"}
                  onClick={() => setRole(r.value)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Création..." : "Créer mon compte"}
          </button>

          <p className="auth-switch">
            Déjà un compte ? <Link to="/login">Se connecter</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
