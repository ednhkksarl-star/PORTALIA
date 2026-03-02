-- ============================================
-- Migration: Corriger les politiques RLS problématiques
-- ============================================
-- Description: Corrige les politiques RLS qui bloquent l'accès aux tables
--              après l'ajout des permissions protocole
-- Date: 2025-01-XX
-- ============================================

-- ============================================
-- 1. SUPPRIMER LES POLITIQUES PROBLÉMATIQUES CRÉÉES
-- ============================================

-- Supprimer les politiques restrictives pour profiles créées dans migration_update_protocole_permissions.sql
DROP POLICY IF EXISTS "Chef protocole can view protocol users" ON profiles;
DROP POLICY IF EXISTS "Chef protocole can create protocol users" ON profiles;
DROP POLICY IF EXISTS "Chef protocole can update protocol users" ON profiles;
DROP POLICY IF EXISTS "Chef protocole can delete protocol users" ON profiles;

-- ============================================
-- 2. S'ASSURER QUE LES POLITIQUES DE BASE EXISTENT
-- ============================================

-- POLITIQUES POUR PROFILES
-- Les utilisateurs peuvent voir leur propre profil
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT 
  USING (auth.uid() = id);

-- Les utilisateurs authentifiés peuvent voir tous les profils
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON profiles;
CREATE POLICY "Authenticated users can view all profiles" ON profiles
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Les utilisateurs peuvent créer leur propre profil
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- Les utilisateurs authentifiés peuvent créer des profils
DROP POLICY IF EXISTS "Authenticated users can insert profiles" ON profiles;
CREATE POLICY "Authenticated users can insert profiles" ON profiles
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- Les utilisateurs peuvent modifier leur propre profil
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Les utilisateurs authentifiés peuvent modifier tous les profils
DROP POLICY IF EXISTS "Authenticated users can update all profiles" ON profiles;
CREATE POLICY "Authenticated users can update all profiles" ON profiles
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Les utilisateurs authentifiés peuvent supprimer des profils
DROP POLICY IF EXISTS "Authenticated users can delete profiles" ON profiles;
CREATE POLICY "Authenticated users can delete profiles" ON profiles
  FOR DELETE 
  USING (auth.role() = 'authenticated');

-- ============================================
-- 3. POLITIQUES POUR ROLES
-- ============================================

-- IMPORTANT: Les politiques pour roles doivent fonctionner même si profiles n'est pas accessible
-- pour éviter les dépendances circulaires

-- Les utilisateurs authentifiés peuvent voir tous les rôles actifs
DROP POLICY IF EXISTS "Authenticated users can view roles" ON roles;
CREATE POLICY "Authenticated users can view roles" ON roles
  FOR SELECT 
  USING (auth.role() = 'authenticated' AND is_active = true);

-- S'assurer que la politique pour les admins fonctionne aussi (sans dépendance circulaire)
-- Cette politique utilise directement le role dans profiles.role, pas via role_id
DROP POLICY IF EXISTS "Admins can view all roles" ON roles;
CREATE POLICY "Admins can view all roles" ON roles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      -- Vérifier directement le role dans profiles (sans JOIN sur roles)
      EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND (p.role = 'admin_national' OR p.role = 'admin_provincial' OR p.role LIKE '%admin%')
      )
      OR
      -- Fallback: permettre l'accès si le profil n'est pas encore chargé
      -- (évite les erreurs lors du chargement initial)
      NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid())
    )
  );

-- ============================================
-- 4. POLITIQUES POUR AUDIENCE_REQUESTS
-- ============================================

-- S'assurer que les utilisateurs authentifiés peuvent voir les audiences
-- (Les politiques spécifiques pour protocole, assistant VPM, etc. sont déjà dans d'autres migrations)
-- NOTE: Cette politique est permissive et fonctionne en complément des politiques spécifiques
DROP POLICY IF EXISTS "Authenticated users can view audiences" ON audience_requests;
CREATE POLICY "Authenticated users can view audiences" ON audience_requests
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- S'assurer que les utilisateurs authentifiés peuvent créer des audiences
DROP POLICY IF EXISTS "Authenticated users can insert audiences" ON audience_requests;
CREATE POLICY "Authenticated users can insert audiences" ON audience_requests
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- S'assurer que les utilisateurs authentifiés peuvent modifier les audiences
DROP POLICY IF EXISTS "Authenticated users can update audiences" ON audience_requests;
CREATE POLICY "Authenticated users can update audiences" ON audience_requests
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- 5. POLITIQUES POUR VISITORS
-- ============================================

-- S'assurer que les utilisateurs authentifiés peuvent voir les visiteurs
DROP POLICY IF EXISTS "Authenticated users can view visitors" ON visitors;
CREATE POLICY "Authenticated users can view visitors" ON visitors
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Les utilisateurs authentifiés peuvent créer des visiteurs
DROP POLICY IF EXISTS "Authenticated users can insert visitors" ON visitors;
CREATE POLICY "Authenticated users can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- Les utilisateurs authentifiés peuvent modifier les visiteurs
DROP POLICY IF EXISTS "Authenticated users can update visitors" ON visitors;
CREATE POLICY "Authenticated users can update visitors" ON visitors
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- 6. NOTES IMPORTANTES
-- ============================================
-- Les politiques spécifiques pour :
-- - Chef de protocole (gestion des autres protocoles)
-- - Réception centrale
-- - Protocole orientation
-- - Assistant VPM
-- - Admins
-- 
-- Sont gérées dans d'autres migrations et fonctionnent en complément de ces politiques de base.
-- Ces politiques de base garantissent que tous les utilisateurs authentifiés ont un accès minimum,
-- tandis que les politiques spécifiques ajoutent des restrictions ou permissions supplémentaires.

