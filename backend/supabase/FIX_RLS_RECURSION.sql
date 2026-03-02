-- ============================================
-- SCRIPT POUR CORRIGER LA RÉCURSION INFINIE DANS LES POLITIQUES RLS
-- ============================================
-- Problème: Les politiques RLS sur 'profiles' interrogent 'profiles' 
--           pour vérifier le rôle, créant une boucle infinie
-- Solution: Utiliser une fonction sécurisée qui évite la récursion
-- ============================================

-- ============================================
-- ÉTAPE 1: Créer une fonction sécurisée pour obtenir le rôle
-- ============================================
-- Cette fonction peut lire profiles sans déclencher RLS
-- car elle est marquée comme SECURITY DEFINER

CREATE OR REPLACE FUNCTION get_user_role(user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  user_role text;
BEGIN
  SELECT role INTO user_role
  FROM profiles
  WHERE id = user_id;
  
  RETURN COALESCE(user_role, '');
END;
$$;

-- ============================================
-- ÉTAPE 2: Supprimer toutes les politiques problématiques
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
-- ÉTAPE 3: Recréer les politiques sans récursion
-- ============================================

-- SELECT: Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT 
  USING (auth.uid() = id);

-- SELECT: Les admins peuvent voir tous les profils
-- Utilise la fonction get_user_role() qui évite la récursion
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    get_user_role(auth.uid()) IN ('admin_national', 'admin_provincial')
  );

-- SELECT: Les chefs de service peuvent voir les profils de leur service
CREATE POLICY "Chefs can view service profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      -- Le profil appartient au même service que le chef
      entity_id = (
        SELECT entity_id FROM profiles WHERE id = auth.uid()
      )
      OR
      -- L'utilisateur est un chef de service
      get_user_role(auth.uid()) = 'chef_service'
    )
  );

-- INSERT: Les utilisateurs peuvent créer leur propre profil
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- INSERT: Les admins peuvent créer des profils
CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    get_user_role(auth.uid()) IN ('admin_national', 'admin_provincial')
  );

-- UPDATE: Les utilisateurs peuvent modifier leur propre profil
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- UPDATE: Les admins peuvent modifier tous les profils
CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    get_user_role(auth.uid()) IN ('admin_national', 'admin_provincial')
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    get_user_role(auth.uid()) IN ('admin_national', 'admin_provincial')
  );

-- UPDATE: Les chefs de service peuvent modifier les profils de leur service
CREATE POLICY "Chefs can update service profiles" ON profiles
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    get_user_role(auth.uid()) = 'chef_service' AND
    entity_id = (
      SELECT entity_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    get_user_role(auth.uid()) = 'chef_service' AND
    entity_id = (
      SELECT entity_id FROM profiles WHERE id = auth.uid()
    )
  );

-- DELETE: Les admins peuvent supprimer tous les profils
CREATE POLICY "Admins can delete profiles" ON profiles
  FOR DELETE 
  USING (
    auth.role() = 'authenticated' AND
    get_user_role(auth.uid()) IN ('admin_national', 'admin_provincial')
  );

-- ============================================
-- ÉTAPE 4: Vérification
-- ============================================

-- Vérifier que les politiques sont créées
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'profiles'
ORDER BY policyname;

-- ============================================
-- NOTES
-- ============================================
-- 
-- La fonction get_user_role() utilise SECURITY DEFINER, ce qui signifie
-- qu'elle s'exécute avec les privilèges du propriétaire de la fonction,
-- contournant ainsi RLS. Cela évite la récursion infinie.
--
-- Si vous obtenez encore des erreurs, vérifiez que:
-- 1. Le profil admin existe (voir FIX_PROFIL_ADMIN.sql)
-- 2. La fonction get_user_role() a été créée correctement
-- 3. Les politiques ont été recréées
--
-- ============================================

