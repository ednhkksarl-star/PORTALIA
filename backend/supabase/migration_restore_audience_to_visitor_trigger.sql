-- ============================================
-- Migration: Rétablir la création visiteur dès qu'une audience est validée/programmée/reprogrammée
-- ============================================
-- Contexte: migration_fix_trigger_conflicts a supprimé les triggers.
-- Une audience confirmée (validée, programmée ou reprogrammée) doit immédiatement
-- apparaître dans Gestion des Visiteurs. Les heures (arrivée/départ) restent à
-- remplir le jour même (jour-j) par le protocole.
-- Exécuter dans Supabase SQL Editor (projet Portalia).
-- ============================================

-- 1. Fonction simplifiée : uniquement créer/mettre à jour le visiteur (pas de notifications)
CREATE OR REPLACE FUNCTION create_or_update_visitor_from_audience()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_visitor_id uuid;
  v_full_name text;
BEGIN
  IF NEW.status <> 'confirmed' OR NEW.scheduled_date IS NULL THEN
    RETURN NEW;
  END IF;

  v_full_name := COALESCE(TRIM(COALESCE(NEW.requester_title, '') || ' ' || NEW.requester_name), NEW.requester_name);

  SELECT id INTO v_visitor_id
  FROM visitors
  WHERE audience_request_id = NEW.id
  LIMIT 1;

  IF v_visitor_id IS NOT NULL THEN
    -- Reprogrammation : mettre à jour le visiteur existant
    UPDATE visitors
    SET
      full_name = v_full_name,
      company = NEW.requester_company,
      host_name = NEW.service_name,
      purpose = TRIM(COALESCE(NEW.subject, '') || COALESCE(' - ' || NULLIF(TRIM(NEW.purpose), ''), '')),
      scheduled_date = NEW.scheduled_date,
      scheduled_time = NEW.scheduled_time,
      verification_code = COALESCE(NEW.verification_code, visitors.verification_code),
      service_concerné_id = NEW.service_id,
      status = CASE
        WHEN visitors.status IN ('present', 'departed') THEN visitors.status
        ELSE 'expected'
      END,
      updated_at = now()
    WHERE id = v_visitor_id;
  ELSE
    -- Nouvelle validation : créer le visiteur (heures arrivée/départ = NULL, à remplir jour-j)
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
      check_in_time,
      check_out_time
    )
    VALUES (
      v_full_name,
      NEW.requester_company,
      NEW.service_name,
      TRIM(COALESCE(NEW.subject, '') || COALESCE(' - ' || NULLIF(TRIM(NEW.purpose), ''), '')),
      'expected',
      NEW.scheduled_date,
      NEW.scheduled_time,
      NEW.verification_code,
      NEW.id,
      NEW.service_id,
      COALESCE(NEW.host_id, auth.uid()),
      NULL,  -- Heure arrivée : à remplir jour-j
      NULL   -- Heure départ : à remplir jour-j
    );
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Colonne updated_at si absente (pour le UPDATE ci-dessus)
ALTER TABLE visitors ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 3. Supprimer les anciens triggers pour éviter les doublons
DROP TRIGGER IF EXISTS trigger_create_visitor_from_audience ON audience_requests;
DROP TRIGGER IF EXISTS trigger_create_or_update_visitor_from_audience ON audience_requests;
DROP TRIGGER IF EXISTS trigger_create_visitor_on_audience_insert ON audience_requests;

-- 4. Trigger sur UPDATE : validation ou reprogrammation
CREATE TRIGGER trigger_create_or_update_visitor_from_audience
  AFTER UPDATE ON audience_requests
  FOR EACH ROW
  WHEN (
    (NEW.status = 'confirmed' AND OLD.status IS DISTINCT FROM 'confirmed')
    OR
    (NEW.status = 'confirmed' AND OLD.status = 'confirmed' AND (
      OLD.scheduled_date IS DISTINCT FROM NEW.scheduled_date
      OR OLD.scheduled_time IS DISTINCT FROM NEW.scheduled_time
    ))
  )
  EXECUTE FUNCTION create_or_update_visitor_from_audience();

-- 5. Trigger sur INSERT : audience créée directement en confirmed (cas rare)
CREATE TRIGGER trigger_create_visitor_on_audience_insert
  AFTER INSERT ON audience_requests
  FOR EACH ROW
  WHEN (NEW.status = 'confirmed' AND NEW.scheduled_date IS NOT NULL)
  EXECUTE FUNCTION create_or_update_visitor_from_audience();

-- 6. Synchroniser les audiences déjà confirmées qui n'ont pas encore de visiteur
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
  check_in_time,
  check_out_time
)
SELECT
  COALESCE(TRIM(COALESCE(ar.requester_title, '') || ' ' || ar.requester_name), ar.requester_name),
  ar.requester_company,
  ar.service_name,
  TRIM(COALESCE(ar.subject, '') || COALESCE(' - ' || NULLIF(TRIM(ar.purpose), ''), '')),
  'expected',
  ar.scheduled_date,
  ar.scheduled_time,
  ar.verification_code,
  ar.id,
  ar.service_id,
  ar.host_id,
  NULL,
  NULL
FROM audience_requests ar
WHERE ar.status = 'confirmed'
  AND ar.scheduled_date IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM visitors v WHERE v.audience_request_id = ar.id);
