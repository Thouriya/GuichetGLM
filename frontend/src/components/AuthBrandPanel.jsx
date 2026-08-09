import { Link } from "react-router-dom";

export default function AuthBrandPanel({ eyebrow, title, text }) {
  return (
    <div className="auth-brand">
      <div className="auth-brand-content">
        <Link to="/" className="auth-seal" aria-label="Retour à l'accueil">
          <svg viewBox="0 0 120 120" width="72" height="72">
            <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" strokeWidth="0.8" />
            <path
              d="M40 62l14 14 26-32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
        <Link to="/" className="auth-eyebrow auth-eyebrow-link">
          {eyebrow}
        </Link>
        <h1 className="auth-brand-title">{title}</h1>
        <p className="auth-brand-text">{text}</p>

        <ul className="auth-steps">
          <li>
            <span>01</span>Le demandeur soumet un dossier
          </li>
          <li>
            <span>02</span>Le fonctionnaire instruit et rend un avis
          </li>
          <li>
            <span>03</span>L'administration valide ou rejette
          </li>
        </ul>
      </div>
    </div>
  );
}