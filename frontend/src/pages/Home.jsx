import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { map } from "leaflet";


const ETAPES = [
  {
    n: "01",
    titre: "Dépôt",
    texte:
      "Le porteur de projet décrit sa demande et dessine le contour exact de sa parcelle sur la carte.",
  },
  {
    n: "02",
    titre: "Instruction",
    texte:
      "Un ou plusieurs fonctionnaires examinent le dossier, replacé automatiquement dans la zone urbaine concernée, et rendent un avis motivé.",
  },
  {
    n: "03",
    titre: "Décision",
    texte:
      "L'administration valide ou rejette la demande. Le porteur de projet est informé à chaque changement de statut.",
  },
];

const FONCTIONNALITES = [
  {
    titre: "Carte des zones urbaines",
    texte:
      "Zones agricole, résidentielle et économique visibles sur la carte : chaque parcelle est automatiquement rattachée à la bonne zone.",
    icone: (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="4" y="6" width="24" height="20" rx="1.5" />
        <path d="M12 6v20M20 6v20" />
      </svg>
    ),
  },
  {
    titre: "Suivi en temps réel",
    texte:
      "En attente, en cours d'examen, validée ou rejetée : chacun voit l'avancement exact de son dossier, à tout moment.",
    icone: (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="16" cy="16" r="12" />
        <path d="M16 9v7l5 3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    titre: "Avis multiples",
    texte:
      "Un dossier peut être confié à plusieurs fonctionnaires à la fois ; leurs avis sont consolidés avant la décision finale.",
    icone: (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="22" cy="16" r="4" />
        <path d="M6 26c0-4 3-7 6-7s6 3 6 7M17 26c0-3 2.5-6 5-6s5 3 5 6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    titre: "Historique conservé",
    texte:
      "Chaque décision, chaque commentaire, chaque avis reste consultable : rien ne se perd une fois le dossier traité.",
    icone: (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M8 5h13l5 5v17a1 1 0 01-1 1H8a1 1 0 01-1-1V6a1 1 0 011-1z" />
        <path d="M21 5v5h5M11 17h10M11 21h10" strokeLinecap="round" />
      </svg>
    ),
  },
];

function Seal() {
  return (
    <svg viewBox="0 0 240 240" width="240" height="240" className="home-seal" aria-hidden="true">
      <defs>
        <path id="seal-arc" d="M 120,120 m -92,0 a 92,92 0 1,1 184,0 a 92,92 0 1,1 -184,0" />
      </defs>
      <circle cx="120" cy="120" r="108" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
      <circle cx="120" cy="120" r="92" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="120" cy="120" r="76" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="0.8" />
      <text fill="currentColor" fontSize="11.5" letterSpacing="4" fontWeight="600">
        <textPath href="#seal-arc" startOffset="0%">
          GUICHET · GUELMIM · URBANISME · DOSSIERS ·
        </textPath>
      </text>
      <path
        d="M78 122l24 24 44-52"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="home-page">
      <nav className="home-nav">
        <div className="home-brand">
          <span className="home-brand-mark" aria-hidden="true">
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
          Guichet Guelmim
        </div>
        {user ? (
            <Link to="/login" className="btn-primary home-nav-cta">
                Aller à mon espace
            </Link>
        ) : (
            <div className="home-nav-actions">
                <Link to="/login" className="btn-ghost">
                    Connexion
                </Link>
                <Link to="/signup" className="btn-primary home-nav-cta">
                    Inscription
                </Link>
            </div>
        )}

        </nav>

        <section className="home-hero">
            <div className="home-hero-text">
                <p className="home-eyebrow">Guichet numérique d'urbanisme</p>
                <h1>
                    Déposez votre dossier en ligne.
                    <br />
                    Suivez chaque étape.
                    <br />
                    Recevez une décision claire.
        
                </h1>
                <p className="home-hero-sub">
                    Une seule plateforme pour le porteur de projet, le fonctionnaoire instructeur et l'administration : le dossier passe de main en main sans jamais se perdre.

                </p> 
                { !user && (
                    <div className="home-hero-actions">
                        <Link to="/signup" className="btn-primary home-hero-cta"> Soumettre une demande </Link>
                        <Link to="/login" className="btn-ghost home-hero-cta"> J'ai déjà un compte </Link>
                    </div>
                )} 
            </div>
            <div className="home-hero-visual">
                <Seal />
            </div>
        </section>

        <section className="home-steps">
            <p className="home-section-eyebrow">Comment ça marche </p>
            <h2>Le circuit d'un dossier</h2>
            <div className="home-steps-row">
                {ETAPES.map((e, i) => (
                    <div className="home-step" key={e.n}>
                        <span className="home-step-n">{e.n}</span>
                        <h3>{e.titre}</h3>
                        <p>{e.texte}</p>
                        {i <ETAPES.length - 1 && <span className="home-step-connector" aria-hidden="true" />}
                    </div>
                ))}
            </div>
        </section>

        <section className="home-features">
            <p className="home-section-eybrow">Fonctionnalités</p>
            <h2>Ce que permet la plateforme</h2>
            <div className="home-features-grid">
                {FONCTIONNALITES.map((f)=>(
                    <div className="home-features-card" key={f.titre}>
                        <span className="home-features-icon">{f.icone}</span>
                        <h3>{f.titre}</h3>
                        <p>{f.texte}</p>
                    </div>
                ))}
            </div>
        </section>

        {!user && (
            <section className="home-cta-brand">
                <h2>Pret à déposer votre dossier ?</h2>
                <p>La création d'un compte prend mois d'une minute.</p>
                <div className="home-hero-actions">
                    <Link to="/signup" className="btn-primary home-hero-cta home-cta-band-primary">Soumettre une demande</Link>
                    <Link to="/login" className="home-cta-band-link">J'ai déjà un compte</Link>

                </div>
            </section>
        )}

        <footer className="home-footer">
            <span>Guichet Guelmim</span>
            <span>Plateforme d'instruction des demandes de construction</span>
        </footer>
      </div>
  );
}
                 