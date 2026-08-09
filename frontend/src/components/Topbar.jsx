const ROLE_LABELS = {
  admin: "Administrateur",
  fonctionnaire: "Fonctionnaire",
  user: "Utilisateur",
};

export default function Topbar({ title, user, onLogout }) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <span className="topbar-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="20" height="20">
            <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M10 16.5l4 4 8-9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div>
          <h1>{title}</h1>
          <p className="topbar-user">
            {user?.nom} · {ROLE_LABELS[user?.role] || user?.role}
          </p>
        </div>
      </div>
      <button className="btn-ghost" onClick={onLogout}>
        Déconnexion
      </button>
    </header>
  );
}
