-- ============================================
-- Migration: Synchronisation Automatique Audiences → Visiteurs
-- ============================================
-- Description: Crée automatiquement un visiteur quand une audience est validée
--              et que le message WhatsApp est envoyé
-- ============================================

-- ============================================
-- 1. AJOUTER LA COLONNE DE LIAISON
-- ============================================

-- Ajouter une colonne pour lier le visiteur à l'audience
ALTER TABLE visitors
ADD COLUMN IF NOT EXISTS audience_request_id uuid REFERENCES audience_requests(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS verification_code text, -- Code de vérification de l'audience
ADD COLUMN IF NOT EXISTS scheduled_date date, -- Date programmée de l'audience
ADD COLUMN IF NOT EXISTS scheduled_time time, -- Heure programmée de l'audience
ADD COLUMN IF NOT EXISTS protocol_notes text; -- Notes du protocole (heure arrivée, départ, etc.)

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_visitors_audience_request ON visitors(audience_request_id)
WHERE audience_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_visitors_scheduled_date ON visitors(scheduled_date)
WHERE scheduled_date IS NOT NULL;

-- ============================================
-- 2. CRÉER LA FONCTION DE CRÉATION AUTOMATIQUE
-- ============================================

CREATE OR REPLACE FUNCTION create_visitor_from_audience()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_visitor_id uuid;
  v_audience audience_requests%ROWTYPE;
BEGIN
  -- Vérifier que l'audience est confirmée et que le message est envoyé
  IF NEW.status = 'confirmed' 
     AND (NEW.whatsapp_message_sent = true OR NEW.whatsapp_sent_at IS NOT NULL) THEN
    
    -- Vérifier qu'un visiteur n'existe pas déjà pour cette audience
    IF NOT EXISTS (
      SELECT 1 FROM visitors 
      WHERE audience_request_id = NEW.id
    ) THEN
      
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
      SELECT
        COALESCE(NEW.requester_title || ' ', '') || NEW.requester_name,
        NEW.requester_company,
        NEW.service_name, -- Le service visité devient le "host_name"
        NEW.subject || COALESCE(' - ' || NEW.purpose, ''),
        'expected', -- Statut initial : attendu
        NEW.scheduled_date,
        NEW.scheduled_time,
        NEW.verification_code,
        NEW.id,
        NEW.service_id,
        NEW.host_id, -- Créé par l'hôte qui a validé
        NULL -- Pas encore arrivé
      WHERE NEW.scheduled_date IS NOT NULL;
      
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- ============================================
-- 3. CRÉER LE TRIGGER
-- ============================================

-- Trigger qui se déclenche après mise à jour d'une audience
DROP TRIGGER IF EXISTS trigger_create_visitor_from_audience ON audience_requests;

CREATE TRIGGER trigger_create_visitor_from_audience
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (
    -- Se déclenche si le statut devient 'confirmed' ou si whatsapp_sent change
    (NEW.status = 'confirmed' AND (OLD.status != 'confirmed' OR OLD.whatsapp_message_sent != NEW.whatsapp_message_sent))
    OR
    (NEW.status = 'confirmed' AND NEW.whatsapp_message_sent = true AND OLD.whatsapp_message_sent = false)
  )
  EXECUTE FUNCTION create_visitor_from_audience();

-- ============================================
-- 4. CRÉER LA FONCTION DE SYNCHRONISATION QUOTIDIENNE
-- ============================================

CREATE OR REPLACE FUNCTION sync_audiences_to_visitors_daily()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count integer := 0;
  v_audience audience_requests%ROWTYPE;
BEGIN
  -- Parcourir toutes les audiences confirmées avec message envoyé
  -- qui n'ont pas encore de visiteur créé
  FOR v_audience IN
    SELECT *
    FROM audience_requests
    WHERE status = 'confirmed'
      AND (whatsapp_message_sent = true OR whatsapp_sent_at IS NOT NULL)
      AND scheduled_date IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM visitors 
        WHERE audience_request_id = audience_requests.id
      )
  LOOP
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
      COALESCE(v_audience.requester_title || ' ', '') || v_audience.requester_name,
      v_audience.requester_company,
      v_audience.service_name,
      v_audience.subject || COALESCE(' - ' || v_audience.purpose, ''),
      'expected',
      v_audience.scheduled_date,
      v_audience.scheduled_time,
      v_audience.verification_code,
      v_audience.id,
      v_audience.service_id,
      v_audience.host_id,
      NULL
    );
    
    v_count := v_count + 1;
  END LOOP;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', format('%s visiteur(s) créé(s)', v_count),
    'count', v_count
  );
