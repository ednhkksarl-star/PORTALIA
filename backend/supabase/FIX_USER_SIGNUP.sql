-- ============================================
-- SCRIPT POUR CORRIGER L'ERREUR LORS DE LA CRÉATION D'UTILISATEUR
-- ============================================
-- Problème: "Database error saving new user"
-- Cause: Probablement un trigger qui essaie de créer un profil mais échoue
--        à cause des politiques RLS, ou les politiques RLS bloquent la création
-- Solution: Créer un trigger automatique pour créer le profil et s'assurer
--           que les politiques RLS permettent cette création
-- ============================================

-- ============================================
-- ÉTAPE 1: Vérifier s'il existe déjà un trigger
-- ============================================

SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND trigger_schema = 'auth';

-- ============================================
-- ÉTAPE 2: Créer une fonction pour créer automatiquement le profil
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'agent_accueil'),
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
    updated_at = now();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- ÉTAPE 3: Créer le trigger sur auth.users
-- ============================================

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Créer le trigger qui s'exécute après l'insertion d'un utilisateur
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- ÉTAPE 4: S'assurer que les politiques RLS permettent la création
-- ============================================

-- Vérifier les politiques INSERT existantes
SELECT 
  policyname,
  cmd,
  with_check
FROM pg_policies
WHERE tablename = 'profiles'
AND cmd = 'INSERT';

-- Si la politique "Users can insert own profile" n'existe pas, la créer
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'profiles' 
    AND policyname = 'Users can insert own profile'
  ) THEN
    CREATE POLICY "Users can insert own profile" ON profiles
      FOR INSERT 
      WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- ============================================
-- ÉTAPE 5: Alternative - Permettre au trigger de contourner RLS
-- ============================================
-- La fonction handle_new_user() utilise SECURITY DEFINER, ce qui signifie
-- qu'elle s'exécute avec les privilèges du propriétaire de la fonction,
-- contournant ainsi RLS. C'est la bonne approche.

-- ============================================
-- ÉTAPE 6: Vérification
-- ============================================

-- Vérifier que le trigger existe
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_timing
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND trigger_schema = 'auth'
  AND trigger_name = 'on_auth_user_created';

-- Vérifier que la fonction existe
SELECT 
  routine_name,
  routine_type,
  security_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'handle_new_user';

-- ============================================
-- NOTES IMPORTANTES
-- ============================================
-- 
-- ✅ La fonction handle_new_user() utilise SECURITY DEFINER, ce qui signifie
--    qu'elle s'exécute avec les privilèges du super-utilisateur (ou du propriétaire),
--    contournant ainsi RLS. Cela permet de créer le profil même si les politiques
--    RLS bloquent normalement l'insertion.
--
-- 🔒 La fonction récupère les métadonnées de l'utilisateur (full_name, role) depuis
--    user_metadata si elles sont disponibles, sinon utilise des valeurs par défaut.
--
-- 📝 Le trigger s'exécute APRÈS l'insertion dans auth.users, donc l'utilisateur
--    existe déjà quand le profil est créé.
--
-- ⚠️  Si vous avez des problèmes avec ce trigger, vous pouvez le désactiver
--    temporairement:
--    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
--
-- ============================================

