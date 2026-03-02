-- ============================================
-- Migration: Synchroniser les audiences existantes - Créer visiteurs et messages
-- ============================================
-- Description: 
--   Pour les audiences confirmées existantes qui n'ont pas encore de visiteur ou de message,
--   cette migration crée automatiquement :
--   1. Les visiteurs manquants
--   2. Les décisions manquantes
--   3. Les messages WhatsApp manquants
-- ============================================

-- ============================================
-- 1. FONCTION DE SYNCHRONISATION COMPLÈTE
-- ============================================

CREATE OR REPLACE FUNCTION sync_existing_audiences_to_visitors_and_messages()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_audience audience_requests%ROWTYPE;
  v_visitor_id uuid;
  v_decision_id uuid;
  v_message_id uuid;
  v_full_name text;
  v_message_content text;
  v_formatted_date text;
  v_formatted_time text;
  v_visitors_created integer := 0;
  v_messages_created integer := 0;
  v_decisions_created integer := 0;
BEGIN
  -- Parcourir toutes les audiences confirmées
  FOR v_audience IN
    SELECT *
    FROM audience_requests
    WHERE status = 'confirmed'
      AND scheduled_date IS NOT NULL
  LOOP
    v_full_name := COALESCE(v_audience.requester_title || ' ', '') || v_audience.requester_name;
    
    -- 1. Vérifier et créer le visiteur si nécessaire
    SELECT id INTO v_visitor_id
    FROM visitors 
    WHERE audience_request_id = v_audience.id
    LIMIT 1;
    
    IF v_visitor_id IS NULL THEN
      -- Créer le visiteur
      INSERT INTO visitors (
        full_name,
        company,
        host_name,
        purpose,
        status,
        scheduled_date,
        scheduled_time,
        verification_code,
        audience_request_id,
        service_concerné_id,
        created_by,
        check_in_time
      )
      VALUES (
        v_full_name,
        v_audience.requester_company,
        v_audience.service_name,
        v_audience.subject || COALESCE(' - ' || v_audience.purpose, ''),
        'expected',
        v_audience.scheduled_date,
        v_audience.scheduled_time,
        v_audience.verification_code,
        v_audience.id,
        v_audience.service_id,
        COALESCE(v_audience.host_id, '00000000-0000-0000-0000-000000000000'::uuid),
        NULL
      )
      RETURNING id INTO v_visitor_id;
      
      v_visitors_created := v_visitors_created + 1;
    END IF;
    
    -- 2. Vérifier et créer la décision si nécessaire
    SELECT id INTO v_decision_id
    FROM audience_decisions
    WHERE audience_request_id = v_audience.id
    ORDER BY created_at DESC
    LIMIT 1;
    
    IF v_decision_id IS NULL THEN
      -- Créer la décision
      INSERT INTO audience_decisions (
        audience_request_id,
        decision_type,
        decided_by,
        decision_date
      )
      VALUES (
        v_audience.id,
        'validated',
        COALESCE(v_audience.host_id, '00000000-0000-0000-0000-000000000000'::uuid),
        COALESCE(v_audience.updated_at, now())
      )
      RETURNING id INTO v_decision_id;
      
      v_decisions_created := v_decisions_created + 1;
    END IF;
    
    -- 3. Vérifier et créer le message si nécessaire (seulement si WhatsApp pas encore envoyé)
    IF (v_audience.whatsapp_message_sent = false OR v_audience.whatsapp_message_sent IS NULL)
       AND (v_audience.whatsapp_sent_at IS NULL) THEN
      
      -- Vérifier qu'un message n'existe pas déjà
      SELECT id INTO v_message_id
      FROM audience_messages 
      WHERE audience_request_id = v_audience.id 
      AND status IN ('generated', 'reviewed')
      LIMIT 1;
      
      IF v_message_id IS NULL THEN
        -- Formater la date et l'heure
        v_formatted_date := to_char(v_audience.scheduled_date, 'DD/MM/YYYY');
        v_formatted_time := COALESCE(v_audience.scheduled_time::text, '');
        
        -- Générer le message (utiliser E'\n' pour les sauts de ligne en PostgreSQL)
        v_message_content := format(
          'Bonjour %s %s,' || E'\n\n' ||
          'Votre demande d''audience a été validée. Vous êtes attendu(e) au bureau du %s le %s à %s.' || E'\n\n' ||
          'Votre code de vérification est : %s. Communiquez ce code au service protocole lors de votre arrivée.' || E'\n\n' ||
          'Présentez-vous avec ce code de vérification et une pièce d''identité.' || E'\n\n' ||
          'Merci de votre compréhension.',
          COALESCE(v_audience.requester_title || ' ', ''),
          v_audience.requester_name,
          v_audience.service_name,
          v_formatted_date,
          v_formatted_time,
          COALESCE(v_audience.verification_code, 'EN ATTENTE')
        );
        
        -- Insérer le message
        INSERT INTO audience_messages (
          decision_id,
          audience_request_id,
          message_type,
          template_used,
          message_content,
          message_content_final,
          verification_code,
          status
        )
        VALUES (
          v_decision_id,
          v_audience.id,
          'validation',
          'auto_generated',
          v_message_content,
          v_message_content,
          COALESCE(v_audience.verification_code, ''),
          'generated'
        )
        RETURNING id INTO v_message_id;
        
        v_messages_created := v_messages_created + 1;
      END IF;
    END IF;
  END LOOP;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', format('%s visiteur(s) créé(s), %s décision(s) créée(s), %s message(s) créé(s)', 
      v_visitors_created, v_decisions_created, v_messages_created),
    'visitors_created', v_visitors_created,
    'decisions_created', v_decisions_created,
    'messages_created', v_messages_created
  );
END;
$$;

-- ============================================
-- 2. EXÉCUTER LA SYNCHRONISATION
-- ============================================

-- Exécuter la synchronisation pour toutes les audiences confirmées existantes
SELECT sync_existing_audiences_to_visitors_and_messages();

-- ============================================
-- 3. COMMENTAIRES
-- ============================================

COMMENT ON FUNCTION sync_existing_audiences_to_visitors_and_messages IS 'Synchronise les audiences confirmées existantes : crée les visiteurs, décisions et messages manquants';

-- ============================================
-- 4. MESSAGE DE CONFIRMATION
-- ============================================

DO $$
DECLARE
  v_result jsonb;
BEGIN
  v_result := sync_existing_audiences_to_visitors_and_messages();
  RAISE NOTICE 'Migration terminée: Synchronisation des audiences existantes';
  RAISE NOTICE 'Résultat: %', v_result->>'message';
END $$;

