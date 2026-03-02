-- ============================================
-- Migration: Mettre à jour la politique Staff can view messages pour inclure l'assistant VPM
-- Date: 2025-01-XX
-- Description: Met à jour la politique RLS pour permettre à l'assistant VPM de voir les messages
-- ============================================

-- Supprimer l'ancienne politique
DROP POLICY IF EXISTS "Staff can view messages" ON audience_messages;

-- Recréer la politique avec l'assistant VPM inclus
CREATE POLICY "Staff can view messages" ON audience_messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (
        profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
        OR profiles.role = 'assistant_vpm'
        OR profiles.role LIKE '%assistant%'
        OR profiles.role LIKE '%vpm%'
        OR profiles.email = 'assvpm@gouv.cd'
      )
    )
  );

-- Supprimer l'ancienne politique UPDATE
DROP POLICY IF EXISTS "Staff can update messages" ON audience_messages;

-- Recréer la politique UPDATE avec l'assistant VPM inclus
CREATE POLICY "Staff can update messages" ON audience_messages
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (
        profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
        OR profiles.role = 'assistant_vpm'
        OR profiles.role LIKE '%assistant%'
        OR profiles.role LIKE '%vpm%'
        OR profiles.email = 'assvpm@gouv.cd'
      )
    )
  );

-- Vérification
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'audience_messages'
  AND policyname LIKE '%Staff%'
ORDER BY policyname;

-- Message de confirmation
DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Politique "Staff can view messages" mise à jour pour inclure l''assistant VPM';
END $$;

