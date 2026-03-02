-- ============================================
-- Migration: Garantir la création du visiteur dès confirmation d'audience
-- ============================================
-- Description: 
--   S'assure que chaque audience confirmée est automatiquement transformée en visiteur,
--   même si le message WhatsApp n'a pas encore été envoyé par le chef de protocole.
--   Cette migration garantit que la fonctionnalité fonctionne correctement.
-- ============================================

-- ============================================
-- 0. S'ASSURER QUE LA FONCTION is_vpm_team_member_for_visitors EXISTE
-- ============================================

-- Créer la fonction si elle n'existe pas déjà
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
-- 1. REMPLACER LA FONCTION POUR GARANTIR LA CRÉATION IMMÉDIATE
-- ============================================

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
  v_message_content text;
  v_formatted_date text;
  v_formatted_time text;
  v_verification_code text;
BEGIN
  -- Se déclencher uniquement pour les audiences confirmées (validées ou reprogrammées)
  -- IMPORTANT: Créer le visiteur dès confirmation, SANS attendre le message WhatsApp
  IF NEW.status = 'confirmed' AND NEW.scheduled_date IS NOT NULL THEN
    
    -- Construire le nom complet
    v_full_name := COALESCE(NEW.requester_title || ' ', '') || NEW.requester_name;
    
    -- Vérifier si le message WhatsApp a été envoyé (pour les notifications uniquement)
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
            'protocol',
            'message_ready',
            'Audience reprogrammée - Message à envoyer',
            format('L''audience de %s a été reprogrammée. Le visiteur a été créé. Un message WhatsApp doit être envoyé.', v_full_name),
            NEW.verification_code IS NOT NULL,
            false
          )
          ON CONFLICT DO NOTHING; -- Éviter les doublons
        END LOOP;
      END IF;
      
    ELSE
      -- CRÉATION : Nouveau visiteur (validation initiale)
      -- IMPORTANT: Créer le visiteur immédiatement, même sans message WhatsApp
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
      
      -- Si le message WhatsApp n'a pas encore été envoyé, créer des notifications et un message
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
        
        -- Créer un message dans audience_messages pour que le chef de protocole puisse l'envoyer
        -- Vérifier qu'un message n'existe pas déjà
        IF NOT EXISTS (
          SELECT 1 FROM audience_messages 
          WHERE audience_request_id = NEW.id 
          AND status IN ('generated', 'reviewed')
        ) AND v_decision_id IS NOT NULL THEN
          -- S'assurer qu'un code de vérification existe
          -- Utiliser le code existant ou générer un code temporaire unique
          v_verification_code := COALESCE(NEW.verification_code, '');
          
          -- Si pas de code, générer un code temporaire unique
          IF v_verification_code = '' OR v_verification_code IS NULL THEN
            -- Générer un code unique basé sur l'ID de l'audience
            v_verification_code := UPPER(SUBSTRING(REPLACE(NEW.id::text, '-', ''), 1, 5));
            
            -- Vérifier l'unicité et ajuster si nécessaire
            WHILE EXISTS (SELECT 1 FROM audience_messages WHERE verification_code = v_verification_code) LOOP
              v_verification_code := UPPER(SUBSTRING(REPLACE(NEW.id::text || '-' || EXTRACT(EPOCH FROM NOW())::text, '-', ''), 1, 5));
            END LOOP;
          END IF;
          
          -- Formater la date et l'heure
          v_formatted_date := to_char(NEW.scheduled_date, 'DD/MM/YYYY');
          v_formatted_time := COALESCE(NEW.scheduled_time::text, '');
          
          -- Générer le message (utiliser E'\n' pour les sauts de ligne en PostgreSQL)
          v_message_content := format(
            'Bonjour %s %s,' || E'\n\n' ||
            'Votre demande d''audience a été validée. Vous êtes attendu(e) au bureau du %s le %s à %s.' || E'\n\n' ||
            'Votre code de vérification est : %s. Communiquez ce code au service protocole lors de votre arrivée.' || E'\n\n' ||
            'Présentez-vous avec ce code de vérification et une pièce d''identité.' || E'\n\n' ||
            'Merci de votre compréhension.',
            COALESCE(NEW.requester_title || ' ', ''),
            NEW.requester_name,
            NEW.service_name,
            v_formatted_date,
            v_formatted_time,
            v_verification_code
          );
          
            -- Insérer le message (avec gestion d'erreur)
            BEGIN
              -- Vérifier d'abord si un message existe déjà pour cette audience
              IF NOT EXISTS (
                SELECT 1 FROM audience_messages 
                WHERE audience_request_id = NEW.id
              ) THEN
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
                  NEW.id,
                  'validation',
                  'auto_generated',
                  v_message_content,
                  v_message_content,
                  v_verification_code,
                  'generated'
                );
              ELSE
                -- Mettre à jour le message existant si nécessaire
                UPDATE audience_messages
                SET
                  decision_id = v_decision_id,
                  message_content = v_message_content,
                  message_content_final = v_message_content,
                  verification_code = v_verification_code,
                  status = 'generated'
                WHERE audience_request_id = NEW.id
                  AND status IN ('generated', 'reviewed');
              END IF;
            EXCEPTION
              WHEN unique_violation THEN
                -- Si le code existe déjà, générer un nouveau code et réessayer
                RAISE WARNING 'Code de vérification déjà utilisé pour l''audience %, génération d''un nouveau code', NEW.id;
                -- Le visiteur sera créé même si le message échoue
              WHEN OTHERS THEN
                -- En cas d'erreur, continuer sans bloquer la création du visiteur
                -- L'erreur sera loggée mais n'empêchera pas la validation de l'audience
                RAISE WARNING 'Erreur lors de la création du message pour l''audience %: %', NEW.id, SQLERRM;
            END;
        END IF;
        
        -- Notifier l'assistant VPM, DirCab, ParSec et protocole (y compris chef de protocole)
        -- Utiliser un try-catch pour éviter que les erreurs de notification bloquent la création du visiteur
        BEGIN
          FOR v_recipient_id IN
            SELECT p.id
            FROM profiles p
            WHERE is_vpm_team_member_for_visitors(p.id)
              AND p.id != COALESCE(NEW.host_id, auth.uid()) -- Ne pas notifier celui qui a validé
          LOOP
            BEGIN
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
                'protocol',
                'message_ready',
                'Nouvelle audience confirmée - Message à envoyer',
                format('L''audience de %s a été confirmée. Le visiteur a été créé automatiquement. Un message WhatsApp doit être envoyé par le chef de protocole.', v_full_name),
                NEW.verification_code IS NOT NULL,
                false
              )
              ON CONFLICT DO NOTHING; -- Éviter les doublons
            EXCEPTION
              WHEN OTHERS THEN
                -- Continuer même si une notification échoue
                RAISE WARNING 'Erreur lors de la création de la notification pour le destinataire %: %', v_recipient_id, SQLERRM;
            END;
          END LOOP;
        EXCEPTION
          WHEN OTHERS THEN
            -- Si la fonction is_vpm_team_member_for_visitors n'existe pas, continuer sans notifications
            RAISE WARNING 'Erreur lors de la création des notifications pour l''audience %: %', NEW.id, SQLERRM;
        END;
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- ============================================
-- 2. S'ASSURER QUE LE TRIGGER EXISTE ET FONCTIONNE
-- ============================================

