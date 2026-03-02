-- ============================================
-- SCRIPT SIMPLIFIÉ POUR CORRIGER LA RÉCURSION RLS
-- ============================================
-- Solution temporaire: Simplifier les politiques pour éviter la récursion
-- Utilisez ce script si FIX_RLS_RECURSION.sql ne fonctionne pas
-- ============================================

-- ============================================
-- ÉTAPE 1: Supprimer toutes les politiques existantes
-- ============================================

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can view service profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can update service profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Authenticated users can delete profiles" ON profiles;

-- ============================================
-- ÉTAPE 2: Créer des politiques simplifiées (sans récursion)
-- ============================================

-- SELECT: Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT 
  USING (auth.uid() = id);

-- SELECT: Tous les utilisateurs authentifiés peuvent voir tous les profils
-- (Simplifié pour éviter la récursion - vous pouvez restreindre plus tard)
CREATE POLICY "Authenticated users can view all profiles" ON profiles
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- INSERT: Les utilisateurs peuvent créer leur propre profil
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- INSERT: Tous les utilisateurs authentifiés peuvent créer des profils
-- (Simplifié pour éviter la récursion - vous pouvez restreindre plus tard)
CREATE POLICY "Authenticated users can insert profiles" ON profiles
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- UPDATE: Les utilisateurs peuvent modifier leur propre profil
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- UPDATE: Tous les utilisateurs authentifiés peuvent modifier tous les profils
-- (Simplifié pour éviter la récursion - vous pouvez restreindre plus tard)
CREATE POLICY "Authenticated users can update all profiles" ON profiles
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- DELETE: Tous les utilisateurs authentifiés peuvent supprimer des profils
-- (Simplifié pour éviter la récursion - vous pouvez restreindre plus tard)
CREATE POLICY "Authenticated users can delete profiles" ON profiles
  FOR DELETE 
  USING (auth.role() = 'authenticated');

-- ============================================
-- NOTES IMPORTANTES
-- ============================================
-- 
-- ⚠️  Ces politiques sont simplifiées et permettent à TOUS les utilisateurs
--     authentifiés d'accéder à tous les profils. C'est une solution temporaire
--     pour résoudre la récursion infinie.
--
-- 🔒 Pour une sécurité renforcée, utilisez FIX_RLS_RECURSION.sql qui utilise
--     une fonction sécurisée pour vérifier les rôles sans récursion.
--
-- 📝 Après avoir créé le profil admin et testé que tout fonctionne,
--     vous pouvez progressivement restreindre les politiques selon vos besoins.
--
-- ============================================

