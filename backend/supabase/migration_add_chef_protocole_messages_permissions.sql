-- ============================================
-- Migration: Permissions Chef de Protocole pour audience_messages
-- ============================================
-- Description: Ajoute les permissions RLS pour le chef de protocole sur audience_messages
--              pour qu'il puisse voir et envoyer les messages WhatsApp
-- ============================================

-- ============================================
-- 1. PERMISSIONS POUR AUDIENCE_MESSAGES
-- ============================================

-- Chef de Protocole peut voir tous les messages (pour envoyer les messages WhatsApp)
DROP POLICY IF EXISTS "Chef protocole can view audience messages" ON audience_messages;
CREATE POLICY "Chef protocole can view audience messages" ON audience_messages
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'chef_protocole'
        OR p.role LIKE '%chef_protocole%'
        OR p.role LIKE '%protocole%'
      )
    )
  );

-- Chef de Protocole peut modifier les messages (pour marquer comme envoyé)
DROP POLICY IF EXISTS "Chef protocole can update audience messages" ON audience_messages;
CREATE POLICY "Chef protocole can update audience messages" ON audience_messages
  FOR UPDATE
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'chef_protocole'
        OR p.role LIKE '%chef_protocole%'
        OR p.role LIKE '%protocole%'
      )
    )
  );

-- Mettre à jour la politique "Staff can view messages" pour inclure le chef de protocole
DROP POLICY IF EXISTS "Staff can view messages" ON audience_messages;
CREATE POLICY "Staff can view messages" ON audience_messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (
        profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
        OR profiles.role = 'assistant_vpm'
        OR profiles.role = 'chef_protocole'
        OR profiles.role LIKE '%assistant%'
        OR profiles.role LIKE '%vpm%'
        OR profiles.role LIKE '%protocole%'
        OR profiles.email = 'assvpm@gouv.cd'
      )
    )
  );

-- Mettre à jour la politique "Staff can update messages" pour inclure le chef de protocole
DROP POLICY IF EXISTS "Staff can update messages" ON audience_messages;
CREATE POLICY "Staff can update messages" ON audience_messages
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (
        profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
        OR profiles.role = 'assistant_vpm'
        OR profiles.role = 'chef_protocole'
        OR profiles.role LIKE '%assistant%'
        OR profiles.role LIKE '%vpm%'
        OR profiles.role LIKE '%protocole%'
        OR profiles.email = 'assvpm@gouv.cd'
      )
    )
  );

-- ============================================
-- 2. VÉRIFICATION
-- ============================================

-- Afficher les politiques créées
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'audience_messages'
ORDER BY policyname;

-- ============================================
-- 3. MESSAGE DE CONFIRMATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Permissions RLS ajoutées pour le chef de protocole sur audience_messages';
  RAISE NOTICE 'Le chef de protocole peut maintenant voir et modifier les messages WhatsApp';
END $$;

