-- ============================================
-- Migration: Système de gestion des audiences VPM
-- Date: 2025-01-XX
-- Description: Workflow complet pour la gestion des demandes d'audience avec rôles VPM, Assistant/Parsec et Protocole
-- ============================================

-- Table pour les décisions du VPM
CREATE TABLE IF NOT EXISTS audience_decisions (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Lien avec la demande d'audience
  audience_request_id uuid REFERENCES audience_requests(id) ON DELETE CASCADE NOT NULL,
  
  -- Décision du VPM
  decision_type text NOT NULL CHECK (decision_type IN ('validated', 'cancelled', 'rescheduled')),
  
  -- Détails de la décision
  decision_date timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  decided_by uuid REFERENCES profiles(id) NOT NULL, -- VPM
  
  -- Pour les reports
  new_scheduled_date date,
  new_scheduled_time time,
  new_scheduled_datetime timestamp with time zone,
  reschedule_reason text, -- Motif du report
  
  -- Pour les annulations
  cancellation_reason text, -- Raison de l'annulation
  
  -- Métadonnées
  notes text, -- Notes internes du VPM
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Table pour les messages générés automatiquement
CREATE TABLE IF NOT EXISTS audience_messages (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Lien avec la décision
  decision_id uuid REFERENCES audience_decisions(id) ON DELETE CASCADE NOT NULL,
  audience_request_id uuid REFERENCES audience_requests(id) ON DELETE CASCADE NOT NULL,
  
  -- Type de message
  message_type text NOT NULL CHECK (message_type IN ('validation', 'cancellation', 'reschedule')),
  
  -- Contenu du message
  template_used text NOT NULL, -- Nom du template utilisé
  message_content text NOT NULL, -- Message généré automatiquement
  message_content_final text, -- Message final après révision par assistant/parsec
  
  -- Code de vérification unique
  verification_code text NOT NULL UNIQUE, -- Code unique généré pour cette décision
  
  -- Statut du message
  status text DEFAULT 'generated' CHECK (status IN ('generated', 'reviewed', 'sent', 'failed')),
  
  -- Révision par assistant/parsec
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamp with time zone,
  review_notes text, -- Notes de révision
  
  -- Envoi WhatsApp
  whatsapp_sent boolean DEFAULT false,
  whatsapp_sent_at timestamp with time zone,
  whatsapp_phone_number text, -- Numéro WhatsApp utilisé
  
  -- Métadonnées
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Table pour les notifications internes
CREATE TABLE IF NOT EXISTS audience_notifications (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Lien avec la décision
  decision_id uuid REFERENCES audience_decisions(id) ON DELETE CASCADE NOT NULL,
  audience_request_id uuid REFERENCES audience_requests(id) ON DELETE CASCADE NOT NULL,
  
  -- Destinataire
  recipient_id uuid REFERENCES profiles(id) NOT NULL,
  recipient_role text NOT NULL, -- 'assistant', 'parsec', 'protocol'
  
  -- Type de notification
  notification_type text NOT NULL CHECK (notification_type IN ('decision_made', 'message_ready', 'message_sent')),
  
  -- Contenu
  title text NOT NULL,
  message text NOT NULL,
  includes_verification_code boolean DEFAULT false,
  
  -- Statut
  is_read boolean DEFAULT false,
  read_at timestamp with time zone,
  
  -- Métadonnées
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Table pour les templates de messages
CREATE TABLE IF NOT EXISTS message_templates (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Type de template
  template_type text NOT NULL CHECK (template_type IN ('validation', 'cancellation', 'reschedule')),
  template_name text NOT NULL UNIQUE, -- Nom unique du template
  
  -- Contenu
  subject text, -- Sujet du message (optionnel)
  content text NOT NULL, -- Template avec variables {{variable_name}}
  
  -- Variables disponibles (pour documentation)
  available_variables jsonb, -- Liste des variables disponibles
  
  -- Métadonnées
  is_active boolean DEFAULT true,
  is_default boolean DEFAULT false, -- Template par défaut pour ce type
  created_by uuid REFERENCES profiles(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_audience_decisions_request ON audience_decisions(audience_request_id);
CREATE INDEX IF NOT EXISTS idx_audience_decisions_type ON audience_decisions(decision_type);
CREATE INDEX IF NOT EXISTS idx_audience_decisions_date ON audience_decisions(decision_date);

CREATE INDEX IF NOT EXISTS idx_audience_messages_decision ON audience_messages(decision_id);
CREATE INDEX IF NOT EXISTS idx_audience_messages_request ON audience_messages(audience_request_id);
CREATE INDEX IF NOT EXISTS idx_audience_messages_code ON audience_messages(verification_code);
CREATE INDEX IF NOT EXISTS idx_audience_messages_status ON audience_messages(status);

CREATE INDEX IF NOT EXISTS idx_audience_notifications_recipient ON audience_notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_audience_notifications_read ON audience_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_audience_notifications_type ON audience_notifications(notification_type);

CREATE INDEX IF NOT EXISTS idx_message_templates_type ON message_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_message_templates_active ON message_templates(is_active);

-- Triggers pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_audience_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_audience_messages_updated_at
  BEFORE UPDATE ON audience_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_audience_messages_updated_at();

CREATE OR REPLACE FUNCTION update_message_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_message_templates_updated_at
  BEFORE UPDATE ON message_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_message_templates_updated_at();

-- Fonction pour générer un code de vérification unique
CREATE OR REPLACE FUNCTION generate_verification_code()
RETURNS text AS $$
DECLARE
  code text;
  exists_check boolean;
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  i integer;
BEGIN
  LOOP
    -- Générer un code alphanumérique de 5 caractères
    code := '';
    FOR i IN 1..5 LOOP
      code := code || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
    END LOOP;
    
    -- Vérifier l'unicité
    SELECT EXISTS(SELECT 1 FROM audience_messages WHERE verification_code = code) INTO exists_check;
    
    -- Si le code n'existe pas, on peut l'utiliser
    EXIT WHEN NOT exists_check;
  END LOOP;
  
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- RLS Policies
ALTER TABLE audience_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audience_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE audience_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_templates ENABLE ROW LEVEL SECURITY;

-- VPM peut voir ses décisions
CREATE POLICY "VPM can view own decisions" ON audience_decisions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin_national', 'chef_service')
      AND profiles.id = decided_by
    )
  );

-- VPM peut créer des décisions
CREATE POLICY "VPM can create decisions" ON audience_decisions
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin_national', 'chef_service')
    )
    AND decided_by = auth.uid()
  );

-- Assistant/Parsec et Protocole peuvent voir les décisions
CREATE POLICY "Staff can view decisions" ON audience_decisions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
    )
  );

