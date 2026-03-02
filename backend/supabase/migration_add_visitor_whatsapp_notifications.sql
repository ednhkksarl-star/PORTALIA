-- ============================================
-- Migration: Notifications pour Visiteurs sans Message WhatsApp
-- ============================================
-- Description: 
--   1. Crée des notifications pour l'assistant VPM, DirCab, ParSec et protocole
--      quand un visiteur est créé depuis une audience mais n'a pas encore reçu de message WhatsApp
--   2. Ajoute des politiques RLS pour que ces rôles voient tous les visiteurs créés depuis les audiences
--   3. Crée une fonction helper pour identifier l'équipe VPM et protocole
-- ============================================

-- ============================================
-- 1. CRÉER UNE FONCTION HELPER POUR IDENTIFIER L'ÉQUIPE VPM ET PROTOCOLE
-- ============================================

CREATE OR REPLACE FUNCTION is_vpm_team_member_for_visitors(uid uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  v_profile profiles%ROWTYPE;
BEGIN
  -- Récupérer le profil
  SELECT * INTO v_profile
  FROM profiles
  WHERE id = uid
  LIMIT 1;
  
  IF v_profile IS NULL THEN
    RETURN false;
  END IF;
  
  -- Vérifier si c'est un membre de l'équipe VPM ou du protocole
  RETURN (
    -- VPM / Admins
    v_profile.role IN ('admin_national', 'admin_provincial')
    OR v_profile.email = 'admin@gouv.cd'
    -- Assistant VPM
    OR v_profile.role = 'assistant_vpm'
    OR v_profile.role LIKE '%assistant%vpm%'
    OR v_profile.role LIKE '%assistant%'
    OR v_profile.email = 'assvpm@gouv.cd'
    -- Directeur de cabinet
    OR v_profile.role LIKE '%directeur%'
    OR v_profile.role LIKE '%dircab%'
    OR v_profile.role LIKE '%cabinet%'
    -- ParSec (Secrétaire Particulier)
    OR v_profile.role LIKE '%parsec%'
    OR v_profile.role LIKE '%sec_particulier%'
    OR v_profile.role LIKE '%sec_parti%'
    -- Protocole (tous les rôles protocole)
    OR v_profile.role LIKE '%protocole%'
    OR v_profile.role LIKE '%accueil%'
    OR v_profile.role = 'chef_protocole'
    OR v_profile.role = 'agent_accueil'
    OR v_profile.role = 'protocole_orientation'
    OR v_profile.role = 'reception_centrale'
  );
END;
$$;

-- ============================================
-- 2. MODIFIER LA FONCTION DE CRÉATION/MISE À JOUR POUR AJOUTER LES NOTIFICATIONS
-- ============================================

-- Note: Cette fonction remplace celle créée dans migration_improve_audience_visitor_sync.sql
-- Le trigger trigger_create_or_update_visitor_from_audience doit déjà exister
-- Si ce n'est pas le cas, il sera créé dans migration_improve_audience_visitor_sync.sql

CREATE OR REPLACE FUNCTION create_or_update_visitor_from_audience()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_visitor_id uuid;
  v_full_name text;
  v_whatsapp_sent boolean;
  v_recipient_ids uuid[];
  v_recipient_id uuid;
  v_decision_id uuid;
BEGIN
  -- Se déclencher uniquement pour les audiences confirmées (validées ou reprogrammées)
  IF NEW.status = 'confirmed' AND NEW.scheduled_date IS NOT NULL THEN
    
    -- Construire le nom complet
    v_full_name := COALESCE(NEW.requester_title || ' ', '') || NEW.requester_name;
    
    -- Vérifier si le message WhatsApp a été envoyé
    v_whatsapp_sent := COALESCE(NEW.whatsapp_message_sent, false) OR (NEW.whatsapp_sent_at IS NOT NULL);
    
    -- Vérifier si un visiteur existe déjà pour cette audience
    SELECT id INTO v_visitor_id
    FROM visitors 
    WHERE audience_request_id = NEW.id
    LIMIT 1;
    
    IF v_visitor_id IS NOT NULL THEN
      -- MISE À JOUR : Visiteur existe déjà (reprogrammation)
      UPDATE visitors
      SET
        full_name = v_full_name,
        company = NEW.requester_company,
        host_name = NEW.service_name,
        purpose = NEW.subject || COALESCE(' - ' || NEW.purpose, ''),
        scheduled_date = NEW.scheduled_date,
        scheduled_time = NEW.scheduled_time,
        verification_code = COALESCE(NEW.verification_code, verification_code),
        service_concerné_id = NEW.service_id,
        -- Si le visiteur était déjà présent, ne pas changer son statut
        status = CASE 
          WHEN status = 'present' THEN 'present' -- Garder présent si déjà arrivé
          WHEN status = 'departed' THEN 'departed' -- Garder parti si déjà parti
          ELSE 'expected' -- Sinon, remettre en attente
        END
      WHERE id = v_visitor_id;
      
      -- Si reprogrammation et message pas encore envoyé, créer une notification
      IF NOT v_whatsapp_sent THEN
        -- Récupérer la dernière décision pour cette audience
        SELECT id INTO v_decision_id
        FROM audience_decisions
        WHERE audience_request_id = NEW.id
        ORDER BY created_at DESC
        LIMIT 1;
        
        -- Si pas de décision, créer une décision factice pour la notification
        IF v_decision_id IS NULL THEN
          INSERT INTO audience_decisions (
            audience_request_id,
            decision_type,
            decided_by,
            decision_date
          )
          VALUES (
            NEW.id,
            'validated',
            COALESCE(NEW.host_id, auth.uid()),
            now()
          )
          RETURNING id INTO v_decision_id;
        END IF;
        
        -- Notifier l'assistant VPM, DirCab, ParSec et protocole
        FOR v_recipient_id IN
          SELECT p.id
          FROM profiles p
          WHERE is_vpm_team_member_for_visitors(p.id)
            AND p.id != COALESCE(NEW.host_id, auth.uid()) -- Ne pas notifier celui qui a validé
        LOOP
          INSERT INTO audience_notifications (
            decision_id,
            audience_request_id,
            recipient_id,
            recipient_role,
            notification_type,
            title,
            message,
            includes_verification_code,
            is_read
          )
          VALUES (
            v_decision_id,
            NEW.id,
            v_recipient_id,
            CASE 
              WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%assistant%' THEN 'assistant'
              WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%directeur%' OR (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%dircab%' THEN 'parsec'
              WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%parsec%' THEN 'parsec'
              ELSE 'protocol'
            END,
            'message_ready',
            format('Nouveau visiteur créé - Message WhatsApp en attente: %s', v_full_name),
            format('Un visiteur a été créé depuis une audience validée mais le message WhatsApp n''a pas encore été envoyé. Visiteur: %s, Date: %s à %s, Service: %s', 
              v_full_name,
              NEW.scheduled_date,
              COALESCE(NEW.scheduled_time::text, 'Non définie'),
              NEW.service_name
            ),
            NEW.verification_code IS NOT NULL,
            false
          )
          ON CONFLICT DO NOTHING; -- Éviter les doublons
        END LOOP;
      END IF;
      
    ELSE
      -- CRÉATION : Nouveau visiteur (validation initiale)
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
        NEW.requester_company,
        NEW.service_name,
        NEW.subject || COALESCE(' - ' || NEW.purpose, ''),
        'expected', -- Statut initial : attendu
        NEW.scheduled_date,
        NEW.scheduled_time,
        NEW.verification_code,
        NEW.id,
        NEW.service_id,
        COALESCE(NEW.host_id, auth.uid()), -- Créé par l'hôte qui a validé, ou l'utilisateur actuel
        NULL -- Pas encore arrivé
      )
      RETURNING id INTO v_visitor_id;
      
      -- Si le message WhatsApp n'a pas encore été envoyé, créer des notifications
      IF NOT v_whatsapp_sent THEN
        -- Récupérer ou créer la décision pour cette audience
        SELECT id INTO v_decision_id
        FROM audience_decisions
        WHERE audience_request_id = NEW.id
        ORDER BY created_at DESC
        LIMIT 1;
        
        -- Si pas de décision, créer une décision factice pour la notification
        IF v_decision_id IS NULL THEN
          INSERT INTO audience_decisions (
            audience_request_id,
            decision_type,
            decided_by,
            decision_date
          )
          VALUES (
            NEW.id,
            'validated',
            COALESCE(NEW.host_id, auth.uid()),
            now()
          )
          RETURNING id INTO v_decision_id;
        END IF;
        
        -- Notifier l'assistant VPM, DirCab, ParSec et protocole
        FOR v_recipient_id IN
          SELECT p.id
          FROM profiles p
          WHERE is_vpm_team_member_for_visitors(p.id)
            AND p.id != COALESCE(NEW.host_id, auth.uid()) -- Ne pas notifier celui qui a validé
        LOOP
          INSERT INTO audience_notifications (
            decision_id,
            audience_request_id,
            recipient_id,
            recipient_role,
            notification_type,
            title,
            message,
            includes_verification_code,
            is_read
          )
          VALUES (
            v_decision_id,
            NEW.id,
            v_recipient_id,
            CASE 
              WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%assistant%' THEN 'assistant'
              WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%directeur%' OR (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%dircab%' THEN 'parsec'
              WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%parsec%' THEN 'parsec'
              ELSE 'protocol'
            END,
            'message_ready',
            format('Nouveau visiteur créé - Message WhatsApp en attente: %s', v_full_name),
            format('Un visiteur a été créé depuis une audience validée mais le message WhatsApp n''a pas encore été envoyé. Visiteur: %s, Date: %s à %s, Service: %s', 
              v_full_name,
              NEW.scheduled_date,
              COALESCE(NEW.scheduled_time::text, 'Non définie'),
              NEW.service_name
            ),
            NEW.verification_code IS NOT NULL,
            false
          )
          ON CONFLICT DO NOTHING; -- Éviter les doublons
        END LOOP;
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- ============================================
-- 3. CRÉER DES POLITIQUES RLS POUR L'ÉQUIPE VPM ET PROTOCOLE
-- ============================================

