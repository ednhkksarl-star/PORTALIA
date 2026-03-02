-- ============================================
-- FIX : RLS audience_messages - autoriser l'INSERT pour le workflow VPM
-- ============================================
-- Erreur : "new row violates row-level security policy for table audience_messages"
-- Cause : la table n'avait que des politiques SELECT et UPDATE, pas INSERT.
-- Lorsque le VPM confirme une décision, l'app insère un message dans audience_messages.
-- Exécuter dans Supabase SQL Editor (projet Portalia).
-- ============================================

-- Utiliser get_my_profile_role() si disponible (évite récursion sur profiles)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND p.proname = 'get_my_profile_role') THEN
    -- Politique INSERT avec fonction helper
    DROP POLICY IF EXISTS "VPM and staff can insert audience messages" ON audience_messages;
    CREATE POLICY "VPM and staff can insert audience messages" ON audience_messages
      FOR INSERT
      WITH CHECK (
        auth.role() = 'authenticated'
        AND get_my_profile_role() IN ('admin_national', 'admin_provincial', 'chef_service', 'assistant_vpm')
      );
  ELSE
    -- Fallback sans fonction (lecture directe de profiles)
    DROP POLICY IF EXISTS "VPM and staff can insert audience messages" ON audience_messages;
    CREATE POLICY "VPM and staff can insert audience messages" ON audience_messages
      FOR INSERT
      WITH CHECK (
        auth.role() = 'authenticated'
        AND EXISTS (
          SELECT 1 FROM public.profiles
          WHERE id = auth.uid()
          AND role IN ('admin_national', 'admin_provincial', 'chef_service', 'assistant_vpm')
        )
      );
  END IF;
END $$;

-- Vérification
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'audience_messages' ORDER BY policyname;