-- Assistant/Parsec peut voir et modifier les messages
CREATE POLICY "Staff can view messages" ON audience_messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
    )
  );

CREATE POLICY "Staff can update messages" ON audience_messages
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
    )
  );

-- Les utilisateurs peuvent voir leurs notifications
CREATE POLICY "Users can view own notifications" ON audience_notifications
  FOR SELECT
  USING (recipient_id = auth.uid());

-- Les utilisateurs peuvent mettre à jour leurs notifications (marquer comme lues)
CREATE POLICY "Users can update own notifications" ON audience_notifications
  FOR UPDATE
  USING (recipient_id = auth.uid());

-- Les admins peuvent gérer les templates
CREATE POLICY "Admins can manage templates" ON message_templates
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin_national', 'admin_provincial')
    )
  );

-- Insérer les templates par défaut
INSERT INTO message_templates (template_type, template_name, content, is_default, available_variables) VALUES
(
  'validation',
  'Template Validation Par Défaut',
  'Bonjour {{requester_title}} {{requester_name}},

Votre demande d''audience a été validée. Vous êtes attendu(e) au bureau du {{service_name}} le {{scheduled_date}} à {{scheduled_time}}.

Votre code de vérification est : {{verification_code}}. Communiquez ce code au service protocole lors de votre arrivée.

Présentez-vous avec ce code de vérification et une pièce d''identité.

Merci de votre compréhension.',
  true,
  '["requester_title", "requester_name", "service_name", "scheduled_date", "scheduled_time", "verification_code"]'::jsonb
),
(
  'cancellation',
  'Template Annulation Par Défaut',
  'Bonjour {{requester_title}} {{requester_name}},

Nous vous informons que votre demande d''audience prévue pour le {{scheduled_date}} à {{scheduled_time}} a été annulée.

Raison : {{cancellation_reason}}

Nous vous remercions de votre compréhension et restons à votre disposition pour toute information complémentaire.',
  true,
  '["requester_title", "requester_name", "scheduled_date", "scheduled_time", "cancellation_reason"]'::jsonb
),
(
  'reschedule',
  'Template Report Par Défaut',
  'Bonjour {{requester_title}} {{requester_name}},

Votre demande d''audience initialement prévue pour le {{old_scheduled_date}} à {{old_scheduled_time}} a été reportée.

Nouvelle date : {{new_scheduled_date}} à {{new_scheduled_time}}
Motif du report : {{reschedule_reason}}

Votre nouveau code de vérification est : {{verification_code}}. Communiquez ce code au service protocole lors de votre arrivée.

Présentez-vous avec ce code de vérification et une pièce d''identité.

Merci de votre compréhension.',
  true,
  '["requester_title", "requester_name", "old_scheduled_date", "old_scheduled_time", "new_scheduled_date", "new_scheduled_time", "reschedule_reason", "verification_code"]'::jsonb
)
ON CONFLICT DO NOTHING;

-- Commentaires pour la documentation
COMMENT ON TABLE audience_decisions IS 'Décisions prises par le VPM sur les demandes d''audience';
COMMENT ON TABLE audience_messages IS 'Messages générés automatiquement pour communiquer avec les demandeurs';
COMMENT ON TABLE audience_notifications IS 'Notifications internes pour les différents rôles (assistant, parsec, protocole)';
COMMENT ON TABLE message_templates IS 'Templates de messages pour la génération automatique';
COMMENT ON COLUMN audience_decisions.decision_type IS 'validated: Validée, cancelled: Annulée, rescheduled: Reportée';
COMMENT ON COLUMN audience_messages.status IS 'generated: Généré, reviewed: Révisé, sent: Envoyé, failed: Échec';

