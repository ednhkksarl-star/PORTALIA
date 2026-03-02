-- Script à exécuter dans DBeaver avec l'utilisateur root
-- Copiez-collez ce script dans l'éditeur SQL de DBeaver et exécutez-le

-- Créer la base de données si elle n'existe pas
CREATE DATABASE IF NOT EXISTS idtrack_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Créer l'utilisateur espoir_bombeke s'il n'existe pas
CREATE USER IF NOT EXISTS 'espoir_bombeke'@'localhost' IDENTIFIED BY 'Toggle@2025';

-- Accorder tous les privilèges sur la base de données à l'utilisateur
GRANT ALL PRIVILEGES ON idtrack_db.* TO 'espoir_bombeke'@'localhost';

-- Accorder les privilèges pour créer des bases de données (si nécessaire)
GRANT CREATE ON *.* TO 'espoir_bombeke'@'localhost';

-- Appliquer les changements de privilèges
FLUSH PRIVILEGES;

-- Messages de confirmation
SELECT 'Base de données idtrack_db créée avec succès!' AS Message;
SELECT 'Utilisateur espoir_bombeke créé avec succès!' AS Message;
SELECT 'Tous les privilèges ont été accordés!' AS Message;

