# GuichetGLM — Plateforme de demandes d'urbanisme

Application web (React + Node.js/Express + MySQL) de gestion des demandes
d'autorisation de construction, avec un circuit de validation à 3 rôles.

## Fonctionnalités

### Authentification
- Inscription / connexion avec 3 rôles : `user`, `fonctionnaire`, `admin`
- Mots de passe hachés (bcrypt), sessions par token JWT
- Comptes activables/désactivables et suppression "douce" (le compte est
  masqué et bloqué mais reste en base pour préserver l'historique lié)

### Circuit de validation


User soumet une demande (avec le contour de sa parcelle dessiné sur la carte)
        │
        ▼
Admin choisit 1 ou plusieurs fonctionnaires → assigne la demande
        │
        ▼
Chaque fonctionnaire assigné examine → donne son avis (favorable/défavorable)
        │
        ▼
Admin consulte TOUS les avis réunis → Valide ou Rejette la demande
        │
        ▼
User voit la décision finale + tous les avis


### Carte interactive
- Dessin du contour de la parcelle directement sur une carte (Leaflet +
  Leaflet.Draw), stocké en base au format **GeoJSON**
- Relecture du contour en lecture seule pour le fonctionnaire/admin qui
  examine la demande

### Dashboard Admin
- **Demandes** : à assigner → en cours d'examen (progression "X/Y avis
  reçus", détail de chaque avis) → historique des décisions
- **Utilisateurs** : recherche, filtre par rôle, pagination, création de
  compte directe, changement de rôle, activation/désactivation, suppression
  (avec protection : impossible de se toucher soi-même ou de retirer le
  dernier compte admin actif)

### Dashboard Fonctionnaire
- Ne voit que les demandes qui lui ont été assignées par l'admin
- Un seul avis possible par demande (bloqué côté serveur en cas de doublon)

### Dashboard User
- Formulaire de demande (titre, description, type de construction, parcelle)
- Suivi de ses demandes : statut, avis reçus, décision finale

## Structure du projet


.
├── backend/                    # API Node.js + Express + MySQL
│   ├── config/db.js                  # Connexion MySQL
│   ├── models/                        # users, demandes, avis, assignations, décisions
│   ├── controllers/                   # auth, demandes, fonctionnaire, admin
│   ├── routes/                         # Endpoints API
│   ├── middleware/auth.js             # Vérification JWT + rôle
│   ├── schema.sql                     # Script de création de la base
│   ├── migration_ajout_carte.sql      # Ajoute la colonne parcelle_geojson (bases existantes)
│   ├── migration_gestion_comptes.sql  # Ajoute la colonne actif (bases existantes)
│   ├── migration_suppression_douce.sql # Ajoute la colonne supprime (bases existantes)
│   └── server.js                      # Point d'entrée
│
└── frontend/                   # React (Vite)
    └── src/
        ├── api/axios.js               # Client HTTP avec token JWT auto
        ├── context/AuthContext.jsx    # Session utilisateur
        ├── components/
        │   ├── ProtectedRoute.jsx     # Routes privées par rôle
        │   ├── Topbar.jsx             # En-tête + déconnexion (avec confirmation)
        │   ├── ParcelleMap.jsx        # Carte Leaflet (dessin/lecture du contour)
        │   └── ErrorBoundary.jsx      # Filet de sécurité en cas d'erreur React
        └── pages/                     # Login, Signup, UserDashboard,
                                          FonctionnaireDashboard, AdminDashboard
```

## Installation

### 1. Base de données
Pour une base neuve :
```bash
mysql -u root -p < backend/schema.sql
```

Pour une base déjà existante (créée avant les fonctionnalités carte /
gestion de comptes), appliquez plutôt les migrations correspondantes :
```bash
mysql -u root -p mon_app < backend/migration_ajout_carte.sql
mysql -u root -p mon_app < backend/migration_gestion_comptes.sql
mysql -u root -p mon_app < backend/migration_suppression_douce.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env   # renseignez vos identifiants MySQL et un JWT_SECRET
npm install
npm run dev
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Pour tester le circuit complet
1. Créez un compte **user**, soumettez une demande (dessinez une parcelle sur la carte)
2. Créez un ou deux comptes **fonctionnaire**
3. Créez un compte **admin** : assignez la demande à un ou plusieurs fonctionnaires
4. Connectez-vous avec chaque fonctionnaire assigné : donnez un avis
5. Reconnectez-vous en admin : consultez les avis réunis, validez ou rejetez
6. Reconnectez-vous en user : consultez la décision finale + tous les avis

## Prochaines étapes suggérées
- Recalculer la zone/le contour de la parcelle côté serveur plutôt que de
  faire confiance à ce qu'envoie le client
- Notifications en temps réel (le user doit recharger pour voir une décision)
- Historique/traçabilité des actions (qui a modifié quoi, et quand)
```