import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthBrandPanel from "../components/AuthBrandPanel";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "fonctionnaire") navigate("/fonctionnaire");
      else navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur de connexion.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <AuthBrandPanel
        eyebrow="Plateforme de demandes"
        title="Un dossier, trois regards, une décision."
        text="Suivez l'instruction de vos demandes du dépôt jusqu'à la décision finale."
      />

      <div className="auth-form-panel">
        <form className="auth-card" onSubmit={handleSubmit}>
          <p className="auth-form-eyebrow">Bon retour</p>
          <h2>Connexion</h2>

          {error && <p className="error-msg">{error}</p>}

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
              placeholder="••••••••"
              required
            />
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Connexion..." : "Se connecter"}
          </button>

          <p className="auth-switch">
            Pas encore de compte ? <Link to="/signup">Créer un compte</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
