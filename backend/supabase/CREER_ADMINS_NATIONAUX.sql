-- ============================================
-- SCRIPT POUR CRÉER/METTRE À JOUR LES 2 ADMINS NATIONAUX
-- ============================================
-- Admin 1 (Dev): admin@gouv.cd
-- Admin 2 (VPM): vpm@gouv.cd
-- Rôle: admin_national (Administrateur National)
-- ============================================
-- 
-- IMPORTANT: 
-- 1. Les utilisateurs doivent être créés dans auth.users AVANT d'exécuter ce script
--    Via Dashboard Supabase: Authentication → Users → Add user
--    Ou via l'API Admin (voir CREER_ADMIN.js)
-- 2. Ce script crée/met à jour les profils et confirme les emails
-- ============================================

DO $$
DECLARE
  admin1_user_id uuid;
  admin2_user_id uuid;
  admin1_email text := 'admin@gouv.cd';
  admin2_email text := 'vpm@gouv.cd';
  admin_role text := 'admin_national';
  admin_full_name text := 'Administrateur National';
BEGIN
  -- ============================================
  -- ADMIN 1: admin@gouv.cd (Dev)
  -- ============================================
  
  -- Vérifier si l'utilisateur existe dans auth.users
  SELECT id INTO admin1_user_id
  FROM auth.users
  WHERE email = admin1_email;
  
  IF admin1_user_id IS NOT NULL THEN
    -- Confirmer l'email de l'admin 1
    UPDATE auth.users
    SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
    WHERE id = admin1_user_id;
    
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
      admin1_user_id,
      admin1_email,
      admin_full_name,
      admin_role,
      NULL, -- Admin national n'a pas d'entité spécifique
      NOW(),
      NOW()
    )
    ON CONFLICT (id) DO UPDATE
    SET
      email = EXCLUDED.email,
      full_name = EXCLUDED.full_name,
      role = EXCLUDED.role,
      entity_id = EXCLUDED.entity_id,
      updated_at = NOW();
    
    RAISE NOTICE '✅ Admin 1 (Dev) - Profil créé/mis à jour: % (ID: %)', admin1_email, admin1_user_id;
  ELSE
    RAISE WARNING '⚠️  Admin 1 (Dev) - Utilisateur non trouvé: %. Créez-le d''abord via Dashboard Supabase ou l''API Admin.', admin1_email;
  END IF;
  
  -- ============================================
  -- ADMIN 2: vpm@gouv.cd (VPM)
  -- ============================================
  
  -- Vérifier si l'utilisateur existe dans auth.users
  SELECT id INTO admin2_user_id
  FROM auth.users
  WHERE email = admin2_email;
  
  IF admin2_user_id IS NOT NULL THEN
    -- Confirmer l'email de l'admin 2
    UPDATE auth.users
    SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
    WHERE id = admin2_user_id;
    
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
      admin2_user_id,
      admin2_email,
      admin_full_name,
      admin_role,
      NULL, -- Admin national n'a pas d'entité spécifique
      NOW(),
      NOW()
    )
    ON CONFLICT (id) DO UPDATE
    SET
      email = EXCLUDED.email,
      full_name = EXCLUDED.full_name,
      role = EXCLUDED.role,
      entity_id = EXCLUDED.entity_id,
      updated_at = NOW();
    
    RAISE NOTICE '✅ Admin 2 (VPM) - Profil créé/mis à jour: % (ID: %)', admin2_email, admin2_user_id;
  ELSE
    RAISE WARNING '⚠️  Admin 2 (VPM) - Utilisateur non trouvé: %. Créez-le d''abord via Dashboard Supabase ou l''API Admin.', admin2_email;
  END IF;
  
  -- Résumé
  IF admin1_user_id IS NOT NULL AND admin2_user_id IS NOT NULL THEN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '✅ RÉSUMÉ: Les 2 admins nationaux sont configurés';
    RAISE NOTICE '========================================';
    RAISE NOTICE '  Admin 1 (Dev):   % (ID: %)', admin1_email, admin1_user_id;
    RAISE NOTICE '  Admin 2 (VPM):   % (ID: %)', admin2_email, admin2_user_id;
    RAISE NOTICE '  Rôle:            %', admin_role;
    RAISE NOTICE '  Email confirmé:  ✅ Oui';
    RAISE NOTICE '========================================';
  ELSIF admin1_user_id IS NOT NULL OR admin2_user_id IS NOT NULL THEN
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  ATTENTION: Un seul admin est configuré. Créez l''autre utilisateur puis réexécutez ce script.';
  ELSE
    RAISE NOTICE '';
    RAISE NOTICE '❌ ERREUR: Aucun admin trouvé. Créez d''abord les utilisateurs via Dashboard Supabase ou l''API Admin.';
  END IF;
  
END $$;

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Afficher les informations des admins nationaux
SELECT 
  u.id,
  u.email,
  CASE 
    WHEN u.email_confirmed_at IS NOT NULL THEN '✅ Confirmé'
    ELSE '❌ Non confirmé'
  END as email_status,
  u.email_confirmed_at,
  p.full_name,
  p.role,
  CASE 
    WHEN u.email = 'admin@gouv.cd' THEN '👨‍💻 Dev'
    WHEN u.email = 'vpm@gouv.cd' THEN '👔 VPM'
    ELSE '❓'
  END as description,
  p.created_at,
  p.updated_at
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email IN ('admin@gouv.cd', 'vpm@gouv.cd')
ORDER BY u.email;

-- ============================================
-- INSTRUCTIONS POUR CRÉER LES UTILISATEURS (si nécessaire)
-- ============================================
-- 
-- Si les utilisateurs n'existent pas dans auth.users, créez-les via:
-- 
-- MÉTHODE 1: Dashboard Supabase (Recommandé)
-- --------------------------------------------
-- 1. Allez dans Supabase Dashboard → Authentication → Users
-- 2. Cliquez sur "Add user" → "Create new user"
-- 3. Pour admin@gouv.cd:
--    - Email: admin@gouv.cd
--    - Password: Gouv@2026
--    - Auto Confirm User: ✅ (cocher)
--    - Cliquez sur "Create user"
-- 4. Répétez pour vpm@gouv.cd (Password: Gouv@2026)
-- 5. Re-exécutez ce script SQL pour créer les profils
-- 
-- MÉTHODE 2: API Admin (Node.js)
-- --------------------------------------------
-- Utilisez le script CREER_ADMIN.js ou l'API /api/users/create
-- avec les paramètres:
-- - email: admin@gouv.cd ou vpm@gouv.cd
-- - full_name: Administrateur National
-- - role: admin_national
-- - email_confirm: true
-- 
-- ============================================

