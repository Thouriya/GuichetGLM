import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import ParcelleMap from "../components/ParcelleMap";
import { ZONES, getZoneForParcelle } from "../data/zones";

const STATUT_LABELS = {
  en_attente: "En attente",
  en_cours: "En cours d'examen",
  validee: "Validée",
  rejetee: "Rejetée",
};

export default function FonctionnaireDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formState, setFormState] = useState({}); // { [demandeId]: { recommandation, commentaire } }
  const [recherche, setRecherche] = useState("");
  const [tab, setTab] = useState("encours");

  async function loadDemandes() {
    setLoading(true);
    try {
      const res = await api.get("/fonctionnaire/demandes");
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

  function updateForm(demandeId, field, value) {
    setFormState((prev) => ({
      ...prev,
      [demandeId]: { ...prev[demandeId], [field]: value },
    }));
  }

  async function handleGiveAvis(demandeId) {
    const { recommandation, commentaire } = formState[demandeId] || {};
    if (!recommandation) {
      setError("Choisissez Favorable ou Défavorable.");
      return;
    }
    try {
      await api.post(`/fonctionnaire/demandes/${demandeId}/avis`, { recommandation, commentaire });
      await loadDemandes();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi de l'avis.");
    }
  }

  function correspond(d) {
    const q = recherche.trim().toLowerCase();
    if (!q) return true;
    return (
      d.titre?.toLowerCase().includes(q) ||
      d.description?.toLowerCase().includes(q) ||
      d.demandeur_nom?.toLowerCase().includes(q) ||
      d.demandeur_email?.toLowerCase().includes(q) ||
      STATUT_LABELS[d.statut]?.toLowerCase().includes(q)
    );
  }

  const aExaminer = demandes.filter((d) => (d.statut === "en_attente" || d.statut === "en_cours") && correspond(d));
  const dejaTraitees = demandes.filter((d) => (d.statut === "validee" || d.statut === "rejetee") && correspond(d));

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

        <p className="dash-sidebar-eyebrow">Espace fonctionnaire</p>
        <nav className="dash-sidebar-nav">
          <button
            className={tab === "encours" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("encours")}
          >
            <span className="dash-nav-icon" aria-hidden="true">📋</span>
            En cours d'examen ({aExaminer.length})
          </button>
          <button
            className={tab === "decidees" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("decidees")}
          >
            <span className="dash-nav-icon" aria-hidden="true">✅</span>
            Décidées ({dejaTraitees.length})
          </button>
        </nav>

        <div className="dash-sidebar-footer">
          <p className="dash-sidebar-user">
            {user?.nom}
            <span>Fonctionnaire</span>
          </p>
          <button className="dash-sidebar-logout" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="dash-content">
        <input
          type="search"
          className="search-input"
          placeholder="🔍 Rechercher par titre, demandeur ou statut..."
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />

        {error && <p className="error-msg">{error}</p>}
        {loading && <p>Chargement...</p>}

        {tab === "encours" && !loading && (
          <section className="card">
            <h2>En cours d'examen ({aExaminer.length})</h2>

            {aExaminer.length > 0 && (
              <div className="zone-legend">
                <span className="zone-legend-label">Zones :</span>
                {ZONES.map((z) => (
                  <span key={z.id} className="zone-legend-item">
                    <span className="zone-legend-dot" style={{ background: z.couleur }} />
                    {z.nom}
                  </span>
                ))}
              </div>
            )}

            <div className="demande-list">
              {aExaminer.map((d) => {
                const zone = getZoneForParcelle(d.parcelle_geojson, ZONES);
                return (
                <div key={d.id} className="demande-item">
                  <div className="demande-item-header">
                    <h3>{d.titre}</h3>
                    <span className={`statut-badge statut-${d.statut}`}>
                      {STATUT_LABELS[d.statut]}
                    </span>
                  </div>
                  <p className="demande-meta">
                    Par {d.demandeur_nom} ({d.demandeur_email})
                  </p>
                  <p>{d.description}</p>

                  {d.parcelle_geojson && (
                    <div className="parcelle-with-zone">
                      <ParcelleMap value={d.parcelle_geojson} zones={ZONES} readOnly height={280} />
                      <p className="zone-detectee">
                        Zone détectée :{" "}
                        {zone ? (
                          <span className="zone-detectee-badge" style={{ background: zone.couleur }}>
                            {zone.nom}
                          </span>
                        ) : (
                          <span className="zone-detectee-badge zone-detectee-inconnue">
                            Hors zone définie
                          </span>
                        )}
                      </p>
                    </div>
                  )}

                  {d.avis?.length > 0 && (
                    <div className="avis-block">
                      <strong>Avis déjà donnés :</strong>
                      {d.avis.map((a) => (
                        <p key={a.id} className={`avis-${a.recommandation}`}>
                          {a.fonctionnaire_nom} —{" "}
                          {a.recommandation === "favorable" ? "✅ Favorable" : "❌ Défavorable"}
                          {a.commentaire ? ` — ${a.commentaire}` : ""}
                        </p>
                      ))}
                    </div>
                  )}

                  {d.avis?.some((a) => a.fonctionnaire_id === user.id) ? (
                    <p className="demande-meta">Vous avez déjà donné votre avis sur cette demande.</p>
                  ) : (
                    <div className="avis-form">
                      <label>
                        <input
                          type="radio"
                          name={`reco-${d.id}`}
                          onChange={() => updateForm(d.id, "recommandation", "favorable")}
                        />{" "}
                        Favorable
                      </label>
                      <label>
                        <input
                          type="radio"
                          name={`reco-${d.id}`}
                          onChange={() => updateForm(d.id, "recommandation", "defavorable")}
                        />{" "}
                        Défavorable
                      </label>
                      <textarea
                        placeholder="Commentaire pour l'admin (optionnel)"
                        rows={2}
                        onChange={(e) => updateForm(d.id, "commentaire", e.target.value)}
                      />
                      <button onClick={() => handleGiveAvis(d.id)}>Envoyer l'avis</button>
                    </div>
                  )}
                </div>
                );
              })}
              {aExaminer.length === 0 && !loading && <p>Aucune demande à examiner.</p>}
            </div>
          </section>
        )}

        {tab === "decidees" && !loading && (
          <section className="card">
            <h2>Décidées ({dejaTraitees.length})</h2>
            <div className="demande-list">
              {dejaTraitees.map((d) => (
                <div key={d.id} className="demande-item">
                  <div className="demande-item-header">
                    <h3>{d.titre}</h3>
                    <span className={`statut-badge statut-${d.statut}`}>
                      {STATUT_LABELS[d.statut]}
                    </span>
                  </div>
                  <p className="demande-meta">Par {d.demandeur_nom}</p>
                </div>
              ))}
              {dejaTraitees.length === 0 && <p>Aucune demande décidée pour le moment.</p>}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
