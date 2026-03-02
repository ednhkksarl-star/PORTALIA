-- ============================================
-- Migration: Table de chat entre VPM et Assistant VPM
-- Date: 2025-01-XX
-- Description: Crée une table pour l'échange écrit entre le VPM et son assistant
-- ============================================

-- ============================================
-- 1. CRÉER LA TABLE VPM_ASSISTANT_MESSAGES
-- ============================================

CREATE TABLE IF NOT EXISTS vpm_assistant_messages (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Expéditeur et destinataire
  sender_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  recipient_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- Contenu du message
  message text NOT NULL,
  message_type text DEFAULT 'chat' CHECK (message_type IN ('chat', 'reminder', 'notification')),
  
  -- Lien optionnel avec une audience (pour les rappels)
  audience_request_id uuid REFERENCES audience_requests(id) ON DELETE SET NULL,
  
  -- Statut
  is_read boolean DEFAULT false,
  read_at timestamp with time zone,
  
  -- Métadonnées
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_vpm_assistant_messages_sender ON vpm_assistant_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_vpm_assistant_messages_recipient ON vpm_assistant_messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_vpm_assistant_messages_created_at ON vpm_assistant_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_vpm_assistant_messages_audience ON vpm_assistant_messages(audience_request_id);

-- ============================================
-- 2. ACTIVER RLS
-- ============================================

ALTER TABLE vpm_assistant_messages ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 3. POLITIQUES RLS
-- ============================================

-- VPM peut voir les messages où il est expéditeur ou destinataire
DROP POLICY IF EXISTS "VPM can view own messages" ON vpm_assistant_messages;
CREATE POLICY "VPM can view own messages" ON vpm_assistant_messages
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      sender_id = auth.uid()
      OR recipient_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'admin_national'
        OR p.email = 'admin@gouv.cd'
        OR p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- VPM peut créer des messages
DROP POLICY IF EXISTS "VPM can create messages" ON vpm_assistant_messages;
CREATE POLICY "VPM can create messages" ON vpm_assistant_messages
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated' AND
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'admin_national'
        OR p.email = 'admin@gouv.cd'
        OR p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- VPM peut mettre à jour ses messages (marquer comme lus)
DROP POLICY IF EXISTS "VPM can update own messages" ON vpm_assistant_messages;
CREATE POLICY "VPM can update own messages" ON vpm_assistant_messages
  FOR UPDATE
  USING (
    auth.role() = 'authenticated' AND
    recipient_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'admin_national'
        OR p.email = 'admin@gouv.cd'
        OR p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    recipient_id = auth.uid()
  );

-- ============================================
-- 4. TRIGGER POUR UPDATED_AT
-- ============================================

CREATE OR REPLACE FUNCTION update_vpm_assistant_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_vpm_assistant_messages_updated_at ON vpm_assistant_messages;
CREATE TRIGGER trigger_update_vpm_assistant_messages_updated_at
  BEFORE UPDATE ON vpm_assistant_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_vpm_assistant_messages_updated_at();

-- ============================================
-- 5. VÉRIFICATION
-- ============================================

-- Vérifier que la table a été créée
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'vpm_assistant_messages';

-- Vérifier les politiques RLS
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'vpm_assistant_messages'
ORDER BY policyname;

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Table vpm_assistant_messages créée avec succès';
  RAISE NOTICE 'Le VPM et l''assistant VPM peuvent maintenant échanger des messages';
END $$;

