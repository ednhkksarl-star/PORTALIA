-- Migration: Ajout du module "Audiences Officielles"
-- Description: 
--   1. Ajouter le type d'audience (normale vs officielle)
--   2. Ajouter les statuts pour les audiences officielles
--   3. Ajouter le statut de la lettre
--   4. Ajouter l'assignation à l'assistant VPM
--   5. Créer la table d'historique des actions

-- ============================================
-- 1. AJOUTER LE TYPE D'AUDIENCE
-- ============================================
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS audience_type TEXT CHECK (audience_type IN ('normale', 'officielle')) DEFAULT 'normale';

-- Index pour filtrer par type
CREATE INDEX IF NOT EXISTS idx_audience_requests_type ON audience_requests(audience_type);

-- ============================================
-- 2. ÉTENDRE LES STATUTS POUR INCLURE LES AUDIENCES OFFICIELLES
-- ============================================
-- Supprimer l'ancienne contrainte CHECK
ALTER TABLE audience_requests DROP CONSTRAINT IF EXISTS audience_requests_status_check;

-- Ajouter la nouvelle contrainte avec les statuts étendus
-- Note: Les statuts officiels peuvent être utilisés même pour les audiences normales si nécessaire
ALTER TABLE audience_requests 
ADD CONSTRAINT audience_requests_status_check 
CHECK (status IN (
  -- Statuts pour audiences normales
  'pending', 'declined', 'confirmed', 'checked_in', 'completed', 'cancelled',
  -- Statuts pour audiences officielles
  'enregistree', 'en_attente_programmation', 'programmee'
));

-- Mettre à jour le commentaire
COMMENT ON COLUMN audience_requests.status IS 'Statuts: pending (en attente), declined (refusée), confirmed (validée), checked_in (arrivée), completed (terminée), cancelled (annulée), enregistree (officielle enregistrée), en_attente_programmation (officielle assignée), programmee (officielle programmée)';

-- ============================================
-- 3. AJOUTER LE STATUT DE LA LETTRE
-- ============================================
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS letter_status TEXT CHECK (letter_status IN ('non_redigee', 'en_cours', 'redigee', 'envoyee')) DEFAULT NULL;

-- Index pour filtrer par statut de lettre
CREATE INDEX IF NOT EXISTS idx_audience_requests_letter_status ON audience_requests(letter_status);

-- ============================================
-- 4. AJOUTER L'ASSIGNATION À L'ASSISTANT VPM
-- ============================================
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES profiles(id);

-- Index pour filtrer par assignation
CREATE INDEX IF NOT EXISTS idx_audience_requests_assigned_to ON audience_requests(assigned_to);

-- Ajouter la date d'assignation
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP WITH TIME ZONE;

-- Ajouter qui a assigné
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS assigned_by UUID REFERENCES profiles(id);

-- ============================================
-- 5. CRÉER LA TABLE D'HISTORIQUE DES ACTIONS
-- ============================================
CREATE TABLE IF NOT EXISTS official_audience_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  audience_id UUID NOT NULL REFERENCES audience_requests(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- 'enregistree', 'assignee', 'programmee', 'lettre_en_cours', 'lettre_redigee', etc.
  performed_by UUID NOT NULL REFERENCES profiles(id),
  performed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT, -- Notes optionnelles sur l'action
  previous_status TEXT, -- Statut précédent (pour traçabilité)
  new_status TEXT, -- Nouveau statut
  metadata JSONB DEFAULT '{}'::jsonb -- Métadonnées supplémentaires (ex: date programmée, etc.)
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_official_audience_history_audience ON official_audience_history(audience_id);
CREATE INDEX IF NOT EXISTS idx_official_audience_history_performed_by ON official_audience_history(performed_by);
CREATE INDEX IF NOT EXISTS idx_official_audience_history_performed_at ON official_audience_history(performed_at);

-- Activer Row Level Security
ALTER TABLE official_audience_history ENABLE ROW LEVEL SECURITY;

-- Politique RLS: Secab et Dircab peuvent voir l'historique des audiences officielles
CREATE POLICY "Secab and Dircab can view official audience history" ON official_audience_history
  FOR SELECT
  USING (
    -- Admin national peut tout voir
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin_national'
    )
    OR
    -- Secab peut voir l'historique de toutes les audiences officielles
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%secretaire%' OR profiles.role LIKE '%secab%' OR profiles.role LIKE '%parsec%')
      )
      AND EXISTS (
        SELECT 1 FROM audience_requests 
        WHERE audience_requests.id = official_audience_history.audience_id 
        AND audience_requests.audience_type = 'officielle'
      )
    )
    OR
    -- Dircab peut voir l'historique de toutes les audiences officielles
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%directeur%' OR profiles.role LIKE '%dircab%')
      )
      AND EXISTS (
        SELECT 1 FROM audience_requests 
        WHERE audience_requests.id = official_audience_history.audience_id 
        AND audience_requests.audience_type = 'officielle'
      )
    )
    OR
    -- Assistant VPM peut voir l'historique des audiences qui lui sont assignées
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%assistant%' AND profiles.role LIKE '%vpm%')
      )
      AND EXISTS (
        SELECT 1 FROM audience_requests 
        WHERE audience_requests.id = official_audience_history.audience_id 
        AND audience_requests.assigned_to = auth.uid()
      )
    )
  );

