import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import ParcelleMap from "../components/ParcelleMap";

const STATUT_LABELS = {
  en_attente: "En attente",
  en_cours: "En cours d'examen",
  validee: "Validée",
  rejetee: "Rejetée",
};

const TYPES_CONSTRUCTION = [
  { value: "villa", label: "Villa / Résidence" },
  { value: "immeuble", label: "Immeuble résidentiel" },
  { value: "cafe", label: "Café" },
  { value: "hotel", label: "Hôtel" },
  { value: "hopital", label: "Hôpital" },
  { value: "restaurant", label: "Restaurant" },
  { value: "ferme", label: "Ferme / Exploitation agricole" },
  { value: "serre", label: "Serre agricole" },
];

function typeLabel(value) {
  return TYPES_CONSTRUCTION.find((t) => t.value === value)?.label || value;
}

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [typeConstruction, setTypeConstruction] = useState("");
  const [parcelle, setParcelle] = useState(null);
  const [mapKey, setMapKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState("");
  const [recherche, setRecherche] = useState("");
  const [tab, setTab] = useState("nouvelle");

  async function loadDemandes() {
    setLoading(true);
    try {
      const res = await api.get("/demandes/mine");
      setDemandes(res.data.demandes);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDemandes();
  }, []);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!parcelle) {
      setError("Veuillez dessiner le contour de la parcelle sur la carte avant d'envoyer.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/demandes", {
        titre,
        description,
        type_construction: typeConstruction,
        parcelle,
      });
      setTitre("");
      setDescription("");
      setTypeConstruction("");
      setParcelle(null);
      setMapKey((k) => k + 1);
      await loadDemandes();
      setShowSuccess(true);
      setTab("encours");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTelechargerDossier(demandeId) {
    try {
      const response = await api.get(`/demandes/${demandeId}/pdf`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const a = document.createElement("a");
        a.href = url;
        a.download = `dossier-demande-${demandeId}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    } catch (err) {
      setError("Impossible de télécharger le dossier.");
    }
  }

  const demandesFiltrees = demandes.filter((d) => {
    const q = recherche.trim().toLowerCase();
    if (!q) return true;
    return (
      d.titre?.toLowerCase().includes(q) ||
      d.description?.toLowerCase().includes(q) ||
      typeLabel(d.type_construction)?.toLowerCase().includes(q) ||
      STATUT_LABELS[d.statut]?.toLowerCase().includes(q)
    );
  });

  const enCours = demandesFiltrees.filter((d) => d.statut === "en_attente" || d.statut === "en_cours");
  const decidees = demandesFiltrees.filter((d) => d.statut === "validee" || d.statut === "rejetee");

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div className="dash-sidebar-brand">
          <span className="dash-sidebar-seal" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="22" height="22">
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
          <span className="dash-sidebar-wordmark">Guichet Guelmim</span>
        </div>

        <p className="dash-sidebar-eyebrow">Mon espace</p>
        <nav className="dash-sidebar-nav">
          <button
            className={tab === "nouvelle" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("nouvelle")}
          >
            <span className="dash-nav-icon" aria-hidden="true">➕</span>
            Nouvelle demande
          </button>
          <button
            className={tab === "encours" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("encours")}
          >
            <span className="dash-nav-icon" aria-hidden="true">📋</span>
            En cours d'examen ({enCours.length})
          </button>
          <button
            className={tab === "decidees" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("decidees")}
          >
            <span className="dash-nav-icon" aria-hidden="true">✅</span>
            Décidées ({decidees.length})
          </button>
        </nav>

        <div className="dash-sidebar-footer">
          <p className="dash-sidebar-user">
            {user?.nom}
            <span>Demandeur</span>
          </p>
          <button className="dash-sidebar-logout" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="dash-content">
        {tab === "nouvelle" && (
          <section className="card">
            <h2>Soumettre une nouvelle demande</h2>
            {error && <p className="error-msg">{error}</p>}
            <form className="demande-form" onSubmit={handleSubmit}>
              <label>
                Titre
                <input value={titre} onChange={(e) => setTitre(e.target.value)} required />
              </label>
              <label>
                Description
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  required
                />
              </label>

              <label>
                Type de construction
                <select
                  value={typeConstruction}
                  onChange={(e) => setTypeConstruction(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Choisissez un type
                  </option>
                  {TYPES_CONSTRUCTION.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Contour de la parcelle
                <span className="field-hint">
                  Dessinez le contour de votre parcelle avec l'outil polygone (icône en haut à droite de
                  la carte). Vous pouvez le modifier ou le supprimer avant d'envoyer.
                </span>
              </label>
              <ParcelleMap key={mapKey} value={parcelle} onChange={setParcelle} />

              <button type="submit" disabled={submitting}>
                {submitting ? "Envoi..." : "Envoyer la demande"}
              </button>
            </form>
          </section>
        )}

        {(tab === "encours" || tab === "decidees") && (
          <section className="card">
            <h2>{tab === "encours" ? `En cours d'examen (${enCours.length})` : `Décidées (${decidees.length})`}</h2>

            <input
              type="search"
              className="search-input"
              placeholder="🔍 Rechercher par titre, type ou statut..."
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />

            {loading && <p>Chargement...</p>}
            {!loading && (tab === "encours" ? enCours : decidees).length === 0 && (
              <p>{tab === "encours" ? "Aucune demande en cours d'examen." : "Aucune demande décidée pour le moment."}</p>
            )}

            <div className="demande-list">
              {(tab === "encours" ? enCours : decidees).map((d) => (
                <div key={d.id} className="demande-item">
                  <div className="demande-item-header">
                    <h3>{d.titre}</h3>
                    <span className={`statut-badge statut-${d.statut}`}>
                      {STATUT_LABELS[d.statut]}
                    </span>
                  </div>
                  <p className="demande-meta">{typeLabel(d.type_construction)}</p>
                  <p>{d.description}</p>

                  <button
                    type="button"
                    className="upload-btn"
                    onClick={() => handleTelechargerDossier(d.id)}
                  >
                    📄 Télécharger le dossier
                  </button>

                  {d.avis?.length > 0 && (
                    <div className="avis-block">
                      <strong>Avis {d.avis.length > 1 ? "des fonctionnaires" : "du fonctionnaire"} :</strong>
                      {d.avis.map((a) => (
                        <p key={a.id} className={`avis-${a.recommandation}`}>
                          {a.recommandation === "favorable" ? "✅ Favorable" : "❌ Défavorable"}
                          {a.commentaire ? ` — ${a.commentaire}` : ""}
                        </p>
                      ))}
                    </div>
                  )}

                  {d.decision && (
                    <div className="avis-block">
                      <strong>Décision de l'administration :</strong>
                      <p className={d.decision.decision === "validee" ? "avis-favorable" : "avis-defavorable"}>
                        {d.decision.decision === "validee" ? "✅ Demande validée" : "❌ Demande rejetée"}
                        {d.decision.commentaire ? ` — ${d.decision.commentaire}` : ""}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {showSuccess && (
        <div className="modal-overlay" onClick={() => setShowSuccess(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowSuccess(false)} aria-label="Fermer">
              ×
            </button>
            <div className="modal-icon modal-icon-success">✓</div>
            <h3>Demande envoyée</h3>
            <p>
              Votre demande a bien été transmise à l'administration. Vous pouvez suivre son
              avancement dans « En cours d'examen ».
            </p>
            <div className="modal-actions">
              <button className="btn-valider" onClick={() => setShowSuccess(false)}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
