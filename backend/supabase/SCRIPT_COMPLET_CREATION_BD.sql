-- ============================================
-- SCRIPT COMPLET DE CRÉATION DE LA BASE DE DONNÉES TRIGEST-VPM
-- ============================================
-- Description: Ce script recrée complètement toute la structure de la base de données
--              avec toutes les tables, colonnes, index, triggers, fonctions et politiques RLS
-- Date: 2025-01-XX
-- ============================================

-- ============================================
-- 1. EXTENSIONS
-- ============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 2. TABLES PRINCIPALES (dans l'ordre des dépendances)
-- ============================================

-- ============================================
-- TABLE: PROFILES (Utilisateurs)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  email text,
  full_name text,
  role text CHECK (role IN ('admin_national', 'admin_provincial', 'chef_service', 'agent_accueil', 'agent_courrier', 'securite', 'dpo', 'auditeur')),
  entity_id uuid, -- Référence à une entité (province, commune, service)
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: ENTITIES (Hiérarchie: National, Province, Commune, Service)
-- ============================================
CREATE TABLE IF NOT EXISTS entities (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  name text NOT NULL,
  type text CHECK (type IN ('national', 'province', 'commune', 'service')),
  parent_id uuid REFERENCES entities(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: VISITORS (Visiteurs)
-- ============================================
CREATE TABLE IF NOT EXISTS visitors (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  full_name text NOT NULL,
  company text,
  id_type text, -- CNI, Passport, etc.
  id_number text,
  host_name text, -- Nom de la personne visitée
  purpose text,
  status text CHECK (status IN ('expected', 'present', 'departed', 'in_progress', 'processed', 'rejected')) DEFAULT 'expected',
  check_in_time timestamp with time zone,
  check_out_time timestamp with time zone,
  service_concerné_id uuid REFERENCES entities(id),
  processing_notes text,
  processed_at timestamp with time zone,
  rejected_at timestamp with time zone,
  processed_by uuid REFERENCES profiles(id),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: MAIL_ENTRIES (Courriers)
-- ============================================
CREATE TABLE IF NOT EXISTS mail_entries (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  reference_number text UNIQUE NOT NULL,
  type text CHECK (type IN ('incoming', 'outgoing')),
  classification text CHECK (classification IN ('public', 'confidentiel', 'secret')),
  subject text NOT NULL,
  sender text,
  recipient text,
  status text DEFAULT 'registered' CHECK (status IN ('registered', 'assigned', 'in_progress', 'processed', 'rejected', 'closed')),
  assigned_to uuid REFERENCES profiles(id),
  service_concerné_id uuid REFERENCES entities(id),
  processing_notes text,
  processed_at timestamp with time zone,
  rejected_at timestamp with time zone,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: MISSIONS (Ordres de Mission)
-- ============================================
CREATE TABLE IF NOT EXISTS missions (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  agent_id uuid REFERENCES profiles(id),
  objective text NOT NULL,
  locations text[], -- Tableau de localisations
  start_date date,
  end_date date,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected', 'closed')),
  classification text CHECK (classification IN ('public', 'confidentiel', 'secret')),
  risk_level text,
  budget_estimated numeric,
  budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF',
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: AUDIENCE_REQUESTS (Demandes d'Audience)
-- ============================================
CREATE TABLE IF NOT EXISTS audience_requests (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Informations du demandeur (Grand Public)
  requester_title text CHECK (requester_title IN ('Mr', 'Mme', 'Mlle')),
  requester_name text NOT NULL,
  requester_email text NOT NULL,
  requester_phone text NOT NULL,
  requester_whatsapp text NOT NULL,
  requester_company text, -- Optionnel
  
  -- Service demandé
  service_id uuid REFERENCES entities(id),
  service_name text NOT NULL, -- Enregistré pour historique
  
  -- Détails de la demande
  subject text NOT NULL, -- Objet de la demande
  purpose text, -- Raison détaillée
  attachments text[], -- URLs des pièces jointes
  
  -- Personnes accompagnantes
  accompanying_persons_count integer DEFAULT 0 CHECK (accompanying_persons_count >= 0),
  accompanying_persons_names text[] DEFAULT ARRAY[]::text[],
  accompanied_by_count integer DEFAULT 0 CHECK (accompanied_by_count >= 0), -- Alias pour compatibilité
  accompanied_by_names text, -- Format texte pour compatibilité
  
  -- Validation et programmation (Hôte)
  status text CHECK (status IN ('pending', 'declined', 'confirmed', 'checked_in', 'completed', 'cancelled')) DEFAULT 'pending',
  host_id uuid REFERENCES profiles(id), -- L'hôte qui valide
  scheduled_date date, -- Date programmée
  scheduled_time time, -- Heure programmée
  scheduled_datetime timestamp with time zone, -- Date + heure combinées
  
  -- Notification et vérification
  whatsapp_message_sent boolean DEFAULT false,
  whatsapp_sent_at timestamp with time zone,
  qr_code_data text, -- Données du QR code (ancien système, conservé pour compatibilité)
  qr_code_image_url text, -- URL de l'image QR code (ancien système, conservé pour compatibilité)
  verification_code text, -- Code unique à 5 caractères alphanumériques (nouveau système)
  
  -- Vérification (Protocole)
  checked_in_at timestamp with time zone,
  checked_in_by uuid REFERENCES profiles(id), -- Agent protocole
  check_in_method text CHECK (check_in_method IN ('qr_code', 'code_verification', 'whatsapp', 'manual')),
  
  -- Métadonnées
  declined_reason text, -- Si refusé, raison
  notes text, -- Notes internes
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- ============================================
-- TABLE: PROJECTS (Projets)
-- ============================================
CREATE TABLE IF NOT EXISTS projects (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  reference_number text UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  
  -- Cycle de vie du projet
  lifecycle_stage text CHECK (lifecycle_stage IN ('planification', 'execution', 'suivi', 'cloture')) DEFAULT 'planification',
  status text CHECK (status IN ('draft', 'active', 'on_hold', 'completed', 'cancelled')) DEFAULT 'draft',
  
  -- Dates importantes
  start_date date,
  planned_end_date date,
  actual_end_date date,
  
  -- Budget
  budget_allocated numeric DEFAULT 0,
  budget_consumed numeric DEFAULT 0,
  budget_remaining numeric GENERATED ALWAYS AS (budget_allocated - budget_consumed) STORED,
  budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF',
  
  -- Taux d'exécution et avancement
  progress_percentage numeric DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  execution_rate numeric DEFAULT 0,
  
  -- Responsables et équipe
  project_manager_id uuid REFERENCES profiles(id),
  responsible_entity_id uuid REFERENCES entities(id),
  created_by uuid REFERENCES auth.users(id),
  
  -- Classification et sécurité
  classification text CHECK (classification IN ('public', 'confidentiel', 'secret')) DEFAULT 'public',
  priority text CHECK (priority IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  
  -- Localisation (pour cartes interactives)
  location_coordinates jsonb, -- {lat, lng} ou {address, coordinates}
  location_address text,
  
  -- Métadonnées
  tags text[],
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_PHASES (Phases du projet)
-- ============================================
CREATE TABLE IF NOT EXISTS project_phases (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  phase_name text NOT NULL,
  phase_order integer NOT NULL,
  description text,
  start_date date,
  end_date date,
  status text CHECK (status IN ('not_started', 'in_progress', 'completed', 'blocked')) DEFAULT 'not_started',
  progress_percentage numeric DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_EVALUATIONS (Évaluations)
-- ============================================
CREATE TABLE IF NOT EXISTS project_evaluations (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  evaluation_type text CHECK (evaluation_type IN ('physique', 'financiere', 'qualitative')) NOT NULL,
  evaluation_date date NOT NULL,
  evaluated_by uuid REFERENCES profiles(id),
  
  -- Évaluation physique
  physical_progress numeric CHECK (physical_progress >= 0 AND physical_progress <= 100),
  physical_notes text,
  
  -- Évaluation financière
  financial_budget_used numeric,
  financial_budget_planned numeric,
  financial_variance numeric GENERATED ALWAYS AS (financial_budget_planned - financial_budget_used) STORED,
  financial_currency text CHECK (financial_currency IN ('CDF', 'USD')) DEFAULT 'CDF',
  financial_notes text,
  
  -- Évaluation qualitative
  quality_score numeric CHECK (quality_score >= 0 AND quality_score <= 10),
  quality_criteria jsonb, -- {criteria1: score, criteria2: score, ...}
  quality_notes text,
  
  -- Résultats globaux
  overall_score numeric,
  recommendations text,
  next_evaluation_date date,
  
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_RISKS (Gestionnaire de risques)
-- ============================================
CREATE TABLE IF NOT EXISTS project_risks (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  risk_title text NOT NULL,
  risk_description text,
  risk_category text CHECK (risk_category IN ('technique', 'financier', 'operationnel', 'juridique', 'environnemental', 'autre')),
  probability text CHECK (probability IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  impact text CHECK (impact IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
  risk_level text GENERATED ALWAYS AS (
    CASE 
      WHEN probability = 'critical' OR impact = 'critical' THEN 'critical'
      WHEN (probability = 'high' AND impact IN ('high', 'medium')) OR (impact = 'high' AND probability IN ('high', 'medium')) THEN 'high'
      WHEN probability = 'medium' AND impact = 'medium' THEN 'medium'
      ELSE 'low'
    END
  ) STORED,
  mitigation_strategy text,
  mitigation_status text CHECK (mitigation_status IN ('identified', 'mitigating', 'mitigated', 'accepted')) DEFAULT 'identified',
  responsible_person_id uuid REFERENCES profiles(id),
  identified_date date NOT NULL,
  expected_resolution_date date,
  actual_resolution_date date,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_KPIS (Indicateurs de performance)
-- ============================================
CREATE TABLE IF NOT EXISTS project_kpis (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  kpi_name text NOT NULL,
  kpi_description text,
  kpi_category text CHECK (kpi_category IN ('delai', 'cout', 'qualite', 'ressources', 'satisfaction', 'autre')),
  measurement_unit text, -- %, jours, montant, etc.
  target_value numeric,
  current_value numeric,
  threshold_min numeric,
  threshold_max numeric,
  status text CHECK (status IN ('on_track', 'at_risk', 'off_track', 'exceeded')) DEFAULT 'on_track',
  last_measured_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_KPI_HISTORY (Historique des KPIs)
-- ============================================
CREATE TABLE IF NOT EXISTS project_kpi_history (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  kpi_id uuid REFERENCES project_kpis(id) ON DELETE CASCADE,
  measured_value numeric NOT NULL,
  measured_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  measured_by uuid REFERENCES profiles(id),
  notes text
);

-- ============================================
-- TABLE: PROJECT_ALERTS (Système d'alertes)
-- ============================================
CREATE TABLE IF NOT EXISTS project_alerts (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  alert_type text CHECK (alert_type IN ('delay', 'budget', 'risk', 'quality', 'kpi', 'deadline', 'custom')) NOT NULL,
  alert_level text CHECK (alert_level IN ('info', 'warning', 'critical')) DEFAULT 'warning',
  alert_title text NOT NULL,
  alert_message text NOT NULL,
  related_entity_type text, -- 'risk', 'kpi', 'phase', etc.
  related_entity_id uuid,
  is_read boolean DEFAULT false,
  read_at timestamp with time zone,
  read_by uuid REFERENCES profiles(id),
  notified_users uuid[], -- Tableau d'IDs d'utilisateurs à notifier
  resolved boolean DEFAULT false,
  resolved_at timestamp with time zone,
  resolved_by uuid REFERENCES profiles(id),
  resolution_notes text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_DOCUMENTS (Rapports et documents)
-- ============================================
CREATE TABLE IF NOT EXISTS project_documents (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  document_type text CHECK (document_type IN ('report_pdf', 'report_word', 'report_excel', 'contract', 'planning', 'other')) NOT NULL,
  document_title text NOT NULL,
  file_path text NOT NULL,
  file_size bigint,
  mime_type text,
  generated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  generated_by uuid REFERENCES profiles(id),
  is_automatic boolean DEFAULT false, -- Pour les rapports automatiques
  report_period_start date,
  report_period_end date
);

-- ============================================
-- TABLE: PROJECT_EVIDENCES (Preuves: photos/vidéos)
-- ============================================
CREATE TABLE IF NOT EXISTS project_evidences (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  phase_id uuid REFERENCES project_phases(id) ON DELETE SET NULL,
  evidence_type text CHECK (evidence_type IN ('photo', 'video', 'document', 'audio')) NOT NULL,
  file_path text NOT NULL,
  file_name text,
  file_size bigint,
  mime_type text,
  description text,
  location_coordinates jsonb,
  taken_at timestamp with time zone,
  uploaded_by uuid REFERENCES profiles(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_ACTIVITY_LOG (Historique des actions)
-- ============================================
CREATE TABLE IF NOT EXISTS project_activity_log (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  action_type text NOT NULL, -- 'created', 'updated', 'phase_changed', 'status_changed', 'evaluation_added', etc.
  action_description text NOT NULL,
  performed_by uuid REFERENCES profiles(id),
  changes_json jsonb, -- Détails des changements (old_value, new_value)
  related_entity_type text, -- 'risk', 'kpi', 'phase', 'evaluation', etc.
  related_entity_id uuid,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_TEAM_MEMBERS (Équipe du projet)
-- ============================================
CREATE TABLE IF NOT EXISTS project_team_members (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id),
  role text CHECK (role IN ('manager', 'member', 'consultant', 'observer')) DEFAULT 'member',
  assigned_date date NOT NULL,
  unassigned_date date,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- TABLE: PROJECT_AI_PREDICTIONS (Prédictions IA)
-- ============================================
CREATE TABLE IF NOT EXISTS project_ai_predictions (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  prediction_type text CHECK (prediction_type IN ('delay', 'budget_overrun', 'risk', 'completion')) NOT NULL,
  predicted_value numeric,
  predicted_date date,
  confidence_level numeric CHECK (confidence_level >= 0 AND confidence_level <= 100),
  prediction_reason text,
  factors_considered jsonb,
  generated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  is_active boolean DEFAULT true
);

-- ============================================
-- TABLE: PROJECT_INTEGRATIONS (Intégrations avec autres bases)
-- ============================================
CREATE TABLE IF NOT EXISTS project_integrations (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  integration_type text CHECK (integration_type IN ('budget', 'planning', 'hr', 'procurement', 'custom')) NOT NULL,
  external_system_name text NOT NULL,
  external_reference text,
  sync_enabled boolean DEFAULT true,
  last_sync_at timestamp with time zone,
  sync_status text CHECK (sync_status IN ('success', 'failed', 'pending')),
  sync_error text,
  credentials_encrypted jsonb, -- Données d'authentification chiffrées
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- 3. INDEXES pour améliorer les performances
-- ============================================

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_entity ON profiles(entity_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- Entities
CREATE INDEX IF NOT EXISTS idx_entities_type ON entities(type);
CREATE INDEX IF NOT EXISTS idx_entities_parent ON entities(parent_id);

-- Visitors
CREATE INDEX IF NOT EXISTS idx_visitors_status ON visitors(status);
CREATE INDEX IF NOT EXISTS idx_visitors_service ON visitors(service_concerné_id);
CREATE INDEX IF NOT EXISTS idx_visitors_processed_by ON visitors(processed_by);
CREATE INDEX IF NOT EXISTS idx_visitors_created_by ON visitors(created_by);

-- Mail Entries
CREATE INDEX IF NOT EXISTS idx_mail_entries_status ON mail_entries(status);
CREATE INDEX IF NOT EXISTS idx_mail_entries_service ON mail_entries(service_concerné_id);
CREATE INDEX IF NOT EXISTS idx_mail_entries_assigned_to ON mail_entries(assigned_to);
CREATE INDEX IF NOT EXISTS idx_mail_entries_reference ON mail_entries(reference_number);

-- Missions
CREATE INDEX IF NOT EXISTS idx_missions_status ON missions(status);
CREATE INDEX IF NOT EXISTS idx_missions_agent ON missions(agent_id);
CREATE INDEX IF NOT EXISTS idx_missions_budget_currency ON missions(budget_currency);

-- Audience Requests
CREATE INDEX IF NOT EXISTS idx_audience_requests_service ON audience_requests(service_id);
CREATE INDEX IF NOT EXISTS idx_audience_requests_date ON audience_requests(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_audience_requests_status ON audience_requests(status);
CREATE INDEX IF NOT EXISTS idx_audience_requests_host ON audience_requests(host_id);
CREATE INDEX IF NOT EXISTS idx_audience_requests_email ON audience_requests(requester_email);
CREATE UNIQUE INDEX IF NOT EXISTS idx_audience_requests_verification_code_unique 
  ON audience_requests(verification_code) 
  WHERE verification_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audience_requests_verification_code 
  ON audience_requests(verification_code) 
  WHERE verification_code IS NOT NULL;

-- Projects
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_lifecycle ON projects(lifecycle_stage);
CREATE INDEX IF NOT EXISTS idx_projects_manager ON projects(project_manager_id);
CREATE INDEX IF NOT EXISTS idx_projects_entity ON projects(responsible_entity_id);
CREATE INDEX IF NOT EXISTS idx_projects_dates ON projects(start_date, planned_end_date);
CREATE INDEX IF NOT EXISTS idx_projects_budget_currency ON projects(budget_currency);

-- Project Phases
CREATE INDEX IF NOT EXISTS idx_project_phases_project ON project_phases(project_id);

-- Project Evaluations
CREATE INDEX IF NOT EXISTS idx_project_evaluations_project ON project_evaluations(project_id);

-- Project Risks
CREATE INDEX IF NOT EXISTS idx_project_risks_project ON project_risks(project_id);
CREATE INDEX IF NOT EXISTS idx_project_risks_level ON project_risks(risk_level);

-- Project KPIs
CREATE INDEX IF NOT EXISTS idx_project_kpis_project ON project_kpis(project_id);

-- Project Alerts
CREATE INDEX IF NOT EXISTS idx_project_alerts_project ON project_alerts(project_id);
CREATE INDEX IF NOT EXISTS idx_project_alerts_unread ON project_alerts(is_read, resolved);

-- Project Activity Log
CREATE INDEX IF NOT EXISTS idx_project_activity_log_project ON project_activity_log(project_id);
CREATE INDEX IF NOT EXISTS idx_project_activity_log_created ON project_activity_log(created_at DESC);

-- Project Team Members
CREATE INDEX IF NOT EXISTS idx_project_team_members_project ON project_team_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_team_members_user ON project_team_members(user_id);

-- ============================================
-- 4. FONCTIONS ET TRIGGERS
-- ============================================

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour mettre à jour updated_at pour audience_requests
CREATE OR REPLACE FUNCTION update_audience_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour générer un code de vérification unique à 5 caractères
CREATE OR REPLACE FUNCTION generate_verification_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  code TEXT := '';
  i INTEGER;
  char_index INTEGER;
BEGIN
  -- Générer un code de 5 caractères
  FOR i IN 1..5 LOOP
    -- Utiliser random() pour sélectionner un caractère aléatoire
    char_index := floor(random() * length(chars) + 1)::INTEGER;
    code := code || substr(chars, char_index, 1);
  END LOOP;
  
  -- Vérifier que le code n'existe pas déjà
  WHILE EXISTS (SELECT 1 FROM audience_requests WHERE verification_code = code) LOOP
    code := '';
    FOR i IN 1..5 LOOP
      char_index := floor(random() * length(chars) + 1)::INTEGER;
      code := code || substr(chars, char_index, 1);
    END LOOP;
  END LOOP;
  
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Triggers pour updated_at
CREATE TRIGGER update_profiles_updated_at 
  BEFORE UPDATE ON profiles
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at 
  BEFORE UPDATE ON projects
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_risks_updated_at 
  BEFORE UPDATE ON project_risks
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_kpis_updated_at 
  BEFORE UPDATE ON project_kpis
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_integrations_updated_at 
  BEFORE UPDATE ON project_integrations
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_audience_requests_updated_at
  BEFORE UPDATE ON audience_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_audience_requests_updated_at();

-- ============================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================

-- Activer RLS sur toutes les tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE mail_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audience_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_kpis ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_kpi_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_evidences ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_ai_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_integrations ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 6. POLITIQUES RLS - PROFILES
-- ============================================

-- Supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can view service profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can update service profiles" ON profiles;

-- SELECT: Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT 
  USING (auth.uid() = id);

-- SELECT: Les admins peuvent voir tous les profils
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- SELECT: Les chefs de service peuvent voir les profils de leur service
CREATE POLICY "Chefs can view service profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      entity_id IN (
        SELECT entity_id FROM profiles WHERE id = auth.uid()
      )
      OR
      EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND p.role = 'chef_service'
      )
    )
  );

-- INSERT: Les utilisateurs peuvent créer leur propre profil
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- INSERT: Les admins peuvent créer des profils
CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- UPDATE: Les utilisateurs peuvent modifier leur propre profil
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- UPDATE: Les admins peuvent modifier tous les profils
CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- UPDATE: Les chefs de service peuvent modifier les profils de leur service
CREATE POLICY "Chefs can update service profiles" ON profiles
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_service'
      AND p.entity_id = profiles.entity_id
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_service'
      AND p.entity_id = profiles.entity_id
    )
  );

-- DELETE: Les admins peuvent supprimer tous les profils
CREATE POLICY "Admins can delete profiles" ON profiles
  FOR DELETE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- ============================================
-- 7. POLITIQUES RLS - ENTITIES
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can view entities" ON entities;
DROP POLICY IF EXISTS "Authenticated users can insert entities" ON entities;
DROP POLICY IF EXISTS "Authenticated users can update entities" ON entities;
DROP POLICY IF EXISTS "Authenticated users can delete entities" ON entities;

CREATE POLICY "Authenticated users can view entities" ON entities
  FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert entities" ON entities
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update entities" ON entities
  FOR UPDATE 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete entities" ON entities
  FOR DELETE 
  USING (auth.role() = 'authenticated');

-- ============================================
-- 8. POLITIQUES RLS - VISITORS
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can view visitors" ON visitors;
DROP POLICY IF EXISTS "Users can view visitors for their service" ON visitors;
DROP POLICY IF EXISTS "Users can update visitors for their service" ON visitors;

CREATE POLICY "Authenticated users can view visitors" ON visitors
  FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can view visitors for their service" ON visitors
  FOR SELECT USING (
    auth.role() = 'authenticated' AND (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      service_concerné_id IN (
        SELECT entity_id FROM profiles WHERE profiles.id = auth.uid()
      )
      OR
      host_name IN (
        SELECT full_name FROM profiles WHERE profiles.id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update visitors for their service" ON visitors
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      service_concerné_id IN (
        SELECT entity_id FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
      )
      OR
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'agent_accueil'
      )
    )
  );

-- ============================================
-- 9. POLITIQUES RLS - MAIL_ENTRIES
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can view mail" ON mail_entries;
DROP POLICY IF EXISTS "Users can view mail for their service" ON mail_entries;
DROP POLICY IF EXISTS "Users can update mail for their service" ON mail_entries;

CREATE POLICY "Authenticated users can view mail" ON mail_entries
  FOR SELECT 
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can view mail for their service" ON mail_entries
  FOR SELECT USING (
    auth.role() = 'authenticated' AND (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      service_concerné_id IN (
        SELECT entity_id FROM profiles WHERE profiles.id = auth.uid()
      )
      OR
      assigned_to = auth.uid()
    )
  );

CREATE POLICY "Users can update mail for their service" ON mail_entries
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      service_concerné_id IN (
        SELECT entity_id FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
      )
      OR
      assigned_to = auth.uid() AND EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'agent_courrier'
      )
    )
  );

-- ============================================
-- 10. POLITIQUES RLS - MISSIONS
-- ============================================

DROP POLICY IF EXISTS "Users can view own missions" ON missions;

CREATE POLICY "Users can view own missions" ON missions
  FOR SELECT 
  USING (auth.uid() = created_by OR auth.uid() = agent_id);

-- ============================================
-- 11. POLITIQUES RLS - AUDIENCE_REQUESTS
-- ============================================

DROP POLICY IF EXISTS "Public can create audience requests" ON audience_requests;
DROP POLICY IF EXISTS "Users can view audience requests for their service" ON audience_requests;
DROP POLICY IF EXISTS "Hosts and admins can update audience requests" ON audience_requests;
DROP POLICY IF EXISTS "Protocol agents can check-in" ON audience_requests;

-- INSERT: Tout le monde peut créer (pour le formulaire public via service_role)
CREATE POLICY "Public can create audience requests" ON audience_requests
  FOR INSERT
  WITH CHECK (true);

-- SELECT: Les utilisateurs authentifiés peuvent voir les demandes de leur service
CREATE POLICY "Users can view audience requests for their service" ON audience_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin_national'
    )
    OR
    host_id = auth.uid()
    OR
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
        AND profiles.entity_id = audience_requests.service_id
      )
    )
    OR
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'agent_accueil'
      )
      AND status IN ('confirmed', 'checked_in', 'completed')
    )
  );

-- UPDATE: Les hôtes et admins peuvent mettre à jour
CREATE POLICY "Hosts and admins can update audience requests" ON audience_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin_national'
    )
    OR
    host_id = auth.uid()
    OR
    (
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
        AND profiles.entity_id = service_id
      )
    )
  );

-- UPDATE: Les agents protocole peuvent marquer le check-in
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

-- ============================================
-- 12. POLITIQUES RLS - PROJECTS
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can view projects" ON projects;
DROP POLICY IF EXISTS "Authenticated users can insert projects" ON projects;
DROP POLICY IF EXISTS "Project managers can update their projects" ON projects;

CREATE POLICY "Authenticated users can view projects" ON projects
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert projects" ON projects
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Project managers can update their projects" ON projects
    FOR UPDATE USING (
        auth.uid() = project_manager_id 
        OR auth.uid() = created_by
        OR EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role IN ('admin_national', 'admin_provincial')
        )
    );

-- ============================================
-- 13. POLITIQUES RLS - AUTRES TABLES PROJETS
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can view project_phases" ON project_phases;
DROP POLICY IF EXISTS "Authenticated users can view project_evaluations" ON project_evaluations;
DROP POLICY IF EXISTS "Authenticated users can view project_risks" ON project_risks;
DROP POLICY IF EXISTS "Authenticated users can view project_kpis" ON project_kpis;
DROP POLICY IF EXISTS "Authenticated users can view project_alerts" ON project_alerts;
DROP POLICY IF EXISTS "Authenticated users can view project_documents" ON project_documents;
DROP POLICY IF EXISTS "Authenticated users can view project_evidences" ON project_evidences;
DROP POLICY IF EXISTS "Authenticated users can view project_activity_log" ON project_activity_log;
DROP POLICY IF EXISTS "Authenticated users can view project_team_members" ON project_team_members;

CREATE POLICY "Authenticated users can view project_phases" ON project_phases
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_evaluations" ON project_evaluations
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_risks" ON project_risks
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_kpis" ON project_kpis
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_alerts" ON project_alerts
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_documents" ON project_documents
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_evidences" ON project_evidences
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_activity_log" ON project_activity_log
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can view project_team_members" ON project_team_members
    FOR SELECT USING (auth.role() = 'authenticated');

-- ============================================
-- 14. COMMENTAIRES POUR DOCUMENTATION
-- ============================================

COMMENT ON TABLE profiles IS 'Profils utilisateurs liés à auth.users';
COMMENT ON TABLE entities IS 'Hiérarchie des entités: National, Province, Commune, Service';
COMMENT ON TABLE visitors IS 'Gestion des visiteurs';
COMMENT ON TABLE mail_entries IS 'Gestion des courriers entrants et sortants';
COMMENT ON TABLE missions IS 'Ordres de mission';
COMMENT ON TABLE audience_requests IS 'Table pour gérer les demandes d''audience du grand public';
COMMENT ON TABLE projects IS 'Table principale pour la gestion des projets';
COMMENT ON TABLE project_phases IS 'Phases individuelles d''un projet';
COMMENT ON TABLE project_evaluations IS 'Évaluations physique, financière et qualitative des projets';
COMMENT ON TABLE project_risks IS 'Gestionnaire de risques pour chaque projet';
COMMENT ON TABLE project_kpis IS 'Indicateurs de performance (KPIs) pour le suivi des projets';
COMMENT ON TABLE project_alerts IS 'Système d''alertes pour notifications importantes';
COMMENT ON TABLE project_documents IS 'Rapports et documents générés (PDF, Word, Excel)';
COMMENT ON TABLE project_evidences IS 'Preuves visuelles: photos, vidéos, documents';
COMMENT ON TABLE project_activity_log IS 'Historique complet de toutes les actions sur un projet';
COMMENT ON TABLE project_ai_predictions IS 'Prédictions IA pour retards et risques';

COMMENT ON COLUMN audience_requests.status IS 'pending: En attente, declined: Refusée, confirmed: Validée, checked_in: Arrivée, completed: Terminée, cancelled: Annulée';
COMMENT ON COLUMN audience_requests.check_in_method IS 'Méthode de vérification: qr_code (ancien), code_verification (nouveau), whatsapp, manual';
COMMENT ON COLUMN audience_requests.verification_code IS 'Code unique à 5 caractères alphanumériques pour vérification (remplace QR code)';
COMMENT ON COLUMN audience_requests.requester_title IS 'Titre du demandeur: Mr, Mme, ou Mlle';
COMMENT ON COLUMN audience_requests.accompanying_persons_count IS 'Nombre de personnes qui accompagneront le demandeur';
COMMENT ON COLUMN audience_requests.accompanying_persons_names IS 'Tableau des noms des personnes accompagnantes';

COMMENT ON COLUMN missions.budget_currency IS 'Devise du budget estimé: CDF (Franc Congolais) ou USD (Dollar US)';
COMMENT ON COLUMN projects.budget_currency IS 'Devise des budgets: CDF (Franc Congolais) ou USD (Dollar US)';
COMMENT ON COLUMN project_evaluations.financial_currency IS 'Devise de l''évaluation financière: CDF ou USD';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script crée toute la structure de la base de données TriGest-VPM
-- Pour l'exécuter dans Supabase:
-- 1. Allez dans Supabase Dashboard → SQL Editor
-- 2. Copiez-collez ce script complet
-- 3. Cliquez sur "Run" pour exécuter
-- ============================================

