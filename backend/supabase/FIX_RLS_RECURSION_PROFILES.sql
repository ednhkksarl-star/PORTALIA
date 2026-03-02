-- ============================================
-- FIX : Récursion infinie sur la table profiles (42P17)
-- ============================================
-- Les politiques RLS sur profiles font un SELECT sur profiles → récursion.
-- Solution : fonctions SECURITY DEFINER qui lisent le rôle/entity_id sans RLS.
-- Exécuter dans Supabase SQL Editor (projet Portalia).
-- ============================================

-- 1. Fonctions helper (s'exécutent avec les droits du propriétaire = bypass RLS sur profiles)
CREATE OR REPLACE FUNCTION public.get_my_profile_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_profile_entity_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT entity_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- 2. Supprimer TOUTES les politiques existantes sur profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can view service profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can update service profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;

-- 3. Recréer les politiques SANS lire profiles dans la condition (utiliser les fonctions)
-- SELECT
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND get_my_profile_role() IN ('admin_national', 'admin_provincial')
  );

CREATE POLICY "Chefs can view service profiles" ON profiles
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND (
      id = auth.uid()
      OR (
        get_my_profile_role() = 'chef_service'
        AND entity_id IS NOT NULL
        AND entity_id = get_my_profile_entity_id()
      )
    )
  );

-- INSERT
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated'
    AND get_my_profile_role() IN ('admin_national', 'admin_provincial')
  );

-- UPDATE
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE
  USING (
    auth.role() = 'authenticated'
    AND get_my_profile_role() IN ('admin_national', 'admin_provincial')
  )
  WITH CHECK (
    auth.role() = 'authenticated'
    AND get_my_profile_role() IN ('admin_national', 'admin_provincial')
  );

CREATE POLICY "Chefs can update service profiles" ON profiles
  FOR UPDATE
  USING (
    auth.role() = 'authenticated'
    AND get_my_profile_role() = 'chef_service'
    AND entity_id = get_my_profile_entity_id()
  )
  WITH CHECK (
    auth.role() = 'authenticated'
    AND get_my_profile_role() = 'chef_service'
    AND entity_id = get_my_profile_entity_id()
  );

-- DELETE
CREATE POLICY "Admins can delete profiles" ON profiles
  FOR DELETE
  USING (
    auth.role() = 'authenticated'
    AND get_my_profile_role() IN ('admin_national', 'admin_provincial')
  );

-- Vérification
SELECT 'Politiques profiles recréées sans récursion.' AS message;