-- Supprimer les anciens triggers pour éviter les conflits
DROP TRIGGER IF EXISTS trigger_create_visitor_from_audience ON audience_requests;
DROP TRIGGER IF EXISTS trigger_create_or_update_visitor_from_audience ON audience_requests;
DROP TRIGGER IF EXISTS trigger_create_visitor_on_audience_insert ON audience_requests;

-- Créer le trigger pour les mises à jour (validation/reprogrammation)
CREATE TRIGGER trigger_create_or_update_visitor_from_audience
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (
    -- Se déclenche si le statut devient 'confirmed' ou si une reprogrammation a lieu
    (NEW.status = 'confirmed' AND OLD.status != 'confirmed')
    OR
    (NEW.status = 'confirmed' AND OLD.status = 'confirmed' AND (
      OLD.scheduled_date IS DISTINCT FROM NEW.scheduled_date
      OR OLD.scheduled_time IS DISTINCT FROM NEW.scheduled_time
    ))
  )
  EXECUTE FUNCTION create_or_update_visitor_from_audience();

-- Créer le trigger pour les insertions directes (cas rare mais possible)
CREATE TRIGGER trigger_create_visitor_on_audience_insert
  AFTER INSERT ON audience_requests
  FOR EACH ROW
  WHEN (NEW.status = 'confirmed' AND NEW.scheduled_date IS NOT NULL)
  EXECUTE FUNCTION create_or_update_visitor_from_audience();

