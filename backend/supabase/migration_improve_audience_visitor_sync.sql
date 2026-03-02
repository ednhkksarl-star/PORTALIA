-- ============================================
-- Migration: Amélioration Synchronisation Audiences → Visiteurs
-- ============================================
-- Description: 
--   1. Crée automatiquement un visiteur dès qu'une audience est validée/reprogrammée (même sans message WhatsApp)
--   2. Met à jour le visiteur lors d'une reprogrammation
--   3. Synchronise les audiences déjà confirmées mais pas encore synchronisées
--   4. S'assure que tous les rôles peuvent voir ces visiteurs
-- ============================================

-- ============================================
-- 1. AMÉLIORER LA FONCTION DE CRÉATION/MISE À JOUR
-- ============================================

CREATE OR REPLACE FUNCTION create_or_update_visitor_from_audience()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_visitor_id uuid;
  v_full_name text;
BEGIN
  -- Se déclencher uniquement pour les audiences confirmées (validées ou reprogrammées)
  IF NEW.status = 'confirmed' AND NEW.scheduled_date IS NOT NULL THEN
    
    -- Construire le nom complet
    v_full_name := COALESCE(NEW.requester_title || ' ', '') || NEW.requester_name;
    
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
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- ============================================
-- 2. REMPLACER L'ANCIEN TRIGGER
-- ============================================

-- Supprimer les anciens triggers (noms actuels et anciens) pour réexécution idempotente
DROP TRIGGER IF EXISTS trigger_create_visitor_from_audience ON audience_requests;
DROP TRIGGER IF EXISTS trigger_create_or_update_visitor_from_audience ON audience_requests;

-- Créer le nouveau trigger qui se déclenche dès qu'une audience est confirmée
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

-- ============================================
-- 3. CRÉER UN TRIGGER POUR LES INSERTIONS DIRECTES
-- ============================================

-- Si une audience est créée directement avec status='confirmed' (cas rare mais possible)
DROP TRIGGER IF EXISTS trigger_create_visitor_on_audience_insert ON audience_requests;
CREATE TRIGGER trigger_create_visitor_on_audience_insert
  AFTER INSERT ON audience_requests
  FOR EACH ROW
  WHEN (NEW.status = 'confirmed' AND NEW.scheduled_date IS NOT NULL)
  EXECUTE FUNCTION create_or_update_visitor_from_audience();

-- ============================================
-- 4. AMÉLIORER LA FONCTION DE SYNCHRONISATION QUOTIDIENNE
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
  -- OU qui ont été reprogrammées (date/heure différentes)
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
-- 5. S'ASSURER QUE TOUS LES RÔLES PEUVENT VOIR LES VISITEURS
-- ============================================

-- Vérifier et créer une politique RLS large pour la lecture (si elle n'existe pas déjà)
-- Cette politique permet à tous les utilisateurs authentifiés de voir les visiteurs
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
-- 6. SYNCHRONISER LES AUDIENCES EXISTANTES
-- ============================================

-- Exécuter la synchronisation pour toutes les audiences confirmées existantes
SELECT sync_audiences_to_visitors_daily();

-- ============================================
-- 7. COMMENTAIRES
-- ============================================

COMMENT ON FUNCTION create_or_update_visitor_from_audience IS 'Crée ou met à jour automatiquement un visiteur quand une audience est validée ou reprogrammée';
COMMENT ON FUNCTION sync_audiences_to_visitors_daily IS 'Synchronise toutes les audiences confirmées vers les visiteurs (création et mise à jour)';

-- ============================================
-- 8. MESSAGE DE CONFIRMATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Synchronisation améliorée Audiences → Visiteurs';
  RAISE NOTICE 'Les audiences validées/reprogrammées apparaissent maintenant automatiquement dans le module Visiteurs';
  RAISE NOTICE 'Tous les utilisateurs authentifiés peuvent voir ces visiteurs';
END $$;

