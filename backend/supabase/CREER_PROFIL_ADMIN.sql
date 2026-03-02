-- ============================================
-- SCRIPT POUR CRÉER LE PROFIL ADMIN MANQUANT
-- ============================================
-- Ce script crée le profil pour l'utilisateur admin@gouv.cd
-- si l'utilisateur existe déjà dans auth.users mais pas dans profiles
-- ============================================

-- Méthode 1: Si vous connaissez l'ID de l'utilisateur
-- Remplacez l'ID ci-dessous par l'ID réel de votre utilisateur
-- (visible dans les erreurs: 04b1de40-cf37-4053-b4b1-4aecf39d8778)

DO $$
DECLARE
  admin_user_id uuid;
  admin_email text := 'admin@gouv.cd';
  admin_full_name text := 'Administrateur National';
  admin_role text := 'admin_national';
BEGIN
  -- Récupérer l'ID de l'utilisateur depuis auth.users
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = admin_email;
  
  IF admin_user_id IS NOT NULL THEN
    -- Vérifier si le profil existe déjà
    IF EXISTS (SELECT 1 FROM profiles WHERE id = admin_user_id) THEN
      -- Mettre à jour le profil existant
      UPDATE profiles
      SET
        email = admin_email,
        full_name = admin_full_name,
        role = admin_role,
        entity_id = NULL,
        updated_at = now()
      WHERE id = admin_user_id;
      
      RAISE NOTICE '✅ Profil admin mis à jour avec succès!';
      RAISE NOTICE '   ID: %', admin_user_id;
      RAISE NOTICE '   Email: %', admin_email;
      RAISE NOTICE '   Rôle: %', admin_role;
    ELSE
      -- Créer le profil
      INSERT INTO profiles (
        id,
        email,
        full_name,
        role,
        entity_id,
        created_at,
        updated_at
      ) VALUES (
        admin_user_id,
        admin_email,
        admin_full_name,
        admin_role,
        NULL, -- Admin national n'a pas d'entité spécifique
        now(),
        now()
      );
      
      RAISE NOTICE '✅ Profil admin créé avec succès!';
      RAISE NOTICE '   ID: %', admin_user_id;
      RAISE NOTICE '   Email: %', admin_email;
      RAISE NOTICE '   Rôle: %', admin_role;
    END IF;
  ELSE
    RAISE NOTICE '❌ Utilisateur non trouvé dans auth.users avec l''email: %', admin_email;
    RAISE NOTICE '   Veuillez d''abord créer l''utilisateur via le Dashboard Supabase ou le script CREER_ADMIN.js';
  END IF;
END $$;

-- ============================================
-- Méthode 2: Utiliser directement l'ID de l'utilisateur
-- (si vous connaissez l'ID exact)
-- ============================================

/*
-- Remplacez cet ID par l'ID réel de votre utilisateur
-- ID visible dans les erreurs: 04b1de40-cf37-4053-b4b1-4aecf39d8778

INSERT INTO profiles (
  id,
  email,
  full_name,
  role,
  entity_id,
  created_at,
  updated_at
) VALUES (
  '04b1de40-cf37-4053-b4b1-4aecf39d8778'::uuid, -- Remplacez par l'ID réel
  'admin@gouv.cd',
  'Administrateur National',
  'admin_national',
  NULL,
  now(),
  now()
)
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  updated_at = now();
*/

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Vérifier que le profil a été créé
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at,
  p.full_name,
  p.role,
  p.entity_id,
  p.created_at
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email = 'admin@gouv.cd';

-- ============================================
-- NOTES
-- ============================================
-- 
-- Si vous obtenez une erreur de permission, c'est probablement
-- à cause des politiques RLS. Dans ce cas:
-- 
-- 1. Utilisez le script Node.js CREER_ADMIN.js avec la Service Role Key
-- 2. Ou désactivez temporairement RLS pour créer le profil:
--    ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
--    -- Exécutez le script ci-dessus
--    ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
--
-- ============================================

