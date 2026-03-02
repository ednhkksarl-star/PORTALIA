-- ============================================
-- SCRIPT : Définir admin@gouv.cd comme VPM
-- ============================================
-- Ce script met à jour le profil de admin@gouv.cd pour qu'il soit
-- affiché et reconnu comme VPM (Vice-Premier Ministre / responsable VPM).
-- Le rôle reste admin_national pour conserver tous les droits existants.
-- ============================================

DO $$
DECLARE
  v_user_id uuid;
  v_updated integer;
BEGIN
  -- Récupérer l'ID de l'utilisateur admin@gouv.cd
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'admin@gouv.cd';

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Utilisateur admin@gouv.cd introuvable dans auth.users. Créez-le d''abord (Dashboard Supabase ou CREER_ADMIN.sql).';
  END IF;

  -- Mettre à jour le profil : afficher comme VPM, conserver le rôle admin_national
  UPDATE profiles
  SET
    full_name = 'VPM',
    updated_at = now()
  WHERE id = v_user_id;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    -- Le profil n'existe pas, le créer
    INSERT INTO profiles (id, email, full_name, role, entity_id, created_at, updated_at)
    VALUES (
      v_user_id,
      'admin@gouv.cd',
      'VPM',
      'admin_national',
      NULL,
      now(),
      now()
    )
    ON CONFLICT (id) DO UPDATE
    SET full_name = 'VPM', updated_at = now();

    RAISE NOTICE '✅ Profil VPM créé puis mis à jour pour admin@gouv.cd (ID: %)', v_user_id;
  ELSE
    RAISE NOTICE '✅ admin@gouv.cd est maintenant défini comme VPM (ID: %)', v_user_id;
  END IF;
END $$;

-- Vérification
SELECT
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.updated_at
FROM profiles p
JOIN auth.users u ON u.id = p.id
WHERE u.email = 'admin@gouv.cd';

-- ============================================
-- RÉSULTAT ATTENDU
-- ============================================
-- full_name = 'VPM'
-- role      = 'admin_national' (tous les droits conservés)
-- email     = 'admin@gouv.cd'
-- ============================================
