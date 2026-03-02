-- Script de création de la base de données IdTrack
-- Exécuter ce script avec l'utilisateur root ou un utilisateur avec les privilèges CREATE DATABASE

-- Créer la base de données si elle n'existe pas
CREATE DATABASE IF NOT EXISTS idtrack_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Utiliser la base de données
USE idtrack_db;

-- Créer l'utilisateur espoir_bombeke s'il n'existe pas
-- Note: Cette commande peut échouer si l'utilisateur existe déjà, c'est normal
CREATE USER IF NOT EXISTS 'espoir_bombeke'@'localhost' IDENTIFIED BY 'Toggle@2025';

-- Accorder tous les privilèges sur la base de données à l'utilisateur
GRANT ALL PRIVILEGES ON idtrack_db.* TO 'espoir_bombeke'@'localhost';

-- Accorder les privilèges pour créer des bases de données (si nécessaire)
GRANT CREATE ON *.* TO 'espoir_bombeke'@'localhost';

-- Appliquer les changements de privilèges
FLUSH PRIVILEGES;

-- Afficher un message de confirmation
SELECT 'Base de données idtrack_db créée avec succès!' AS Message;
SELECT 'Utilisateur espoir_bombeke créé avec succès!' AS Message;
SELECT 'Tous les privilèges ont été accordés!' AS Message;

