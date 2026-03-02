-- ============================================
-- Migration: Ajouter host_id à la table visitors
-- ============================================
-- Description: Ajoute la colonne host_id pour référencer le profil de l'hôte
--              Cela permet un filtrage plus fiable que host_name
-- Date: 2025-01-XX
-- ============================================

-- Ajouter la colonne host_id si elle n'existe pas
ALTER TABLE visitors
ADD COLUMN IF NOT EXISTS host_id uuid REFERENCES profiles(id);

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_visitors_host_id ON visitors(host_id)
WHERE host_id IS NOT NULL;

-- Mettre à jour les visiteurs existants qui ont un audience_request_id
-- pour remplir host_id depuis l'audience
UPDATE visitors v
SET host_id = ar.host_id
FROM audience_requests ar
WHERE v.audience_request_id = ar.id
AND v.host_id IS NULL
AND ar.host_id IS NOT NULL;

-- Mettre à jour les visiteurs créés par un utilisateur
-- pour utiliser created_by comme host_id si host_id est NULL
UPDATE visitors
SET host_id = created_by
WHERE host_id IS NULL
AND created_by IS NOT NULL;

-- ============================================
-- NOTES
-- ============================================
-- La colonne host_id permet de :
-- 1. Filtrer les visiteurs par hôte de manière fiable
-- 2. Éviter les problèmes de comparaison de noms (host_name)
-- 3. Améliorer les performances des requêtes de filtrage

