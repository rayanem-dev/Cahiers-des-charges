-- Schéma MySQL / MariaDB (utf8mb4). Facultatif : les tables sont aussi créées automatiquement au premier appel.
-- Remplacer les préfixes (cdc_, ao_) si vous les changez dans config.php.

CREATE TABLE IF NOT EXISTS `cdc_cahiers` (
  ord BIGINT NOT NULL AUTO_INCREMENT,
  id VARCHAR(64) NOT NULL,
  ref VARCHAR(120) NULL,
  statut VARCHAR(40) NULL,
  date_limite DATE NULL,
  maj VARCHAR(40) NULL,
  data LONGTEXT NOT NULL,
  PRIMARY KEY (id), UNIQUE KEY ord (ord), KEY statut (statut), KEY date_limite (date_limite)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cdc_reglages` (
  ord BIGINT NOT NULL AUTO_INCREMENT,
  id VARCHAR(64) NOT NULL,
  ref VARCHAR(120) NULL,
  statut VARCHAR(40) NULL,
  date_limite DATE NULL,
  maj VARCHAR(40) NULL,
  data LONGTEXT NOT NULL,
  PRIMARY KEY (id), UNIQUE KEY ord (ord), KEY statut (statut), KEY date_limite (date_limite)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cdc_utilisateurs` (
  email VARCHAR(190) NOT NULL,
  nom VARCHAR(190) NOT NULL DEFAULT '',
  role ENUM('admin','editeur','lecteur') NOT NULL DEFAULT 'lecteur',
  hash VARCHAR(255) NOT NULL,
  cree DATETIME NOT NULL,
  derniere DATETIME NULL,
  echecs INT NOT NULL DEFAULT 0,
  bloque_jusqua BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ao_offres` (
  ord BIGINT NOT NULL AUTO_INCREMENT,
  id VARCHAR(64) NOT NULL,
  ref VARCHAR(120) NULL,
  statut VARCHAR(40) NULL,
  date_limite DATE NULL,
  maj VARCHAR(40) NULL,
  data LONGTEXT NOT NULL,
  PRIMARY KEY (id), UNIQUE KEY ord (ord), KEY statut (statut), KEY date_limite (date_limite)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ao_reglages` (
  ord BIGINT NOT NULL AUTO_INCREMENT,
  id VARCHAR(64) NOT NULL,
  ref VARCHAR(120) NULL,
  statut VARCHAR(40) NULL,
  date_limite DATE NULL,
  maj VARCHAR(40) NULL,
  data LONGTEXT NOT NULL,
  PRIMARY KEY (id), UNIQUE KEY ord (ord), KEY statut (statut), KEY date_limite (date_limite)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ao_utilisateurs` (
  email VARCHAR(190) NOT NULL,
  nom VARCHAR(190) NOT NULL DEFAULT '',
  role ENUM('admin','editeur','lecteur') NOT NULL DEFAULT 'lecteur',
  hash VARCHAR(255) NOT NULL,
  cree DATETIME NOT NULL,
  derniere DATETIME NULL,
  echecs INT NOT NULL DEFAULT 0,
  bloque_jusqua BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

