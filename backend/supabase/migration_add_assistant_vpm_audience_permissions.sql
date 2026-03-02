-- ============================================
-- Migration: Permissions Assistant VPM pour audiences
-- Date: 2025-01-XX
-- Description: Ajoute les permissions RLS pour l'assistant VPM sur audience_messages et audience_decisions
-- ============================================

-- ============================================
-- 1. PERMISSIONS POUR AUDIENCE_MESSAGES
-- ============================================

-- Assistant VPM peut voir tous les messages (pour envoyer les messages WhatsApp)
-- Note: Cette politique doit être créée APRÈS la politique "Staff can view messages"
-- pour éviter les conflits. Si elle existe déjà, on la supprime d'abord.
DROP POLICY IF EXISTS "Assistant VPM can view audience messages" ON audience_messages;
CREATE POLICY "Assistant VPM can view audience messages" ON audience_messages
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );
  
-- S'assurer que la politique "Staff can view messages" inclut aussi l'assistant VPM
-- (Cette politique existe déjà, mais on vérifie qu'elle fonctionne)

-- Assistant VPM peut modifier les messages (pour réviser avant envoi)
DROP POLICY IF EXISTS "Assistant VPM can update audience messages" ON audience_messages;
CREATE POLICY "Assistant VPM can update audience messages" ON audience_messages
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- ============================================
-- 2. PERMISSIONS POUR AUDIENCE_DECISIONS
-- ============================================

-- Assistant VPM peut voir les décisions (pour voir les audiences validées)
DROP POLICY IF EXISTS "Assistant VPM can view audience decisions" ON audience_decisions;
CREATE POLICY "Assistant VPM can view audience decisions" ON audience_decisions
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- ============================================
-- 3. PERMISSIONS POUR AUDIENCE_NOTIFICATIONS
-- ============================================

-- Assistant VPM peut voir ses notifications
DROP POLICY IF EXISTS "Assistant VPM can view own notifications" ON audience_notifications;
CREATE POLICY "Assistant VPM can view own notifications" ON audience_notifications
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      recipient_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND (
          p.role = 'assistant_vpm'
          OR p.role LIKE '%assistant%'
          OR p.role LIKE '%vpm%'
          OR p.email = 'assvpm@gouv.cd'
        )
        AND (
          recipient_role = 'assistant'
          OR recipient_role = 'assistant_vpm'
        )
      )
    )
  );

-- Assistant VPM peut mettre à jour ses notifications (marquer comme lues)
DROP POLICY IF EXISTS "Assistant VPM can update own notifications" ON audience_notifications;
CREATE POLICY "Assistant VPM can update own notifications" ON audience_notifications
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    (
      recipient_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND (
          p.role = 'assistant_vpm'
          OR p.role LIKE '%assistant%'
          OR p.role LIKE '%vpm%'
          OR p.email = 'assvpm@gouv.cd'
        )
      )
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    (
      recipient_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND (
          p.role = 'assistant_vpm'
          OR p.role LIKE '%assistant%'
          OR p.role LIKE '%vpm%'
          OR p.email = 'assvpm@gouv.cd'
        )
      )
    )
  );

-- Assistant VPM peut créer des notifications pour le VPM (rappels)
DROP POLICY IF EXISTS "Assistant VPM can create notifications for VPM" ON audience_notifications;
CREATE POLICY "Assistant VPM can create notifications for VPM" ON audience_notifications
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
    AND (
      recipient_role = 'vpm'
      OR recipient_role = 'admin_national'
      OR recipient_role = 'chef_service'
    )
  );

-- ============================================
-- 4. VÉRIFICATION
-- ============================================

-- Vérifier que les politiques ont été créées
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE policyname LIKE '%Assistant VPM%'
ORDER BY tablename, policyname;

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Permissions RLS ajoutées pour l''assistant VPM sur audience_messages et audience_decisions';
  RAISE NOTICE 'L''assistant VPM peut maintenant voir et modifier les messages, voir les décisions et gérer ses notifications';
END $$;