-- Politique RLS: Seuls les utilisateurs autorisés peuvent insérer dans l'historique
-- (Cette insertion sera faite via des triggers ou des fonctions backend)
CREATE POLICY "Authorized users can insert official audience history" ON official_audience_history
  FOR INSERT
  WITH CHECK (
    -- Admin national
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin_national'
    )
    OR
    -- Secab
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role LIKE '%secretaire%' OR profiles.role LIKE '%secab%' OR profiles.role LIKE '%parsec%')
    )
    OR
    -- Dircab
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role LIKE '%directeur%' OR profiles.role LIKE '%dircab%')
    )
    OR
    -- Assistant VPM
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND (profiles.role LIKE '%assistant%' AND profiles.role LIKE '%vpm%')
    )
  );

-- ============================================
-- 6. FONCTION POUR ENREGISTRER L'HISTORIQUE
-- ============================================
CREATE OR REPLACE FUNCTION log_official_audience_action(
  p_audience_id UUID,
  p_action TEXT,
  p_performed_by UUID,
  p_notes TEXT DEFAULT NULL,
  p_previous_status TEXT DEFAULT NULL,
  p_new_status TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $$
DECLARE
  v_history_id UUID;
BEGIN
  INSERT INTO official_audience_history (
    audience_id,
    action,
    performed_by,
    notes,
    previous_status,
    new_status,
    metadata
  ) VALUES (
    p_audience_id,
    p_action,
    p_performed_by,
    p_notes,
    p_previous_status,
    p_new_status,
    p_metadata
  )
  RETURNING id INTO v_history_id;
  
  RETURN v_history_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 7. MISE À JOUR DES POLITIQUES RLS POUR AUDIENCE_REQUESTS
-- ============================================
-- Supprimer les anciennes politiques pour les remplacer
DROP POLICY IF EXISTS "Users can view audience requests for their service" ON audience_requests;
DROP POLICY IF EXISTS "Hosts and admins can update audience requests" ON audience_requests;

-- Nouvelle politique SELECT: Inclure les audiences officielles pour secab et dircab
CREATE POLICY "Users can view audience requests for their service" ON audience_requests
  FOR SELECT
  USING (
    -- Admin national peut tout voir
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin_national'
    )
    OR
    -- Hôte peut voir ses propres demandes
    host_id = auth.uid()
    OR
    -- Chef de service peut voir les demandes de son service
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
        AND profiles.entity_id = audience_requests.service_id
      )
    )
    OR
    -- Agent protocole peut voir toutes les demandes confirmées
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'agent_accueil'
      )
      AND status IN ('confirmed', 'checked_in', 'completed')
    )
    OR
    -- Secab peut voir toutes les audiences officielles
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%secretaire%' OR profiles.role LIKE '%secab%' OR profiles.role LIKE '%parsec%')
      )
      AND audience_type = 'officielle'
    )
    OR
    -- Dircab peut voir toutes les audiences officielles
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%directeur%' OR profiles.role LIKE '%dircab%')
      )
      AND audience_type = 'officielle'
    )
    OR
    -- Assistant VPM peut voir les audiences officielles qui lui sont assignées
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%assistant%' AND profiles.role LIKE '%vpm%')
      )
      AND audience_type = 'officielle'
      AND assigned_to = auth.uid()
    )
  );

-- Nouvelle politique UPDATE: Inclure les permissions pour audiences officielles
CREATE POLICY "Hosts and admins can update audience requests" ON audience_requests
  FOR UPDATE
  USING (
    -- Admin national peut tout modifier
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin_national'
    )
    OR
    -- Hôte peut modifier ses propres demandes (audiences normales)
    (host_id = auth.uid() AND audience_type = 'normale')
    OR
    -- Chef de service peut modifier les demandes de son service
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
        AND profiles.entity_id = service_id
      )
    )
    OR
    -- Secab peut modifier toutes les audiences officielles
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%secretaire%' OR profiles.role LIKE '%secab%' OR profiles.role LIKE '%parsec%')
      )
      AND audience_type = 'officielle'
    )
    OR
    -- Dircab peut modifier toutes les audiences officielles
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%directeur%' OR profiles.role LIKE '%dircab%')
      )
      AND audience_type = 'officielle'
    )
    OR
    -- Assistant VPM peut modifier les audiences officielles qui lui sont assignées
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND (profiles.role LIKE '%assistant%' AND profiles.role LIKE '%vpm%')
      )
      AND audience_type = 'officielle'
      AND assigned_to = auth.uid()
    )
  );

-- ============================================
-- 8. COMMENTAIRES POUR LA DOCUMENTATION
-- ============================================
COMMENT ON COLUMN audience_requests.audience_type IS 'Type d''audience: normale (grand public) ou officielle (via courriers)';
COMMENT ON COLUMN audience_requests.letter_status IS 'Statut de la lettre de réponse: non_redigee, en_cours, redigee, envoyee';
COMMENT ON COLUMN audience_requests.assigned_to IS 'Assistant VPM assigné pour programmer l''audience officielle';
COMMENT ON COLUMN audience_requests.assigned_at IS 'Date et heure d''assignation à l''assistant VPM';
COMMENT ON COLUMN audience_requests.assigned_by IS 'Utilisateur qui a assigné l''audience (généralement le Dircab)';
COMMENT ON TABLE official_audience_history IS 'Historique des actions sur les audiences officielles pour traçabilité complète';

