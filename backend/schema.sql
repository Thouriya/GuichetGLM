-- Crée la base et les tables
-- Exécute ce fichier une fois dans MySQL : mysql -u root -p < schema.sql
--
-- Regénéré à partir d'un export réel de la base (phpMyAdmin) le 09/08/2026 :
-- ce script recrée exactement la même structure, sans les données de test.

CREATE DATABASE IF NOT EXISTS mon_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mon_app;

-- Utilisateurs : 3 rôles possibles
-- - user          : soumet des demandes
-- - fonctionnaire : examine les demandes qui lui sont assignées
-- - admin         : assigne les demandes et rend la décision finale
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
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Zones du plan de la ville.
CREATE TABLE IF NOT EXISTS zones (
  id VARCHAR(30) PRIMARY KEY,
  nom VARCHAR(100) NOT NULL
);

-- Types de construction possibles, chacun rattaché à sa zone autorisée.
CREATE TABLE IF NOT EXISTS types_construction (
  value VARCHAR(30) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  zone_id VARCHAR(30) NOT NULL,
  FOREIGN KEY (zone_id) REFERENCES zones(id)
);

-- Demandes soumises par les users.
-- - parcelle_geojson : contour de la parcelle dessiné sur la carte (Leaflet.Draw)
-- - zone_id          : zone détectée à partir du contour / de la position
CREATE TABLE IF NOT EXISTS demandes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  titre VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  type_construction VARCHAR(30) NOT NULL,
  parcelle_geojson LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin
    CHECK (JSON_VALID(parcelle_geojson)),
  zone_id VARCHAR(30) NULL,
  statut ENUM('en_attente', 'en_cours', 'validee', 'rejetee') NOT NULL DEFAULT 'en_attente',
  vu TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (type_construction) REFERENCES types_construction(value),
  FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL
);

-- Avis donné par un fonctionnaire sur une demande
CREATE TABLE IF NOT EXISTS avis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  demande_id INT NOT NULL,
  fonctionnaire_id INT NOT NULL,
  recommandation ENUM('favorable', 'defavorable') NOT NULL,
  commentaire TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE,
  FOREIGN KEY (fonctionnaire_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Assignation : l'admin choisit un ou plusieurs fonctionnaires pour
-- examiner une demande précise. Chaque fonctionnaire assigné donne son
-- propre avis (table `avis`) ; l'admin voit ensuite tous les avis réunis
-- avant de rendre sa décision finale.
CREATE TABLE IF NOT EXISTS demande_fonctionnaires (
  id INT AUTO_INCREMENT PRIMARY KEY,
  demande_id INT NOT NULL,
  fonctionnaire_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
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
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Données de référence : zones et types de construction.
-- Ces valeurs DOIVENT rester identiques à celles définies côté frontend
-- (source unique de vérité, dupliquée ici pour que le backend puisse
-- valider sans dépendre du client).
INSERT INTO zones (id, nom) VALUES
  ('villas', 'Zone Villas'),
  ('economie', 'Zone Économie'),
  ('agriculture', 'Zone Agriculture')
ON DUPLICATE KEY UPDATE nom = VALUES(nom);

INSERT INTO types_construction (value, label, zone_id) VALUES
  ('villa', 'Villa / Résidence', 'villas'),
  ('immeuble', 'Immeuble résidentiel', 'villas'),
  ('cafe', 'Café', 'economie'),
  ('hotel', 'Hôtel', 'economie'),
  ('hopital', 'Hôpital', 'economie'),
  ('restaurant', 'Restaurant', 'economie'),
  ('ferme', 'Ferme / Exploitation agricole', 'agriculture'),
  ('serre', 'Serre agricole', 'agriculture')
ON DUPLICATE KEY UPDATE label = VALUES(label), zone_id = VALUES(zone_id);

-- Pour créer un fonctionnaire ou un admin de test, inscris-toi via /api/auth/signup
-- puis change le rôle en base :
-- UPDATE users SET role='fonctionnaire' WHERE email='...';
-- UPDATE users SET role='admin' WHERE email='...';