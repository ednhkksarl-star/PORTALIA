-- ============================================
-- Migration: Workflow Protocole Double
-- ============================================
-- Description: Configure le système pour gérer deux protocoles :
--              1. Réception Centrale (vérification des codes)
--              2. Protocole Orientation (orientation vers les services)
-- ============================================

-- ============================================
-- 1. CRÉER LES ENTITÉS
-- ============================================

-- Créer l'entité parent "Protocole"
INSERT INTO entities (name, type, parent_id)
SELECT 'Protocole', 'service', NULL
WHERE NOT EXISTS (
  SELECT 1 FROM entities WHERE name = 'Protocole' AND type = 'service'
);

-- Créer "Réception Centrale" (Protocole 1)
INSERT INTO entities (name, type, parent_id)
SELECT 
  'Réception Centrale',
  'service',
  (SELECT id FROM entities WHERE name = 'Protocole' AND type = 'service' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM entities WHERE name = 'Réception Centrale' AND type = 'service'
);

-- Créer "Protocole Orientation" (Protocole 2)
INSERT INTO entities (name, type, parent_id)
SELECT 
  'Protocole Orientation',
  'service',
  (SELECT id FROM entities WHERE name = 'Protocole' AND type = 'service' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM entities WHERE name = 'Protocole Orientation' AND type = 'service'
);

-- ============================================
-- 2. AJOUTER LES COLONNES DE TRANSFERT
-- ============================================

-- Colonnes pour suivre le workflow entre protocoles
ALTER TABLE audience_requests
ADD COLUMN IF NOT EXISTS reception_checked_in_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS reception_checked_in_by uuid REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS orientation_checked_in_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS orientation_checked_in_by uuid REFERENCES profiles(id);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_audience_reception_checked 
ON audience_requests(reception_checked_in_at)
WHERE reception_checked_in_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_audience_orientation_checked 
ON audience_requests(orientation_checked_in_at)
WHERE orientation_checked_in_at IS NOT NULL;

-- ============================================
-- 3. CRÉER LA FONCTION DE TRANSFERT
-- ============================================

CREATE OR REPLACE FUNCTION transfer_to_orientation(
  p_audience_id uuid,
  p_agent_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result jsonb;
  v_audience_status text;
BEGIN
  -- Vérifier que l'audience existe
  SELECT status INTO v_audience_status
  FROM audience_requests
  WHERE id = p_audience_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Audience non trouvée'
    );
  END IF;

  -- Vérifier que la réception a validé
  IF NOT EXISTS (
    SELECT 1 FROM audience_requests
    WHERE id = p_audience_id
    AND reception_checked_in_at IS NOT NULL
    AND status IN ('confirmed', 'checked_in')
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Le visiteur doit d''abord être validé à la réception centrale'
    );
  END IF;

  -- Vérifier que l'orientation n'a pas déjà été faite
  IF EXISTS (
    SELECT 1 FROM audience_requests
    WHERE id = p_audience_id
    AND orientation_checked_in_at IS NOT NULL
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Ce visiteur a déjà été orienté'
    );
  END IF;

  -- Marquer l'arrivée au protocole orientation
  UPDATE audience_requests
  SET 
    orientation_checked_in_at = now(),
    orientation_checked_in_by = p_agent_id,
    status = 'checked_in',
    check_in_time = COALESCE(check_in_time, now()),
    check_in_method = COALESCE(check_in_method, 'protocol_transfer'),
    updated_at = now()
  WHERE id = p_audience_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Visiteur transféré avec succès au protocole orientation'
  );
END;
$$;

-- ============================================
-- 4. CRÉER LA FONCTION DE CHECK-IN RÉCEPTION
-- ============================================

CREATE OR REPLACE FUNCTION checkin_reception(
  p_audience_id uuid,
  p_agent_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_audience_status text;
BEGIN
  -- Vérifier que l'audience existe
  SELECT status INTO v_audience_status
  FROM audience_requests
  WHERE id = p_audience_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Audience non trouvée'
    );
  END IF;

  -- Vérifier que l'audience est confirmée
  IF v_audience_status NOT IN ('confirmed', 'checked_in') THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Cette audience n''est pas confirmée'
    );
  END IF;

  -- Vérifier qu'elle n'a pas déjà été validée à la réception
  IF EXISTS (
    SELECT 1 FROM audience_requests
    WHERE id = p_audience_id
    AND reception_checked_in_at IS NOT NULL
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Ce visiteur a déjà été validé à la réception'
    );
  END IF;

  -- Marquer la validation à la réception
  UPDATE audience_requests
  SET 
    reception_checked_in_at = now(),
    reception_checked_in_by = p_agent_id,
    updated_at = now()
  WHERE id = p_audience_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Visiteur validé à la réception centrale'
  );
END;
$$;

-- ============================================
-- 5. MODIFIER LES POLITIQUES RLS
-- ============================================

-- Supprimer l'ancienne politique pour les agents protocole
DROP POLICY IF EXISTS "Protocol agents can check-in" ON audience_requests;

-- Les agents de la réception peuvent voir toutes les audiences confirmées
CREATE POLICY "Reception agents can view confirmed audiences" ON audience_requests
  FOR SELECT
  USING (
    status IN ('confirmed', 'checked_in', 'completed')
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Réception Centrale'
    )
  );

-- Les agents de l'orientation peuvent voir les audiences validées à la réception
CREATE POLICY "Orientation agents can view reception-validated audiences" ON audience_requests
  FOR SELECT
  USING (
    reception_checked_in_at IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Protocole Orientation'
    )
  );

-- Les agents de la réception peuvent mettre à jour pour le check-in
CREATE POLICY "Reception agents can check-in" ON audience_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Réception Centrale'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Réception Centrale'
    )
  );

-- Les agents de l'orientation peuvent transférer
CREATE POLICY "Orientation agents can transfer" ON audience_requests
  FOR UPDATE
  USING (
    reception_checked_in_at IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Protocole Orientation'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Protocole Orientation'
    )
  );

-- ============================================
-- 6. COMMENTAIRES
-- ============================================

COMMENT ON COLUMN audience_requests.reception_checked_in_at IS 'Date et heure de validation à la réception centrale';
COMMENT ON COLUMN audience_requests.reception_checked_in_by IS 'Agent de la réception centrale qui a validé';
COMMENT ON COLUMN audience_requests.orientation_checked_in_at IS 'Date et heure de transfert au protocole orientation';
COMMENT ON COLUMN audience_requests.orientation_checked_in_by IS 'Agent du protocole orientation qui a orienté';

COMMENT ON FUNCTION transfer_to_orientation IS 'Transfère un visiteur validé à la réception vers le protocole orientation';
COMMENT ON FUNCTION checkin_reception IS 'Marque la validation d''un visiteur à la réception centrale';