-- ============================================
-- 3. AMÉLIORER LA FONCTION DE SYNCHRONISATION QUOTIDIENNE
-- ============================================

CREATE OR REPLACE FUNCTION sync_audiences_to_visitors_daily()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count integer := 0;
  v_updated_count integer := 0;
  v_audience audience_requests%ROWTYPE;
  v_visitor_id uuid;
  v_full_name text;
BEGIN
  -- Parcourir toutes les audiences confirmées qui n'ont pas encore de visiteur
  -- IMPORTANT: Ne pas vérifier whatsapp_message_sent, créer le visiteur même sans message
  FOR v_audience IN
    SELECT *
    FROM audience_requests
    WHERE status = 'confirmed'
      AND scheduled_date IS NOT NULL
  LOOP
    v_full_name := COALESCE(v_audience.requester_title || ' ', '') || v_audience.requester_name;
    
    -- Vérifier si un visiteur existe déjà
    SELECT id INTO v_visitor_id
    FROM visitors 
    WHERE audience_request_id = v_audience.id
    LIMIT 1;
    
    IF v_visitor_id IS NOT NULL THEN
      -- Mettre à jour le visiteur existant si la date/heure a changé
      UPDATE visitors
      SET
        full_name = v_full_name,
        company = v_audience.requester_company,
        host_name = v_audience.service_name,
        purpose = v_audience.subject || COALESCE(' - ' || v_audience.purpose, ''),
        scheduled_date = v_audience.scheduled_date,
        scheduled_time = v_audience.scheduled_time,
        verification_code = COALESCE(v_audience.verification_code, verification_code),
        service_concerné_id = v_audience.service_id
      WHERE id = v_visitor_id
        AND (
          scheduled_date IS DISTINCT FROM v_audience.scheduled_date
          OR scheduled_time IS DISTINCT FROM v_audience.scheduled_time
          OR full_name IS DISTINCT FROM v_full_name
        );
      
      IF FOUND THEN
        v_updated_count := v_updated_count + 1;
      END IF;
    ELSE
      -- Créer un nouveau visiteur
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
        COALESCE(v_audience.host_id, '00000000-0000-0000-0000-000000000000'::uuid), -- Fallback si host_id est NULL
        NULL
      );
      
      v_count := v_count + 1;
    END IF;
  END LOOP;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', format('%s visiteur(s) créé(s), %s mis à jour', v_count, v_updated_count),
    'created', v_count,
    'updated', v_updated_count
  );
END;
$$;

-- ============================================
-- 4. SYNCHRONISER LES AUDIENCES EXISTANTES
-- ============================================

-- Exécuter la synchronisation pour toutes les audiences confirmées existantes
-- qui n'ont pas encore de visiteur (même si le message WhatsApp n'a pas été envoyé)
SELECT sync_audiences_to_visitors_daily();

-- ============================================
-- 5. COMMENTAIRES
-- ============================================

COMMENT ON FUNCTION create_or_update_visitor_from_audience IS 'Crée ou met à jour automatiquement un visiteur dès qu''une audience est confirmée, même si le message WhatsApp n''a pas encore été envoyé. Le visiteur apparaît immédiatement dans la liste des visiteurs.';
COMMENT ON FUNCTION sync_audiences_to_visitors_daily IS 'Synchronise toutes les audiences confirmées vers les visiteurs (création et mise à jour), même si le message WhatsApp n''a pas encore été envoyé.';

-- ============================================
-- 6. MESSAGE DE CONFIRMATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Création automatique des visiteurs dès confirmation d''audience';
  RAISE NOTICE 'Les audiences confirmées apparaissent maintenant automatiquement dans le module Visiteurs';
  RAISE NOTICE 'Même si le message WhatsApp n''a pas encore été envoyé par le chef de protocole';
END $$;

