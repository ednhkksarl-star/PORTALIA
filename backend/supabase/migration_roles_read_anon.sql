-- ============================================
-- Migration : Lecture des rôles pour utilisateurs non connectés
-- ============================================
-- Permet au cache des rôles de se charger sur la page de login (avant auth).
-- Seuls les rôles actifs (is_active = true) sont visibles ; pas de donnée sensible.
-- À exécuter après migration_create_roles_table.sql (et après avoir des lignes dans roles).
-- ============================================

-- Politique : lecture des rôles actifs autorisée pour tous (anon + authenticated)
DROP POLICY IF EXISTS "Allow anon to view active roles" ON roles;
CREATE POLICY "Allow anon to view active roles" ON roles
  FOR SELECT
  USING (is_active = true);
