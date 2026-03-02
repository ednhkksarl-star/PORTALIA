-- ============================================
-- Migration: Mettre à jour les permissions des rôles protocole
-- ============================================
-- Description: Met à jour les permissions pour :
--              1. Chef de Protocole : peut CRUD les autres protocoles
--              2. Réception Centrale : peut créer des demandes express
--              3. Protocole Orientation : peut marquer en cours, appeler le hôte, orienter
-- Date: 2025-01-XX
-- ============================================

-- ============================================
-- 1. METTRE À JOUR LES PERMISSIONS DU CHEF DE PROTOCOLE
-- ============================================

UPDATE roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{manage_protocol_users}',
    'true'::jsonb
)
WHERE code = 'chef_protocole';

-- Ajouter la permission de voir tous les protocoles
UPDATE roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{view_all_protocols}',
    'true'::jsonb
)
WHERE code = 'chef_protocole';

-- ============================================
-- 2. METTRE À JOUR LES PERMISSIONS DE LA RÉCEPTION CENTRALE
-- ============================================

UPDATE roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{create_express_requests}',
    'true'::jsonb
)
WHERE code = 'reception_centrale';

-- ============================================
-- 3. METTRE À JOUR LES PERMISSIONS DU PROTOCOLE ORIENTATION
-- ============================================

UPDATE roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{mark_in_progress}',
    'true'::jsonb
)
WHERE code = 'protocole_orientation';

UPDATE roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{call_host}',
    'true'::jsonb
)
WHERE code = 'protocole_orientation';

UPDATE roles
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb),
    '{orient_visitor}',
    'true'::jsonb
)
WHERE code = 'protocole_orientation';

-- ============================================
-- 4. POLITIQUES RLS POUR LE CHEF DE PROTOCOLE - GESTION DES UTILISATEURS PROTOCOLE
-- ============================================
-- NOTE: Les politiques de base pour profiles sont gérées dans migration_fix_protocole_rls_issue.sql
-- Ces politiques supplémentaires permettent au chef de protocole de gérer les autres protocoles
-- mais ne remplacent pas les politiques de base qui permettent à tous les utilisateurs authentifiés
-- d'accéder aux profils.

-- IMPORTANT: Ces politiques sont optionnelles et fonctionnent en complément des politiques de base.
-- Si elles causent des problèmes, elles peuvent être supprimées et le chef de protocole utilisera
-- les politiques de base comme tous les autres utilisateurs authentifiés.

-- ============================================
-- 5. VÉRIFICATION
-- ============================================

-- Vérifier que les permissions ont été mises à jour
SELECT 
  code,
  name,
  permissions
FROM roles
WHERE code IN ('chef_protocole', 'reception_centrale', 'protocole_orientation')
ORDER BY code;

-- ============================================
-- 6. NOTES
-- ============================================
-- Les permissions suivantes ont été ajoutées :
--
-- CHEF DE PROTOCOLE :
-- - manage_protocol_users : Peut CRUD les autres protocoles
-- - view_all_protocols : Voit tous les protocoles
--
-- RÉCEPTION CENTRALE :
-- - create_express_requests : Peut créer des demandes express pour nouveaux demandeurs
--
-- PROTOCOLE ORIENTATION :
-- - mark_in_progress : Peut marquer les visiteurs comme "en cours"
-- - call_host : Peut appeler le hôte concerné
-- - orient_visitor : Peut orienter le visiteur vers le bureau de l'hôte

