-- Migration: Module Audiences
-- Description: Création de la table audience_requests pour gérer les demandes d'audience

-- Table principale pour les demandes d'audience
CREATE TABLE IF NOT EXISTS audience_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Informations du demandeur (Grand Public)
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  requester_phone TEXT NOT NULL,
  requester_whatsapp TEXT NOT NULL,
  requester_company TEXT, -- Optionnel
  
  -- Service demandé
  service_id UUID REFERENCES entities(id),
  service_name TEXT NOT NULL, -- Enregistré pour historique
  
  -- Détails de la demande
  subject TEXT NOT NULL, -- Objet de la demande
  purpose TEXT, -- Raison détaillée
  attachments TEXT[], -- URLs des pièces jointes
  
  -- Validation et programmation (Hôte)
  status TEXT CHECK (status IN ('pending', 'declined', 'confirmed', 'checked_in', 'completed', 'cancelled')) DEFAULT 'pending',
  host_id UUID REFERENCES profiles(id), -- L'hôte qui valide
  scheduled_date DATE, -- Date programmée
  scheduled_time TIME, -- Heure programmée
  scheduled_datetime TIMESTAMP WITH TIME ZONE, -- Date + heure combinées
  
  -- Notification
  whatsapp_message_sent BOOLEAN DEFAULT FALSE,
  whatsapp_sent_at TIMESTAMP WITH TIME ZONE,
  qr_code_data TEXT, -- Données du QR code
  qr_code_image_url TEXT, -- URL de l'image QR code générée
  
  -- Vérification (Protocole)
  checked_in_at TIMESTAMP WITH TIME ZONE,
  checked_in_by UUID REFERENCES profiles(id), -- Agent protocole
  check_in_method TEXT CHECK (check_in_method IN ('qr_code', 'code_verification', 'whatsapp', 'manual')),
  
  -- Métadonnées
  declined_reason TEXT, -- Si refusé, raison
  notes TEXT, -- Notes internes
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_audience_requests_service ON audience_requests(service_id);
CREATE INDEX IF NOT EXISTS idx_audience_requests_date ON audience_requests(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_audience_requests_status ON audience_requests(status);
CREATE INDEX IF NOT EXISTS idx_audience_requests_host ON audience_requests(host_id);
CREATE INDEX IF NOT EXISTS idx_audience_requests_email ON audience_requests(requester_email);

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_audience_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
CREATE TRIGGER trigger_audience_requests_updated_at
  BEFORE UPDATE ON audience_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_audience_requests_updated_at();

-- Activer Row Level Security
ALTER TABLE audience_requests ENABLE ROW LEVEL SECURITY;

-- Politique RLS: Tout le monde peut créer (pour le formulaire public via service_role)
CREATE POLICY "Public can create audience requests" ON audience_requests
  FOR INSERT
  WITH CHECK (true);

-- Politique RLS: Les utilisateurs authentifiés peuvent voir les demandes de leur service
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
  );

-- Politique RLS: Les hôtes et admins peuvent mettre à jour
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
    -- Hôte peut modifier ses propres demandes
    host_id = auth.uid()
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
  );

-- Politique RLS: Les agents protocole peuvent marquer le check-in
CREATE POLICY "Protocol agents can check-in" ON audience_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'agent_accueil'
    )
    AND status = 'confirmed'
  )
  WITH CHECK (
    status IN ('checked_in', 'completed')
  );

-- Commentaires pour la documentation
COMMENT ON TABLE audience_requests IS 'Table pour gérer les demandes d''audience du grand public';
COMMENT ON COLUMN audience_requests.status IS 'pending: En attente, declined: Refusée, confirmed: Validée, checked_in: Arrivée, completed: Terminée, cancelled: Annulée';
COMMENT ON COLUMN audience_requests.check_in_method IS 'Méthode de vérification: qr_code (ancien), code_verification (nouveau), whatsapp, manual';

