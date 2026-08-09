-- Crée la base et les tables
-- Exécute ce fichier une fois dans MySQL : mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS mon_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mon_app;

-- Utilisateurs : 3 rôles possibles
-- - user          : soumet des demandes
-- - fonctionnaire : examine les demandes (à venir)
-- - admin         : valide ou rejette les demandes (à venir)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'fonctionnaire', 'user') NOT NULL DEFAULT 'user',
  actif BOOLEAN NOT NULL DEFAULT TRUE,
  -- Suppression "douce" : le compte reste en base (historique préservé)
  -- mais disparaît de la liste et ne peut plus se connecter.
  supprime BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Demandes soumises par les users.
-- Version simple pour l'instant : pas encore de carte, de zone
-- (prévu pour une semaine suivante).
CREATE TABLE IF NOT EXISTS demandes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  titre VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  type_construction VARCHAR(30) NOT NULL,
  -- Contour de la parcelle dessiné sur la carte, au format GeoJSON Polygon.
  -- Ex : {"type":"Polygon","coordinates":[[[lng,lat],[lng,lat],...]]}
  parcelle_geojson JSON NULL,
  statut ENUM('en_attente', 'en_cours', 'validee', 'rejetee') NOT NULL DEFAULT 'en_attente',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Avis donné par un fonctionnaire sur une demande
CREATE TABLE IF NOT EXISTS avis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  demande_id INT NOT NULL,
  fonctionnaire_id INT NOT NULL,
  recommandation ENUM('favorable', 'defavorable') NOT NULL,
  commentaire TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_avis_par_fonctionnaire (demande_id, fonctionnaire_id),
  FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE,
  FOREIGN KEY (fonctionnaire_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Assignation : l'admin choisit UN OU PLUSIEURS fonctionnaires pour
-- examiner une demande précise. Chaque fonctionnaire assigné donne son
-- propre avis (table `avis` ci-dessus) ; l'admin voit ensuite tous les
-- avis réunis avant de rendre sa décision finale.
CREATE TABLE IF NOT EXISTS demande_fonctionnaires (
  id INT AUTO_INCREMENT PRIMARY KEY,
  demande_id INT NOT NULL,
  fonctionnaire_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_assignation (demande_id, fonctionnaire_id),
  FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE,
  FOREIGN KEY (fonctionnaire_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Décision finale de l'admin sur une demande (historique)
CREATE TABLE IF NOT EXISTS decisions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  demande_id INT NOT NULL,
  admin_id INT NOT NULL,
  decision ENUM('validee', 'rejetee') NOT NULL,
  commentaire TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);