-- Politique pour l'équipe VPM (Assistant, DirCab, ParSec) et Protocole
-- Ils peuvent voir TOUS les visiteurs, y compris ceux créés depuis les audiences
-- même si le message WhatsApp n'a pas encore été envoyé
DROP POLICY IF EXISTS "VPM team and protocol can view all visitors" ON visitors;
CREATE POLICY "VPM team and protocol can view all visitors" ON visitors
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    AND is_vpm_team_member_for_visitors(auth.uid())
  );

-- Politique pour l'équipe VPM et Protocole : peuvent modifier les visiteurs
DROP POLICY IF EXISTS "VPM team and protocol can update all visitors" ON visitors;
CREATE POLICY "VPM team and protocol can update all visitors" ON visitors
  FOR UPDATE
  USING (
    auth.role() = 'authenticated'
    AND is_vpm_team_member_for_visitors(auth.uid())
  )
  WITH CHECK (
    auth.role() = 'authenticated'
    AND is_vpm_team_member_for_visitors(auth.uid())
  );

-- S'assurer que la politique générale existe aussi (pour les autres rôles)
DO $$
BEGIN
  -- Vérifier si la politique existe déjà
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'visitors' 
    AND policyname = 'Authenticated users can view visitors'
  ) THEN
    CREATE POLICY "Authenticated users can view visitors" ON visitors
      FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- ============================================
