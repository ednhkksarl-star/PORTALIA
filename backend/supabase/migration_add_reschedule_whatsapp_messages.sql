-- Migration: Création automatique de messages WhatsApp pour la reprogrammation
-- Description: 
--   1. Créer un trigger pour générer automatiquement les décisions et messages lors de la reprogrammation
--   2. Permettre aux hôtes non-admins de reprogrammer leurs audiences

-- ============================================
-- 1. FONCTION POUR CRÉER DÉCISION ET MESSAGE LORS DE REPROGRAMMATION
-- ============================================
CREATE OR REPLACE FUNCTION create_reschedule_message()
RETURNS TRIGGER AS $$
DECLARE
  v_decision_id UUID;
  v_message_id UUID;
  v_template RECORD;
  v_message_content TEXT;
  v_old_date TEXT;
  v_old_time TEXT;
  v_new_date TEXT;
  v_new_time TEXT;
  v_service_name TEXT;
BEGIN
  -- Vérifier si c'est une reprogrammation (date/heure changées et status confirmé)
  IF NEW.status = 'confirmed' 
     AND OLD.status = 'confirmed'
     AND NEW.scheduled_date IS NOT NULL
     AND NEW.scheduled_time IS NOT NULL
     AND (
       OLD.scheduled_date IS NULL 
       OR OLD.scheduled_date != NEW.scheduled_date
       OR OLD.scheduled_time IS NULL
       OR OLD.scheduled_time != NEW.scheduled_time
     ) THEN
    
    -- Récupérer le nom du service
    v_service_name := NEW.service_name;
    
    -- Formater les dates
    IF OLD.scheduled_date IS NOT NULL THEN
      v_old_date := TO_CHAR(OLD.scheduled_date, 'DD/MM/YYYY');
      v_old_time := TO_CHAR(OLD.scheduled_time, 'HH24:MI');
    ELSE
      v_old_date := 'Non programmée';
      v_old_time := '';
    END IF;
    
    v_new_date := TO_CHAR(NEW.scheduled_date, 'DD/MM/YYYY');
    v_new_time := TO_CHAR(NEW.scheduled_time, 'HH24:MI');
    
    -- Créer la décision de reprogrammation
    INSERT INTO audience_decisions (
      audience_request_id,
      decision_type,
      decided_by,
      decision_date,
      new_scheduled_date,
      new_scheduled_time,
      reschedule_reason
    ) VALUES (
      NEW.id,
      'rescheduled',
      NEW.host_id,
      NOW(),
      NEW.scheduled_date,
      NEW.scheduled_time,
      'Reprogrammation par ' || COALESCE((SELECT full_name FROM profiles WHERE id = NEW.host_id), 'hôte')
    )
    RETURNING id INTO v_decision_id;
    
    -- Récupérer le template de reprogrammation
    SELECT * INTO v_template
    FROM message_templates
    WHERE template_type = 'reschedule'
      AND is_active = true
      AND is_default = true
    LIMIT 1;
    
    -- Si pas de template, créer un message par défaut
    IF v_template IS NULL THEN
      v_message_content := 'Bonjour ' || COALESCE(NEW.requester_title || ' ', '') || NEW.requester_name || E',\n\n' ||
        'Votre audience a été reprogrammée.\n\n' ||
        CASE 
          WHEN v_old_date != 'Non programmée' THEN 'Ancienne date: ' || v_old_date || ' à ' || v_old_time || E'\n'
          ELSE ''
        END ||
        'Nouvelle date: ' || v_new_date || ' à ' || v_new_time || E'\n\n' ||
        'Vous êtes attendu(e) au bureau du ' || v_service_name || '.\n\n' ||
        'Votre code de vérification est : ' || COALESCE(NEW.verification_code, '') || E'.\n\n' ||
        'Présentez-vous avec ce code et une pièce d''identité.\n\n' ||
        'Merci de votre compréhension.';
    ELSE
      -- Remplacer les variables du template
      v_message_content := v_template.content;
      v_message_content := REPLACE(v_message_content, '{{requester_title}}', COALESCE(NEW.requester_title || ' ', ''));
      v_message_content := REPLACE(v_message_content, '{{requester_name}}', NEW.requester_name);
      v_message_content := REPLACE(v_message_content, '{{service_name}}', v_service_name);
      v_message_content := REPLACE(v_message_content, '{{old_scheduled_date}}', v_old_date);
      v_message_content := REPLACE(v_message_content, '{{old_scheduled_time}}', v_old_time);
      v_message_content := REPLACE(v_message_content, '{{new_scheduled_date}}', v_new_date);
      v_message_content := REPLACE(v_message_content, '{{new_scheduled_time}}', v_new_time);
      v_message_content := REPLACE(v_message_content, '{{verification_code}}', COALESCE(NEW.verification_code, ''));
    END IF;
    
    -- Créer le message
    INSERT INTO audience_messages (
      decision_id,
      audience_request_id,
      message_type,
      template_used,
      message_content,
      message_content_final,
      verification_code,
      status
    ) VALUES (
      v_decision_id,
      NEW.id,
      'reschedule',
      COALESCE(v_template.template_name, 'Template par défaut'),
      v_message_content,
      v_message_content,
      COALESCE(NEW.verification_code, ''),
      'generated'
    )
    RETURNING id INTO v_message_id;
    
    -- Créer une notification pour l'assistant VPM
    INSERT INTO audience_notifications (
      decision_id,
      audience_request_id,
      recipient_id,
      recipient_role,
      notification_type,
      title,
      message,
      includes_verification_code
    )
    SELECT 
      v_decision_id,
      NEW.id,
      p.id,
      'assistant',
      'message_ready',
      'Message de reprogrammation prêt',
      'Un message de reprogrammation a été généré pour ' || NEW.requester_name || '.',
      true
    FROM profiles p
    WHERE (p.role LIKE '%assistant%' AND p.role LIKE '%vpm%')
       OR p.role LIKE '%assvpm%'
    LIMIT 1;
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 2. CRÉER LE TRIGGER
-- ============================================
DROP TRIGGER IF EXISTS trigger_create_reschedule_message ON audience_requests;

CREATE TRIGGER trigger_create_reschedule_message
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (
    NEW.status = 'confirmed' 
    AND OLD.status = 'confirmed'
    AND NEW.scheduled_date IS NOT NULL
    AND NEW.scheduled_time IS NOT NULL
    AND (
      OLD.scheduled_date IS NULL 
      OR OLD.scheduled_date != NEW.scheduled_date
      OR OLD.scheduled_time IS NULL
      OR OLD.scheduled_time != NEW.scheduled_time
    )
  )
  EXECUTE FUNCTION create_reschedule_message();

-- ============================================
-- 3. COMMENTAIRES
-- ============================================
COMMENT ON FUNCTION create_reschedule_message IS 'Crée automatiquement une décision et un message WhatsApp lors de la reprogrammation d''une audience';