END;
$$;

-- ============================================
-- 5. CRÉER LA FONCTION POUR METTRE À JOUR LE VISITEUR
-- ============================================

CREATE OR REPLACE FUNCTION update_visitor_from_audience_checkin(
  p_audience_id uuid,
  p_check_in_time timestamp with time zone,
  p_check_out_time timestamp with time zone DEFAULT NULL,
  p_protocol_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_visitor_id uuid;
BEGIN
  -- Trouver le visiteur lié à cette audience
  SELECT id INTO v_visitor_id
  FROM visitors
  WHERE audience_request_id = p_audience_id
  LIMIT 1;
  
  IF v_visitor_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Aucun visiteur trouvé pour cette audience'
    );
  END IF;
  
  -- Mettre à jour le visiteur
  UPDATE visitors
  SET
    check_in_time = COALESCE(p_check_in_time, check_in_time),
    check_out_time = COALESCE(p_check_out_time, check_out_time),
    protocol_notes = COALESCE(p_protocol_notes, protocol_notes),
    status = CASE
      WHEN p_check_in_time IS NOT NULL AND p_check_out_time IS NULL THEN 'present'
      WHEN p_check_in_time IS NOT NULL AND p_check_out_time IS NOT NULL THEN 'departed'
      ELSE status
    END,
    updated_at = now()
  WHERE id = v_visitor_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Visiteur mis à jour avec succès',
    'visitor_id', v_visitor_id
  );
END;
$$;

-- ============================================
-- 6. CRÉER UN TRIGGER POUR SYNCHRONISER LE CHECK-IN
-- ============================================

CREATE OR REPLACE FUNCTION sync_visitor_checkin_from_audience()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Si l'audience est checkée, mettre à jour le visiteur
  IF NEW.checked_in_at IS NOT NULL AND (OLD.checked_in_at IS NULL OR OLD.checked_in_at != NEW.checked_in_at) THEN
    UPDATE visitors
    SET
      check_in_time = NEW.checked_in_at,
      status = 'present',
      updated_at = now()
    WHERE audience_request_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_visitor_checkin ON audience_requests;

CREATE TRIGGER trigger_sync_visitor_checkin
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (NEW.checked_in_at IS NOT NULL AND (OLD.checked_in_at IS NULL OR OLD.checked_in_at != NEW.checked_in_at))
  EXECUTE FUNCTION sync_visitor_checkin_from_audience();

-- ============================================
-- 7. CRÉER UNE VUE POUR LES VISITEURS DU JOUR
-- ============================================

CREATE OR REPLACE VIEW visitors_today AS
SELECT
  v.*,
  ar.requester_email,
  ar.requester_phone,
  ar.requester_whatsapp,
  ar.verification_code as audience_verification_code,
  ar.status as audience_status,
  e.name as service_name
FROM visitors v
LEFT JOIN audience_requests ar ON v.audience_request_id = ar.id
LEFT JOIN entities e ON v.service_concerné_id = e.id
WHERE v.scheduled_date = CURRENT_DATE
  OR (v.scheduled_date IS NULL AND v.created_at::date = CURRENT_DATE)
ORDER BY 
  v.scheduled_time NULLS LAST,
  v.check_in_time NULLS LAST;

-- ============================================
-- 8. COMMENTAIRES
-- ============================================

COMMENT ON COLUMN visitors.audience_request_id IS 'Lien avec la demande d''audience source';
COMMENT ON COLUMN visitors.verification_code IS 'Code de vérification de l''audience';
COMMENT ON COLUMN visitors.scheduled_date IS 'Date programmée de l''audience';
COMMENT ON COLUMN visitors.scheduled_time IS 'Heure programmée de l''audience';
COMMENT ON COLUMN visitors.protocol_notes IS 'Notes du protocole (heure arrivée, départ, observations)';

COMMENT ON FUNCTION create_visitor_from_audience IS 'Crée automatiquement un visiteur quand une audience est confirmée et le message envoyé';
COMMENT ON FUNCTION sync_audiences_to_visitors_daily IS 'Synchronise toutes les audiences confirmées vers les visiteurs (à exécuter quotidiennement)';
COMMENT ON FUNCTION update_visitor_from_audience_checkin IS 'Met à jour un visiteur avec les informations de check-in du protocole';

-- ============================================
-- 9. SYNCHRONISER LES AUDIENCES EXISTANTES
-- ============================================

-- Exécuter la synchronisation pour les audiences déjà confirmées
SELECT sync_audiences_to_visitors_daily();