-- 4. CRÉER UNE FONCTION POUR NOTIFIER LES VISITEURS SANS MESSAGE WHATSAPP
-- ============================================

CREATE OR REPLACE FUNCTION notify_visitors_without_whatsapp()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count integer := 0;
  v_audience audience_requests%ROWTYPE;
  v_visitor_id uuid;
  v_decision_id uuid;
  v_recipient_id uuid;
BEGIN
  -- Parcourir toutes les audiences confirmées avec visiteur créé mais sans message WhatsApp
  FOR v_audience IN
    SELECT ar.*
    FROM audience_requests ar
    INNER JOIN visitors v ON v.audience_request_id = ar.id
    WHERE ar.status = 'confirmed'
      AND ar.scheduled_date IS NOT NULL
      AND (ar.whatsapp_message_sent = false OR ar.whatsapp_message_sent IS NULL)
      AND (ar.whatsapp_sent_at IS NULL)
      AND NOT EXISTS (
        -- Vérifier qu'il n'y a pas déjà une notification non lue pour cette audience
        SELECT 1 FROM audience_notifications an
        WHERE an.audience_request_id = ar.id
          AND an.notification_type = 'message_ready'
          AND an.is_read = false
      )
  LOOP
    -- Récupérer ou créer la décision
    SELECT id INTO v_decision_id
    FROM audience_decisions
    WHERE audience_request_id = v_audience.id
    ORDER BY created_at DESC
    LIMIT 1;
    
    IF v_decision_id IS NULL THEN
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
        now()
      )
      RETURNING id INTO v_decision_id;
    END IF;
    
    -- Notifier l'assistant VPM, DirCab, ParSec et protocole
    FOR v_recipient_id IN
      SELECT p.id
      FROM profiles p
      WHERE is_vpm_team_member_for_visitors(p.id)
        AND p.id != COALESCE(v_audience.host_id, '00000000-0000-0000-0000-000000000000'::uuid)
    LOOP
      INSERT INTO audience_notifications (
        decision_id,
        audience_request_id,
        recipient_id,
        recipient_role,
        notification_type,
        title,
        message,
        includes_verification_code,
        is_read
      )
      VALUES (
        v_decision_id,
        v_audience.id,
        v_recipient_id,
        CASE 
          WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%assistant%' THEN 'assistant'
          WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%directeur%' OR (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%dircab%' THEN 'parsec'
          WHEN (SELECT role FROM profiles WHERE id = v_recipient_id) LIKE '%parsec%' THEN 'parsec'
          ELSE 'protocol'
        END,
        'message_ready',
        format('Message WhatsApp en attente: %s', COALESCE(v_audience.requester_title || ' ', '') || v_audience.requester_name),
        format('Un visiteur a été créé depuis une audience validée mais le message WhatsApp n''a pas encore été envoyé. Visiteur: %s, Date: %s à %s, Service: %s', 
          COALESCE(v_audience.requester_title || ' ', '') || v_audience.requester_name,
          v_audience.scheduled_date,
          COALESCE(v_audience.scheduled_time::text, 'Non définie'),
          v_audience.service_name
        ),
        v_audience.verification_code IS NOT NULL,
        false
      )
      ON CONFLICT DO NOTHING;
      
      v_count := v_count + 1;
    END LOOP;
  END LOOP;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', format('%s notification(s) créée(s)', v_count),
    'count', v_count
  );
