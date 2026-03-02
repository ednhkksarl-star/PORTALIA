-- ============================================
-- SCRIPT POUR CORRIGER L'ERREUR 403 SUR LES ENTITIES
-- ============================================
-- Problème: Erreur 403 (Forbidden) lors de l'accès aux services
-- Solution: Vérifier et corriger les politiques RLS pour entities
-- ============================================

-- ============================================
-- ÉTAPE 1: Vérifier les politiques existantes
-- ============================================

SELECT 
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'entities'
ORDER BY policyname;

-- ============================================
-- ÉTAPE 2: Supprimer les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can view entities" ON entities;
DROP POLICY IF EXISTS "Public can view services" ON entities;
DROP POLICY IF EXISTS "Public can view all entities" ON entities;

-- ============================================
-- ÉTAPE 3: Créer les politiques corrigées
-- ============================================

-- Politique 1: Les utilisateurs authentifiés peuvent voir toutes les entités
CREATE POLICY "Authenticated users can view entities" ON entities
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Politique 2: Le public peut voir uniquement les services (pour /public)
-- Cette politique doit être créée APRÈS la politique authentifiée
-- car PostgreSQL évalue les politiques dans l'ordre
CREATE POLICY "Public can view services" ON entities
  FOR SELECT 
  USING (type = 'service');

-- ============================================
-- ÉTAPE 4: Politiques pour INSERT, UPDATE, DELETE
-- ============================================

-- INSERT: Seuls les utilisateurs authentifiés peuvent créer des entités
DROP POLICY IF EXISTS "Authenticated users can insert entities" ON entities;
CREATE POLICY "Authenticated users can insert entities" ON entities
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- UPDATE: Seuls les utilisateurs authentifiés peuvent modifier des entités
DROP POLICY IF EXISTS "Authenticated users can update entities" ON entities;
CREATE POLICY "Authenticated users can update entities" ON entities
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- DELETE: Seuls les utilisateurs authentifiés peuvent supprimer des entités
DROP POLICY IF EXISTS "Authenticated users can delete entities" ON entities;
CREATE POLICY "Authenticated users can delete entities" ON entities
  FOR DELETE 
  USING (auth.role() = 'authenticated');

-- ============================================
-- ÉTAPE 5: Vérifier que RLS est activé
-- ============================================

-- S'assurer que RLS est activé
ALTER TABLE entities ENABLE ROW LEVEL SECURITY;

-- Vérifier
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'entities';

-- ============================================
-- ÉTAPE 6: Test de la requête publique
-- ============================================

-- Cette requête devrait fonctionner même sans authentification
-- grâce à la politique "Public can view services"
SELECT 
  id,
  name,
  type
FROM entities
WHERE type = 'service'
ORDER BY name;

-- ============================================
-- ÉTAPE 7: Vérifier les services existants
-- ============================================

-- Afficher tous les services
SELECT 
  id,
  name,
  type,
  parent_id,
  created_at
FROM entities
WHERE type = 'service'
ORDER BY name;

-- ============================================
-- NOTES IMPORTANTES
-- ============================================
-- 
-- ⚠️  L'ordre des politiques est important !
--     PostgreSQL évalue les politiques dans l'ordre de création.
--     La politique "Public can view services" doit permettre l'accès
--     même sans authentification.
--
-- ✅  La politique "Public can view services" utilise `USING (type = 'service')`
--     ce qui signifie que n'importe qui peut lire les entités de type 'service',
--     même sans être authentifié.
--
-- 🔒  Les autres types d'entités (national, province, commune) restent
--     protégés par la politique "Authenticated users can view entities".
--
-- ============================================

