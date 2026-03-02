-- ========================================
-- Script de création de la base de données IdTrack
-- EXÉCUTEZ CE SCRIPT DANS DBEAVER OU MYSQL CLI
-- ========================================

-- Créer la base de données
CREATE DATABASE IF NOT EXISTS idtrack_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Créer l'utilisateur espoir_bombeke
CREATE USER IF NOT EXISTS 'espoir_bombeke'@'localhost' IDENTIFIED BY 'Toggle@2025';

-- Accorder tous les privilèges sur la base de données
GRANT ALL PRIVILEGES ON idtrack_db.* TO 'espoir_bombeke'@'localhost';

-- Accorder les privilèges pour créer des bases de données
GRANT CREATE ON *.* TO 'espoir_bombeke'@'localhost';

-- Appliquer les changements
FLUSH PRIVILEGES;

-- Messages de confirmation
SELECT '✅ Base de données idtrack_db créée avec succès!' AS Message;
SELECT '✅ Utilisateur espoir_bombeke créé avec succès!' AS Message;
SELECT '✅ Tous les privilèges ont été accordés!' AS Message;

-- Afficher les informations de connexion
SELECT 
    'espoir_bombeke' AS 'Utilisateur',
    'Toggle@2025' AS 'Mot de passe',
    'idtrack_db' AS 'Base de données',
    'localhost' AS 'Hôte',
    3306 AS 'Port';

