-- ============================================
-- SCRIPT : Profil admin_national pour vpm@gouv.cd
-- ============================================
-- À exécuter APRÈS avoir créé l'utilisateur vpm@gouv.cd dans Supabase :
--   Authentication → Users → Add user → vpm@gouv.cd, mot de passe, Auto Confirm ✅
--
-- Ce script crée ou met à jour le profil avec le rôle admin_national.
-- ============================================

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Récupérer l'ID de vpm@gouv.cd (doit déjà exister dans auth.users)
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'vpm@gouv.cd';

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Utilisateur vpm@gouv.cd introuvable. Créez-le d''abord dans Supabase : Authentication → Users → Add user (email: vpm@gouv.cd, cocher Auto Confirm).';
  END IF;

  -- Créer ou mettre à jour le profil avec le rôle admin_national
  INSERT INTO profiles (id, email, full_name, role, entity_id, created_at, updated_at)
  VALUES (
    v_user_id,
    'vpm@gouv.cd',
    'VPM',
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
    entity_id = EXCLUDED.entity_id,
    updated_at = now();

  RAISE NOTICE '✅ Profil créé/mis à jour : vpm@gouv.cd → rôle admin_national (ID: %)', v_user_id;
END $$;

-- Vérification
SELECT p.id, p.email, p.full_name, p.role, p.updated_at
FROM profiles p
JOIN auth.users u ON u.id = p.id
WHERE u.email = 'vpm@gouv.cd';
