-- ============================================
-- SCRIPT POUR CRÉER L'UTILISATEUR ADMIN NATIONAL
-- ============================================
-- Email: admin@gouv.cd
-- Mot de passe: Gouv@2026
-- Rôle: admin_national
-- ============================================

-- IMPORTANT: Dans Supabase, on ne peut pas créer directement un utilisateur
-- avec un mot de passe via SQL car le mot de passe doit être hashé.
-- 
-- OPTIONS:
-- 1. Utiliser le Dashboard Supabase (recommandé pour le premier admin)
-- 2. Utiliser l'API Supabase Admin (voir CREER_ADMIN.js)
-- 3. Utiliser cette fonction SQL si Supabase le permet

-- ============================================
-- MÉTHODE 1: Via fonction Supabase (si disponible)
-- ============================================

-- Cette fonction nécessite les permissions admin
-- Elle crée l'utilisateur dans auth.users puis le profil

DO $$
DECLARE
  admin_user_id uuid;
  admin_email text := 'admin@gouv.cd';
  admin_password text := 'Gouv@2026';
  admin_full_name text := 'Administrateur National';
  admin_role text := 'admin_national';
BEGIN
  -- Vérifier si l'utilisateur existe déjà
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = admin_email;

  -- Si l'utilisateur n'existe pas, le créer
  IF admin_user_id IS NULL THEN
    -- Créer l'utilisateur dans auth.users
    -- NOTE: Cette méthode nécessite l'extension pgcrypto et des permissions spéciales
    -- En production, utilisez plutôt l'API Supabase Admin
    
    -- Générer un UUID pour l'utilisateur
    admin_user_id := uuid_generate_v4();
    
    -- Insérer dans auth.users
    -- ATTENTION: Cette méthode ne hash pas le mot de passe correctement
    -- Utilisez plutôt l'API Supabase Admin (voir CREER_ADMIN.js)
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      role
    ) VALUES (
      admin_user_id,
      '00000000-0000-0000-0000-000000000000', -- instance_id par défaut
      admin_email,
      crypt(admin_password, gen_salt('bf')), -- Hash du mot de passe (nécessite pgcrypto)
      now(), -- Email confirmé automatiquement
      now(),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', admin_full_name, 'role', admin_role),
      false,
      'authenticated'
    )
    RETURNING id INTO admin_user_id;
    
    -- Si l'insertion a réussi, créer le profil
    IF admin_user_id IS NOT NULL THEN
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
      )
      ON CONFLICT (id) DO UPDATE
      SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role,
        updated_at = now();
      
      RAISE NOTICE '✅ Utilisateur admin créé avec succès!';
      RAISE NOTICE '   Email: %', admin_email;
      RAISE NOTICE '   ID: %', admin_user_id;
    ELSE
      RAISE NOTICE '⚠️  Échec de la création de l''utilisateur';
    END IF;
  ELSE
    -- L'utilisateur existe déjà, mettre à jour le profil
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
    
    RAISE NOTICE '✅ Profil admin mis à jour pour l''utilisateur existant!';
    RAISE NOTICE '   Email: %', admin_email;
    RAISE NOTICE '   ID: %', admin_user_id;
  END IF;
END $$;

-- ============================================
-- MÉTHODE 2: Créer uniquement le profil (si l'utilisateur existe déjà)
-- ============================================

-- Si l'utilisateur a déjà été créé via le Dashboard ou l'API,
-- vous pouvez créer/mettre à jour uniquement le profil:

/*
DO $$
DECLARE
  admin_user_id uuid;
  admin_email text := 'admin@gouv.cd';
BEGIN
  -- Récupérer l'ID de l'utilisateur depuis auth.users
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = admin_email;
  
  IF admin_user_id IS NOT NULL THEN
    -- Créer ou mettre à jour le profil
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
    
    RAISE NOTICE '✅ Profil admin créé/mis à jour!';
  ELSE
    RAISE NOTICE '❌ Utilisateur non trouvé dans auth.users. Créez d''abord l''utilisateur via le Dashboard ou l''API.';
  END IF;
END $$;
*/

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Vérifier que l'utilisateur et le profil ont été créés
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at,
  p.full_name,
  p.role,
  p.entity_id
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email = 'admin@gouv.cd';

-- ============================================
-- NOTES IMPORTANTES
-- ============================================
-- 
-- ⚠️  La méthode SQL directe peut ne pas fonctionner selon votre configuration Supabase
--     car elle nécessite:
--     1. L'extension pgcrypto activée
--     2. Les permissions pour insérer dans auth.users
--     3. Le hashage correct du mot de passe
--
-- ✅  MÉTHODE RECOMMANDÉE: Utiliser le script Node.js CREER_ADMIN.js
--     qui utilise l'API Supabase Admin (service_role key)
--
-- 📝  ALTERNATIVE: Créer l'utilisateur via Supabase Dashboard:
--     1. Allez dans Authentication → Users
--     2. Cliquez sur "Add user" → "Create new user"
--     3. Email: admin@gouv.cd
--     4. Password: Gouv@2026
--     5. Auto Confirm User: ✅ (cocher)
--     6. Ensuite exécutez la MÉTHODE 2 ci-dessus pour créer le profil
--
-- ============================================

