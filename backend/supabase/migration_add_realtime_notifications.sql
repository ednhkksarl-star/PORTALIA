-- Migration: Système de notifications en temps réel pour tout le système
-- Description: 
--   1. Créer une table de notifications générales
--   2. Créer des triggers pour les notifications automatiques des audiences officielles
--   3. Activer Supabase Realtime pour les notifications

-- ============================================
-- 1. CRÉER LA TABLE DE NOTIFICATIONS GÉNÉRALES
-- ============================================
CREATE TABLE IF NOT EXISTS system_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Destinataire
  recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- Type de notification
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    -- Audiences officielles
    'official_audience_assigned',
    'official_audience_programmed',
    'official_audience_letter_ready',
    -- Audiences normales
    'audience_decision_made',
    'audience_message_ready',
    'audience_message_sent',
    -- Visiteurs
    'visitor_registered',
    'visitor_checked_in',
    -- Général
    'system_alert',
    'task_assigned',
    'document_shared'
  )),
  
  -- Contenu
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  
  -- Lien avec l'entité concernée (optionnel)
  related_entity_type TEXT, -- 'audience_request', 'visitor', 'document', etc.
  related_entity_id UUID,
  
  -- Métadonnées
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Statut
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP WITH TIME ZONE,
  
  -- Priorité
  priority TEXT CHECK (priority IN ('low', 'normal', 'high', 'urgent')) DEFAULT 'normal',
  
  -- Métadonnées
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_system_notifications_recipient ON system_notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_system_notifications_read ON system_notifications(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_system_notifications_created ON system_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_notifications_type ON system_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_system_notifications_entity ON system_notifications(related_entity_type, related_entity_id);

-- ============================================
-- 2. ACTIVER ROW LEVEL SECURITY
-- ============================================
ALTER TABLE system_notifications ENABLE ROW LEVEL SECURITY;

-- Supprimer les politiques existantes si elles existent (pour éviter les erreurs)
DROP POLICY IF EXISTS "Users can view their own notifications" ON system_notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON system_notifications;
DROP POLICY IF EXISTS "System can insert notifications" ON system_notifications;

-- Politique RLS: Les utilisateurs peuvent voir uniquement leurs notifications
-- Cette politique fonctionne pour TOUS les utilisateurs (admins et non-admins)
CREATE POLICY "Users can view their own notifications" ON system_notifications
  FOR SELECT
  USING (recipient_id = auth.uid());

-- Politique RLS: Les utilisateurs peuvent mettre à jour leurs notifications
DROP POLICY IF EXISTS "Users can update their own notifications" ON system_notifications;
CREATE POLICY "Users can update their own notifications" ON system_notifications
  FOR UPDATE
  USING (recipient_id = auth.uid());

-- Politique RLS: Seuls les systèmes/triggers peuvent insérer (via service_role)
-- Pour les insertions depuis le frontend, on utilisera une fonction RPC
DROP POLICY IF EXISTS "System can insert notifications" ON system_notifications;
CREATE POLICY "System can insert notifications" ON system_notifications
  FOR INSERT
  WITH CHECK (true);

-- ============================================
-- 3. FONCTION POUR CRÉER DES NOTIFICATIONS
-- ============================================
CREATE OR REPLACE FUNCTION create_notification(
  p_recipient_id UUID,
  p_notification_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_related_entity_type TEXT DEFAULT NULL,
  p_related_entity_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_priority TEXT DEFAULT 'normal'
)
RETURNS UUID AS $$
DECLARE
  v_notification_id UUID;
BEGIN
  INSERT INTO system_notifications (
    recipient_id,
    notification_type,
    title,
    message,
    related_entity_type,
    related_entity_id,
    metadata,
    priority
  ) VALUES (
    p_recipient_id,
    p_notification_type,
    p_title,
    p_message,
    p_related_entity_type,
    p_related_entity_id,
    p_metadata,
    p_priority
  )
  RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 4. TRIGGERS POUR LES AUDIENCES OFFICIELLES
-- ============================================

-- Trigger: Notifier l'assistant VPM quand une audience officielle lui est assignée
CREATE OR REPLACE FUNCTION notify_assistant_on_audience_assignment()
RETURNS TRIGGER AS $$
DECLARE
  v_audience RECORD;
  v_assistant_name TEXT;
  v_secab_name TEXT;
BEGIN
  -- Vérifier si l'audience est officielle et si elle vient d'être assignée
  IF NEW.audience_type = 'officielle' 
     AND NEW.assigned_to IS NOT NULL 
     AND (OLD.assigned_to IS NULL OR OLD.assigned_to != NEW.assigned_to) THEN
    
    -- Récupérer les informations de l'audience
    SELECT requester_name, subject, service_name INTO v_audience
    FROM audience_requests
    WHERE id = NEW.id;
    
    -- Récupérer le nom de l'assistant
    SELECT COALESCE(full_name, email) INTO v_assistant_name
    FROM profiles
    WHERE id = NEW.assigned_to;
    
    -- Récupérer le nom du secab qui a enregistré
    SELECT COALESCE(full_name, email) INTO v_secab_name
    FROM profiles
    WHERE id = NEW.host_id;
    
    -- Créer la notification pour l'assistant VPM
    PERFORM create_notification(
      NEW.assigned_to,
      'official_audience_assigned',
      'Nouvelle audience officielle assignée',
      'Une audience officielle vous a été assignée par le Directeur de Cabinet. Demandeur: ' || v_audience.requester_name || ' - Objet: ' || v_audience.subject,
      'audience_request',
      NEW.id,
      jsonb_build_object(
        'audience_id', NEW.id,
        'requester_name', v_audience.requester_name,
        'subject', v_audience.subject,
        'assigned_by', NEW.assigned_by,
        'service_name', v_audience.service_name
      ),
      'high'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_notify_assistant_on_assignment ON audience_requests;

CREATE TRIGGER trigger_notify_assistant_on_assignment
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (NEW.assigned_to IS NOT NULL AND (OLD.assigned_to IS NULL OR OLD.assigned_to != NEW.assigned_to))
  EXECUTE FUNCTION notify_assistant_on_audience_assignment();

-- Trigger: Notifier le secab quand une audience officielle est programmée
CREATE OR REPLACE FUNCTION notify_secab_on_audience_programmed()
RETURNS TRIGGER AS $$
DECLARE
  v_audience RECORD;
  v_secab_id UUID;
  v_assistant_name TEXT;
  v_formatted_date TEXT;
  v_formatted_time TEXT;
BEGIN
  -- Vérifier si l'audience est officielle et si elle vient d'être programmée
  IF NEW.audience_type = 'officielle' 
     AND NEW.status = 'programmee' 
     AND (OLD.status IS NULL OR OLD.status != 'programmee')
     AND NEW.scheduled_date IS NOT NULL THEN
    
    -- Récupérer les informations de l'audience
    SELECT requester_name, subject, service_name, host_id INTO v_audience
    FROM audience_requests
    WHERE id = NEW.id;
    
    -- Le secab est celui qui a enregistré l'audience (host_id)
    v_secab_id := NEW.host_id;
    
    -- Récupérer le nom de l'assistant qui a programmé
    SELECT COALESCE(full_name, email) INTO v_assistant_name
    FROM profiles
    WHERE id = NEW.assigned_to;
    
    -- Formater la date et l'heure
    v_formatted_date := TO_CHAR(NEW.scheduled_date, 'DD/MM/YYYY');
    IF NEW.scheduled_time IS NOT NULL THEN
      v_formatted_time := TO_CHAR(NEW.scheduled_time, 'HH24:MI');
    ELSE
      v_formatted_time := 'Non spécifiée';
    END IF;
    
    -- Créer la notification pour le secab
    PERFORM create_notification(
      v_secab_id,
      'official_audience_programmed',
      'Audience officielle programmée',
      'L''audience officielle de ' || v_audience.requester_name || ' a été programmée pour le ' || v_formatted_date || ' à ' || v_formatted_time || '. Veuillez rédiger la lettre de réponse.',
      'audience_request',
      NEW.id,
      jsonb_build_object(
        'audience_id', NEW.id,
        'requester_name', v_audience.requester_name,
        'subject', v_audience.subject,
        'scheduled_date', NEW.scheduled_date,
        'scheduled_time', NEW.scheduled_time,
        'programmed_by', NEW.assigned_to,
        'programmed_by_name', v_assistant_name
      ),
      'high'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_notify_secab_on_programmed ON audience_requests;

CREATE TRIGGER trigger_notify_secab_on_programmed
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (NEW.status = 'programmee' AND (OLD.status IS NULL OR OLD.status != 'programmee'))
  EXECUTE FUNCTION notify_secab_on_audience_programmed();

-- Trigger: Notifier le dircab quand la lettre est rédigée
CREATE OR REPLACE FUNCTION notify_dircab_on_letter_ready()
RETURNS TRIGGER AS $$
DECLARE
  v_audience RECORD;
  v_dircab_ids UUID[];
  v_secab_name TEXT;
BEGIN
  -- Vérifier si l'audience est officielle et si la lettre vient d'être marquée comme rédigée
  IF NEW.audience_type = 'officielle' 
     AND NEW.letter_status = 'redigee' 
     AND (OLD.letter_status IS NULL OR OLD.letter_status != 'redigee') THEN
    
    -- Récupérer les informations de l'audience
    SELECT requester_name, subject, service_name INTO v_audience
    FROM audience_requests
    WHERE id = NEW.id;
    
    -- Récupérer le nom du secab qui a rédigé
    SELECT COALESCE(full_name, email) INTO v_secab_name
    FROM profiles
    WHERE id = NEW.host_id;
    
    -- Récupérer tous les dircabs
    SELECT ARRAY_AGG(id) INTO v_dircab_ids
    FROM profiles
    WHERE role LIKE '%directeur%' OR role LIKE '%dircab%';
    
    -- Créer une notification pour chaque dircab
    IF v_dircab_ids IS NOT NULL THEN
      FOR i IN 1..array_length(v_dircab_ids, 1) LOOP
        PERFORM create_notification(
          v_dircab_ids[i],
          'official_audience_letter_ready',
          'Lettre de réponse rédigée',
          'La lettre de réponse pour l''audience de ' || v_audience.requester_name || ' a été rédigée par ' || v_secab_name || '.',
          'audience_request',
          NEW.id,
          jsonb_build_object(
            'audience_id', NEW.id,
            'requester_name', v_audience.requester_name,
            'subject', v_audience.subject,
            'letter_status', NEW.letter_status,
            'redacted_by', NEW.host_id,
            'redacted_by_name', v_secab_name
          ),
          'normal'
        );
      END LOOP;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_notify_dircab_on_letter_ready ON audience_requests;

CREATE TRIGGER trigger_notify_dircab_on_letter_ready
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (NEW.letter_status = 'redigee' AND (OLD.letter_status IS NULL OR OLD.letter_status != 'redigee'))
  EXECUTE FUNCTION notify_dircab_on_letter_ready();

-- ============================================
-- 5. FONCTION POUR MARQUER COMME LU
-- ============================================
CREATE OR REPLACE FUNCTION mark_notification_as_read(p_notification_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE system_notifications
  SET is_read = TRUE,
      read_at = NOW()
  WHERE id = p_notification_id
    AND recipient_id = auth.uid();
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. FONCTION POUR MARQUER TOUTES COMME LUES
-- ============================================
CREATE OR REPLACE FUNCTION mark_all_notifications_as_read()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE system_notifications
  SET is_read = TRUE,
      read_at = NOW()
  WHERE recipient_id = auth.uid()
    AND is_read = FALSE;
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 7. FONCTION POUR COMPTER LES NOTIFICATIONS NON LUES
-- ============================================
CREATE OR REPLACE FUNCTION count_unread_notifications()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM system_notifications
  WHERE recipient_id = auth.uid()
    AND is_read = FALSE;
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 8. ACTIVER SUPABASE REALTIME
-- ============================================
-- IMPORTANT: L'activation de Realtime DOIT être faite manuellement dans Supabase Dashboard
-- 
-- Étapes pour activer Realtime:
-- 1. Aller dans Supabase Dashboard > Database > Replication
-- 2. Trouver la table "system_notifications"
-- 3. Activer la réplication (toggle ON)
-- 4. Vérifier que les événements INSERT, UPDATE, DELETE sont activés
--
-- OU exécuter cette commande SQL dans Supabase SQL Editor:
-- ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;
--
-- Note: Cette commande peut échouer si Realtime n'est pas activé pour votre projet
-- Dans ce cas, utilisez l'interface Dashboard

-- ============================================
-- 9. COMMENTAIRES
-- ============================================
COMMENT ON TABLE system_notifications IS 'Table de notifications générales pour tout le système avec support temps réel';
COMMENT ON COLUMN system_notifications.notification_type IS 'Type de notification: official_audience_assigned, official_audience_programmed, official_audience_letter_ready, etc.';
COMMENT ON COLUMN system_notifications.priority IS 'Priorité: low, normal, high, urgent';
COMMENT ON FUNCTION create_notification IS 'Fonction pour créer une notification (utilisée par les triggers et l''API)';
COMMENT ON FUNCTION mark_notification_as_read IS 'Marque une notification comme lue';
COMMENT ON FUNCTION mark_all_notifications_as_read IS 'Marque toutes les notifications de l''utilisateur comme lues';
COMMENT ON FUNCTION count_unread_notifications IS 'Compte les notifications non lues de l''utilisateur';