END;
$$;

-- ============================================
-- 5. CRÉER UN TRIGGER POUR NOTIFIER QUAND LE MESSAGE WHATSAPP EST ENVOYÉ
-- ============================================

-- Fonction pour marquer les notifications comme résolues quand le message est envoyé
CREATE OR REPLACE FUNCTION mark_whatsapp_notifications_as_sent()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Si le message WhatsApp vient d'être envoyé, marquer les notifications correspondantes comme lues
  IF (NEW.whatsapp_message_sent = true OR NEW.whatsapp_sent_at IS NOT NULL)
     AND (OLD.whatsapp_message_sent = false OR OLD.whatsapp_message_sent IS NULL)
     AND (OLD.whatsapp_sent_at IS NULL) THEN
    
    -- Marquer toutes les notifications "message_ready" pour cette audience comme lues
    UPDATE audience_notifications
    SET
      is_read = true,
      read_at = now()
    WHERE audience_request_id = NEW.id
      AND notification_type = 'message_ready'
      AND is_read = false;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_mark_whatsapp_notifications_sent ON audience_requests;
CREATE TRIGGER trigger_mark_whatsapp_notifications_sent
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (
    (NEW.whatsapp_message_sent = true OR NEW.whatsapp_sent_at IS NOT NULL)
    AND (OLD.whatsapp_message_sent = false OR OLD.whatsapp_message_sent IS NULL)
    AND (OLD.whatsapp_sent_at IS NULL)
  )
  EXECUTE FUNCTION mark_whatsapp_notifications_as_sent();

-- ============================================
-- 6. SYNCHRONISER LES VISITEURS EXISTANTS ET CRÉER LES NOTIFICATIONS
-- ============================================

-- D'abord, synchroniser les audiences vers les visiteurs
SELECT sync_audiences_to_visitors_daily();

-- Ensuite, créer les notifications pour les visiteurs sans message WhatsApp
SELECT notify_visitors_without_whatsapp();

-- ============================================
-- 7. COMMENTAIRES
-- ============================================

COMMENT ON FUNCTION is_vpm_team_member_for_visitors IS 'Vérifie si un utilisateur fait partie de l''équipe VPM (Assistant, DirCab, ParSec) ou du protocole';
COMMENT ON FUNCTION create_or_update_visitor_from_audience IS 'Crée ou met à jour automatiquement un visiteur quand une audience est validée ou reprogrammée, et crée des notifications si le message WhatsApp n''a pas encore été envoyé';
COMMENT ON FUNCTION notify_visitors_without_whatsapp IS 'Crée des notifications pour les visiteurs créés depuis des audiences mais qui n''ont pas encore reçu de message WhatsApp';
COMMENT ON FUNCTION mark_whatsapp_notifications_as_sent IS 'Marque les notifications comme résolues quand le message WhatsApp est envoyé';

-- ============================================
-- 8. MESSAGE DE CONFIRMATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Notifications pour visiteurs sans message WhatsApp';
  RAISE NOTICE 'L''assistant VPM, DirCab, ParSec et tous les services protocole sont notifiés';
  RAISE NOTICE 'Ils peuvent voir tous les visiteurs créés depuis les audiences, même sans message WhatsApp envoyé';
END $$;

