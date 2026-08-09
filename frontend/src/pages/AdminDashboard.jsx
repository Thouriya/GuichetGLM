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

const DEMANDES_PER_PAGE = 30;

// Petit composant de pagination réutilisable pour les listes de demandes
function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="pagination">
      <button onClick={() => onChange(Math.max(1, page - 1))} disabled={page === 1}>
        ← Précédent
      </button>
      <span>
        Page {page} / {totalPages}
      </span>
      <button onClick={() => onChange(Math.min(totalPages, page + 1))} disabled={page === totalPages}>
        Suivant →
      </button>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("aassigner");

  const [users, setUsers] = useState([]);
  const [fonctionnaires, setFonctionnaires] = useState([]);
  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Sélection en cours (checkboxes) pour l'assignation : { [demandeId]: Set(fonctionnaireIds) }
  const [selection, setSelection] = useState({});
  const [decisionComments, setDecisionComments] = useState({});
  const [fonctionnaireSearch, setFonctionnaireSearch] = useState("");

  // Recherche/filtre/pagination pour la liste des utilisateurs
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("tous");
  const [userPage, setUserPage] = useState(1);
  const USERS_PER_PAGE = 10;

  // Pagination pour les 3 listes de demandes
  const [aAssignerPage, setAAssignerPage] = useState(1);
  const [enCoursPage, setEnCoursPage] = useState(1);
  const [traiteesPage, setTraiteesPage] = useState(1);

  // Recherche pour la liste des demandes (les 3 groupes)
  const [demandeSearch, setDemandeSearch] = useState("");

  // Confirmation avant de valider/rejeter une demande
  const [confirmDecision, setConfirmDecision] = useState(null); // { demandeId, decision, titre }

  // Création d'un compte depuis l'admin
  const [newAccount, setNewAccount] = useState({ nom: "", email: "", password: "", role: "user" });
  const [creatingAccount, setCreatingAccount] = useState(false);

  // Confirmation avant une action sensible sur un compte (changement de
  // rôle, désactivation, suppression)
  const [confirmAccountAction, setConfirmAccountAction] = useState(null);
  // { type: "role" | "deactivate" | "delete", userId, nom, newRole? }

  async function loadAll() {
    setLoading(true);
    try {
      const [usersRes, foncRes, demandesRes] = await Promise.all([
        api.get("/admin/users"),
        api.get("/admin/fonctionnaires"),
        api.get("/admin/demandes"),
      ]);
      setUsers(usersRes.data.users);
      setFonctionnaires(foncRes.data.fonctionnaires);
      setDemandes(demandesRes.data.demandes);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function toggleFonctionnaire(demandeId, fonctionnaireId) {
    setSelection((prev) => {
      const current = new Set(prev[demandeId] || []);
      if (current.has(fonctionnaireId)) {
        current.delete(fonctionnaireId);
      } else {
        current.add(fonctionnaireId);
      }
      return { ...prev, [demandeId]: current };
    });
  }

  async function handleAssign(demandeId) {
    const chosen = Array.from(selection[demandeId] || []);
    if (chosen.length === 0) {
      setError("Choisissez au moins un fonctionnaire à assigner.");
      return;
    }
    try {
      await api.post(`/admin/demandes/${demandeId}/assign`, { fonctionnaireIds: chosen });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'assignation.");
    }
  }

  function requestDecision(demande, decision) {
    setConfirmDecision({ demandeId: demande.id, decision, titre: demande.titre });
  }

  async function handleDecision(demandeId, decision) {
    try {
      await api.post(`/admin/demandes/${demandeId}/decision`, {
        decision,
        commentaire: decisionComments[demandeId] || "",
      });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la décision.");
    } finally {
      setConfirmDecision(null);
    }
  }

  async function handleCreateAccount(e) {
    e.preventDefault();
    setError("");
    setCreatingAccount(true);
    try {
      await api.post("/admin/users", newAccount);
      setNewAccount({ nom: "", email: "", password: "", role: "user" });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la création du compte.");
    } finally {
      setCreatingAccount(false);
    }
  }

  function requestRoleChange(u, newRole) {
    if (newRole === u.role) return;
    setConfirmAccountAction({ type: "role", userId: u.id, nom: u.nom, newRole });
  }

  function requestDeactivate(u) {
    setConfirmAccountAction({ type: "deactivate", userId: u.id, nom: u.nom });
  }

  async function handleReactivate(u) {
    setError("");
    try {
      await api.patch(`/admin/users/${u.id}/actif`, { actif: true });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la réactivation.");
    }
  }

  function requestDelete(u) {
    setConfirmAccountAction({ type: "delete", userId: u.id, nom: u.nom });
  }

  async function confirmPendingAccountAction() {
    if (!confirmAccountAction) return;
    const { type, userId, newRole } = confirmAccountAction;
    setError("");
    try {
      if (type === "role") {
        await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      } else if (type === "deactivate") {
        await api.patch(`/admin/users/${userId}/actif`, { actif: false });
      } else if (type === "delete") {
        await api.delete(`/admin/users/${userId}`);
      }
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de l'opération.");
    } finally {
      setConfirmAccountAction(null);
    }
  }

  // 3 groupes : à assigner (pas encore de fonctionnaire), en cours d'examen
  // (assignée, en attente des avis / de la décision), et déjà décidées.
  const demandeSearchQ = demandeSearch.trim().toLowerCase();
  const demandesFiltrees = demandes.filter((d) => {
    if (!demandeSearchQ) return true;
    return (
      d.titre?.toLowerCase().includes(demandeSearchQ) ||
      d.description?.toLowerCase().includes(demandeSearchQ) ||
      d.demandeur_nom?.toLowerCase().includes(demandeSearchQ) ||
      d.demandeur_email?.toLowerCase().includes(demandeSearchQ) ||
      STATUT_LABELS[d.statut]?.toLowerCase().includes(demandeSearchQ)
    );
  });

  const aAssigner = demandesFiltrees.filter((d) => d.statut === "en_attente");
  const enCours = demandesFiltrees.filter((d) => d.statut === "en_cours");
  const traitees = demandesFiltrees.filter((d) => d.statut === "validee" || d.statut === "rejetee");

  // Pagination : on borne la page courante au nombre de pages réel (utile si
  // la liste rétrécit, ex. après une assignation ou une décision).
  const totalAAssignerPages = Math.max(1, Math.ceil(aAssigner.length / DEMANDES_PER_PAGE));
  const aAssignerPageSafe = Math.min(aAssignerPage, totalAAssignerPages);
  const aAssignerView = aAssigner.slice(
    (aAssignerPageSafe - 1) * DEMANDES_PER_PAGE,
    aAssignerPageSafe * DEMANDES_PER_PAGE
  );

  const totalEnCoursPages = Math.max(1, Math.ceil(enCours.length / DEMANDES_PER_PAGE));
  const enCoursPageSafe = Math.min(enCoursPage, totalEnCoursPages);
  const enCoursView = enCours.slice(
    (enCoursPageSafe - 1) * DEMANDES_PER_PAGE,
    enCoursPageSafe * DEMANDES_PER_PAGE
  );

  const totalTraiteesPages = Math.max(1, Math.ceil(traitees.length / DEMANDES_PER_PAGE));
  const traiteesPageSafe = Math.min(traiteesPage, totalTraiteesPages);
  const traiteesView = traitees.slice(
    (traiteesPageSafe - 1) * DEMANDES_PER_PAGE,
    traiteesPageSafe * DEMANDES_PER_PAGE
  );

  const fonctionnairesFiltres = fonctionnaires.filter((f) =>
    f.nom.toLowerCase().includes(fonctionnaireSearch.trim().toLowerCase())
  );

  const usersFiltres = users.filter((u) => {
    const matchRole = roleFilter === "tous" || u.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchSearch = !q || u.nom.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });
  const totalUserPages = Math.max(1, Math.ceil(usersFiltres.length / USERS_PER_PAGE));
  const usersPage = usersFiltres.slice(
    (userPage - 1) * USERS_PER_PAGE,
    userPage * USERS_PER_PAGE
  );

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

        <p className="dash-sidebar-eyebrow">Espace admin</p>
        <nav className="dash-sidebar-nav">
          <button
            className={tab === "aassigner" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("aassigner")}
          >
            <span className="dash-nav-icon" aria-hidden="true">📥</span>
            À assigner ({aAssigner.length})
          </button>
          <button
            className={tab === "encours" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("encours")}
          >
            <span className="dash-nav-icon" aria-hidden="true">📋</span>
            En cours d'examen ({enCours.length})
          </button>
          <button
            className={tab === "historique" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("historique")}
          >
            <span className="dash-nav-icon" aria-hidden="true">🗂️</span>
            Historique des décisions ({traitees.length})
          </button>
          <button
            className={tab === "creer-compte" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("creer-compte")}
          >
            <span className="dash-nav-icon" aria-hidden="true">➕</span>
            Créer un compte
          </button>
          <button
            className={tab === "users" ? "dash-nav-item active" : "dash-nav-item"}
            onClick={() => setTab("users")}
          >
            <span className="dash-nav-icon" aria-hidden="true">👥</span>
            Utilisateurs
          </button>
        </nav>

        <div className="dash-sidebar-footer">
          <p className="dash-sidebar-user">
            {user?.nom}
            <span>Administrateur</span>
          </p>
          <button className="dash-sidebar-logout" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="dash-content">
        {error && <p className="error-msg">{error}</p>}

        {loading && <p>Chargement...</p>}

      {["aassigner", "encours", "historique"].includes(tab) && !loading && (
        <>
          <input
            type="search"
            className="search-input"
            placeholder="🔍 Rechercher par titre, demandeur ou statut..."
            value={demandeSearch}
            onChange={(e) => {
              setDemandeSearch(e.target.value);
              setAAssignerPage(1);
              setEnCoursPage(1);
              setTraiteesPage(1);
            }}
          />

          {demandes.some((d) => d.parcelle_geojson) && (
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

          {tab === "aassigner" && (
          <section className="card">
            <h2>À assigner à un fonctionnaire ({aAssigner.length})</h2>
            {aAssigner.length === 0 && <p>Aucune nouvelle demande à assigner.</p>}
            <div className="demande-list">
              {aAssignerView.map((d) => (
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
                  <p className="demande-meta">{typeLabel(d.type_construction)}</p>
                  <p>{d.description}</p>

                  {d.parcelle_geojson && (
                    <div className="parcelle-with-zone">
                      <ParcelleMap value={d.parcelle_geojson} zones={ZONES} readOnly height={220} />
                      <p className="zone-detectee">
                        Zone détectée :{" "}
                        {(() => {
                          const zone = getZoneForParcelle(d.parcelle_geojson, ZONES);
                          return zone ? (
                            <span className="zone-detectee-badge" style={{ background: zone.couleur }}>
                              {zone.nom}
                            </span>
                          ) : (
                            <span className="zone-detectee-badge zone-detectee-inconnue">
                              Hors zone définie
                            </span>
                          );
                        })()}
                      </p>
                    </div>
                  )}

                  <p className="demande-meta">
                    Choisissez un ou plusieurs fonctionnaires pour examiner cette demande
                    {selection[d.id]?.size > 0 ? ` (${selection[d.id].size} sélectionné(s))` : ""} :
                  </p>

                  {fonctionnaires.length === 0 ? (
                    <p className="demande-meta">Aucun compte fonctionnaire n'existe encore.</p>
                  ) : (
                    <>
                      {fonctionnaires.length > 6 && (
                        <input
                          type="text"
                          className="fonctionnaire-search"
                          placeholder="Rechercher un fonctionnaire..."
                          value={fonctionnaireSearch}
                          onChange={(e) => setFonctionnaireSearch(e.target.value)}
                        />
                      )}
                      <div className="fonctionnaire-checklist">
                        {fonctionnairesFiltres.length === 0 && (
                          <p className="demande-meta">Aucun fonctionnaire ne correspond à "{fonctionnaireSearch}".</p>
                        )}
                        {fonctionnairesFiltres.map((f) => (
                          <label key={f.id} className="fonctionnaire-check">
                            <input
                              type="checkbox"
                              checked={selection[d.id]?.has(f.id) || false}
                              onChange={() => toggleFonctionnaire(d.id, f.id)}
                            />
                            {f.nom}
                          </label>
                        ))}
                      </div>
                    </>
                  )}

                  <button onClick={() => handleAssign(d.id)} disabled={fonctionnaires.length === 0}>
                    Assigner
                  </button>
                </div>
              ))}
            </div>
            <Pagination
              page={aAssignerPageSafe}
              totalPages={totalAAssignerPages}
              onChange={setAAssignerPage}
            />
          </section>
          )}

          {tab === "encours" && (
          <section className="card">
            <h2>En cours d'examen ({enCours.length})</h2>
            {enCours.length === 0 && <p>Aucune demande en cours d'examen.</p>}
            <div className="demande-list">
              {enCoursView.map((d) => {
                const nbAvis = d.assignations.filter((a) => a.avis).length;
                const nbAssignes = d.assignations.length;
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
                    <p className="demande-meta">{typeLabel(d.type_construction)}</p>
                    <p>{d.description}</p>

                    {d.parcelle_geojson && (
                      <div className="parcelle-with-zone">
                        <ParcelleMap value={d.parcelle_geojson} zones={ZONES} readOnly height={220} />
                        <p className="zone-detectee">
                          Zone détectée :{" "}
                          {(() => {
                            const zone = getZoneForParcelle(d.parcelle_geojson, ZONES);
                            return zone ? (
                              <span className="zone-detectee-badge" style={{ background: zone.couleur }}>
                                {zone.nom}
                              </span>
                            ) : (
                              <span className="zone-detectee-badge zone-detectee-inconnue">
                                Hors zone définie
                              </span>
                            );
                          })()}
                        </p>
                      </div>
                    )}

                    <p className="demande-meta">
                      Avis reçus : {nbAvis} / {nbAssignes}
                    </p>

                    <div className="avis-block">
                      <strong>Fonctionnaires assignés :</strong>
                      {d.assignations.map((a) => (
                        <p
                          key={a.fonctionnaire_id}
                          className={a.avis ? `avis-${a.avis.recommandation}` : "demande-meta"}
                        >
                          {a.fonctionnaire_nom} —{" "}
                          {a.avis
                            ? `${a.avis.recommandation === "favorable" ? "✅ Favorable" : "❌ Défavorable"}${
                                a.avis.commentaire ? ` — ${a.avis.commentaire}` : ""
                              }`
                            : "en attente d'avis"}
                        </p>
                      ))}
                    </div>

                    <textarea
                      className="decision-comment"
                      placeholder="Commentaire pour le demandeur (optionnel)"
                      value={decisionComments[d.id] || ""}
                      onChange={(e) =>
                        setDecisionComments((prev) => ({ ...prev, [d.id]: e.target.value }))
                      }
                      rows={2}
                    />

                    <div className="decision-actions">
                      <button className="btn-valider" onClick={() => requestDecision(d, "validee")}>
                        Valider
                      </button>
                      <button className="btn-rejeter" onClick={() => requestDecision(d, "rejetee")}>
                        Rejeter
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination
              page={enCoursPageSafe}
              totalPages={totalEnCoursPages}
              onChange={setEnCoursPage}
            />
          </section>
          )}

          {tab === "historique" && (
          <section className="card">
            <h2>Historique des décisions ({traitees.length})</h2>
            <div className="demande-list">
              {traiteesView.map((d) => (
                <div key={d.id} className="demande-item">
                  <div className="demande-item-header">
                    <h3>{d.titre}</h3>
                    <span className={`statut-badge statut-${d.statut}`}>
                      {STATUT_LABELS[d.statut]}
                    </span>
                  </div>
                  <p className="demande-meta">Par {d.demandeur_nom}</p>
                  <p className="demande-meta">{typeLabel(d.type_construction)}</p>

                  {d.parcelle_geojson && (
                    <div className="parcelle-with-zone">
                      <ParcelleMap value={d.parcelle_geojson} zones={ZONES} readOnly height={220} />
                      <p className="zone-detectee">
                        Zone détectée :{" "}
                        {(() => {
                          const zone = getZoneForParcelle(d.parcelle_geojson, ZONES);
                          return zone ? (
                            <span className="zone-detectee-badge" style={{ background: zone.couleur }}>
                              {zone.nom}
                            </span>
                          ) : (
                            <span className="zone-detectee-badge zone-detectee-inconnue">
                              Hors zone définie
                            </span>
                          );
                        })()}
                      </p>
                    </div>
                  )}

                  {d.decision?.commentaire && (
                    <p className="demande-meta">Votre commentaire : {d.decision.commentaire}</p>
                  )}
                </div>
              ))}
            </div>
            <Pagination
              page={traiteesPageSafe}
              totalPages={totalTraiteesPages}
              onChange={setTraiteesPage}
            />
          </section>
          )}
        </>
      )}

      {tab === "creer-compte" && !loading && (
        <section className="card">
          <h2>Créer un compte</h2>
          <form className="new-account-form" onSubmit={handleCreateAccount}>
            <label>
              Nom
              <input
                value={newAccount.nom}
                onChange={(e) => setNewAccount((prev) => ({ ...prev, nom: e.target.value }))}
                required
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={newAccount.email}
                onChange={(e) => setNewAccount((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </label>
            <label>
              Mot de passe
              <input
                type="password"
                value={newAccount.password}
                onChange={(e) => setNewAccount((prev) => ({ ...prev, password: e.target.value }))}
                minLength={6}
                required
              />
            </label>
            <label>
              Rôle
              <select
                value={newAccount.role}
                onChange={(e) => setNewAccount((prev) => ({ ...prev, role: e.target.value }))}
              >
                <option value="user">User</option>
                <option value="fonctionnaire">Fonctionnaire</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <button type="submit" disabled={creatingAccount}>
              {creatingAccount ? "Création..." : "Créer le compte"}
            </button>
          </form>
        </section>
      )}

      {tab === "users" && !loading && (
        <>
          <section className="card">
            <h2>Liste des utilisateurs ({usersFiltres.length})</h2>

            <div className="users-toolbar">
              <input
                type="text"
                placeholder="Rechercher par nom ou email..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                className="users-search"
              />
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setUserPage(1);
                }}
                className="users-role-filter"
              >
                <option value="tous">Tous les rôles</option>
                <option value="user">User</option>
                <option value="fonctionnaire">Fonctionnaire</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {usersFiltres.length === 0 ? (
              <p>Aucun utilisateur ne correspond à ces critères.</p>
            ) : (
              <>
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Nom</th>
                      <th>Email</th>
                      <th>Rôle</th>
                      <th>Statut</th>
                      <th>Créé le</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersPage.map((u) => {
                      const soiMeme = u.id === user.id;
                      return (
                        <tr key={u.id}>
                          <td>{u.id}</td>
                          <td>{u.nom}</td>
                          <td>{u.email}</td>
                          <td>
                            <select
                              value={u.role}
                              disabled={soiMeme}
                              onChange={(e) => requestRoleChange(u, e.target.value)}
                            >
                              <option value="user">User</option>
                              <option value="fonctionnaire">Fonctionnaire</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td>
                            <span className={`statut-badge ${u.actif ? "statut-validee" : "statut-rejetee"}`}>
                              {u.actif ? "Actif" : "Désactivé"}
                            </span>
                          </td>
                          <td>{new Date(u.created_at).toLocaleDateString()}</td>
                          <td className="users-actions">
                            {soiMeme ? (
                              <span className="demande-meta">Votre compte</span>
                            ) : (
                              <>
                                {u.actif ? (
                                  <button className="btn-rejeter" onClick={() => requestDeactivate(u)}>
                                    Désactiver
                                  </button>
                                ) : (
                                  <button className="btn-valider" onClick={() => handleReactivate(u)}>
                                    Réactiver
                                  </button>
                                )}
                                <button className="btn-supprimer" onClick={() => requestDelete(u)}>
                                  Supprimer
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {totalUserPages > 1 && (
                  <div className="pagination">
                    <button
                      onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      disabled={userPage === 1}
                    >
                      ← Précédent
                    </button>
                    <span>
                      Page {userPage} / {totalUserPages}
                    </span>
                    <button
                      onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                      disabled={userPage === totalUserPages}
                    >
                      Suivant →
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}

      {confirmDecision && (
        <div className="modal-overlay" onClick={() => setConfirmDecision(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setConfirmDecision(null)} aria-label="Fermer">
              ×
            </button>
            <h3>Confirmer la décision</h3>
            <p>
              Voulez-vous vraiment{" "}
              <strong>{confirmDecision.decision === "validee" ? "valider" : "rejeter"}</strong> la
              demande « {confirmDecision.titre} » ? Cette action est définitive et le demandeur en
              sera informé.
            </p>
            <div className="modal-actions">
              <button className="btn-annuler" onClick={() => setConfirmDecision(null)}>
                Annuler
              </button>
              <button
                className={confirmDecision.decision === "validee" ? "btn-valider" : "btn-rejeter"}
                onClick={() => handleDecision(confirmDecision.demandeId, confirmDecision.decision)}
              >
                {confirmDecision.decision === "validee" ? "Oui, valider" : "Oui, rejeter"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmAccountAction && (
        <div className="modal-overlay" onClick={() => setConfirmAccountAction(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setConfirmAccountAction(null)}
              aria-label="Fermer"
            >
              ×
            </button>
            <h3>Confirmer l'action</h3>
            <p>
              {confirmAccountAction.type === "role" && (
                <>
                  Voulez-vous vraiment changer le rôle de <strong>{confirmAccountAction.nom}</strong> en{" "}
                  <strong>{confirmAccountAction.newRole}</strong> ?
                </>
              )}
              {confirmAccountAction.type === "deactivate" && (
                <>
                  Voulez-vous vraiment désactiver le compte de{" "}
                  <strong>{confirmAccountAction.nom}</strong> ? Cette personne ne pourra plus se
                  connecter jusqu'à réactivation.
                </>
              )}
              {confirmAccountAction.type === "delete" && (
                <>
                  Voulez-vous vraiment supprimer le compte de{" "}
                  <strong>{confirmAccountAction.nom}</strong> ? Il sera masqué de la liste et ne
                  pourra plus se connecter (l'historique de ses demandes/avis/décisions est
                  conservé).
                </>
              )}
            </p>
            <div className="modal-actions">
              <button className="btn-annuler" onClick={() => setConfirmAccountAction(null)}>
                Annuler
              </button>
              <button
                className={confirmAccountAction.type === "delete" ? "btn-supprimer" : "btn-rejeter"}
                onClick={confirmPendingAccountAction}
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
  );
}
