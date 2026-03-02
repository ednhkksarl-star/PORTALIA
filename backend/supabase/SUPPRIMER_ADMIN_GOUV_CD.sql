-- ============================================
-- SCRIPT : Supprimer l'utilisateur admin@gouv.cd
-- ============================================
-- Exécuter dans Supabase → SQL Editor.
--
-- Si "permission denied" sur auth.users :
--   → Le bloc 1 (profil) aura quand même été supprimé.
--   → Ensuite : Authentication → Users → admin@gouv.cd → Delete (réessayer).
-- ============================================

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'admin@gouv.cd';

  IF v_user_id IS NULL THEN
    RAISE NOTICE 'Aucun utilisateur admin@gouv.cd trouvé. Rien à supprimer.';
    RETURN;
  END IF;

  -- 1. Supprimer le profil (souvent la cause du "Database error loading user")
  DELETE FROM profiles WHERE id = v_user_id;
  RAISE NOTICE 'Profil supprimé pour admin@gouv.cd (ID: %)', v_user_id;

  -- 2. Supprimer l'utilisateur dans auth.users (peut nécessiter rôle service_role)
  BEGIN
    DELETE FROM auth.users WHERE id = v_user_id;
    RAISE NOTICE 'Utilisateur admin@gouv.cd supprimé de auth.users.';
  EXCEPTION WHEN insufficient_privilege OR OTHERS THEN
    RAISE NOTICE 'Impossible de supprimer dans auth.users (droits insuffisants). Allez dans Authentication → Users et supprimez admin@gouv.cd à la main.';
  END;
END $$;
