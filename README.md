# Mon App — État d'avancement (avec Admin + assignation)

Projet de plateforme de gestion de demandes (React + Node.js + MySQL),
développé dans le cadre d'un stage d'un mois.

## Fonctionnalités réalisées jusqu'ici

- **Authentification** : inscription et connexion, avec gestion de rôles
  (`user`, `fonctionnaire`, `admin`), mots de passe hachés (bcrypt), sessions
  par token JWT
- **Soumission de demandes** (côté user) : titre, description, type de
  construction (café, villa, hôtel, ferme...)
- **Circuit de validation complet** :

```
User soumet une demande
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
```

- **Dashboard Fonctionnaire** : ne voit que les demandes qui lui ont été
  assignées par l'admin ; ne peut donner qu'un seul avis par demande
- **Dashboard Admin** : 3 sections — "À assigner", "En cours d'examen"
  (avec progression "X/Y avis reçus" et détail de chaque avis), "Historique"

## Pas encore développé (prévu pour les semaines suivantes)

- Carte interactive pour localiser le projet (dessin de la parcelle)
- Zones urbaines et règles de compatibilité (type de construction ↔ zone)
- Système de notification en temps réel

## Structure du projet

```
mon-app/
├── backend/          # API Node.js + Express + MySQL
│   ├── config/db.js         # Connexion MySQL
│   ├── models/               # users, demandes, avis, assignations, décisions
│   ├── controllers/          # auth, demandes, fonctionnaire, admin
│   ├── routes/                # Endpoints API
│   ├── middleware/auth.js    # Vérification JWT + rôle
│   ├── schema.sql            # Script de création de la base
│   └── server.js             # Point d'entrée
│
└── frontend/         # React (Vite)
    └── src/
        ├── api/axios.js
        ├── context/AuthContext.jsx
        ├── components/            # ProtectedRoute, Topbar, AuthBrandPanel
        └── pages/                 # Login, Signup, UserDashboard,
                                     FonctionnaireDashboard, AdminDashboard
```

## Installation

### Base de données
```bash
mysql -u root -p < backend/schema.sql
```

### Backend
```bash
cd backend
cp .env.example .env   # renseigner vos identifiants MySQL
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Pour tester le circuit complet
1. Créez un compte **user**, soumettez une demande
2. Créez un ou deux comptes **fonctionnaire**
3. Créez un compte **admin**, connectez-vous : assignez la demande à un ou
   plusieurs fonctionnaires
4. Reconnectez-vous avec chaque fonctionnaire assigné : donnez un avis
5. Reconnectez-vous en admin : consultez les avis réunis, validez ou rejetez
6. Reconnectez-vous en user : voyez la décision finale + tous les avis
