-- Migration: Créer le module complet de Suivi de Projets
-- Date: 2025-01-XX
-- Description: Création de toutes les tables pour le module de suivi de projets avec cycle de vie, évaluations, risques, KPIs, alertes, etc.

-- ============================================
-- TABLE PRINCIPALE: PROJECTS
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
-- TABLE: PROJECT_KPIS (Indicateurs de performance - KPI Manager)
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
  notified_users uuid[], -- Array of user IDs to notify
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
-- TABLE: PROJECT_INTEGRATIONS (Intégrations avec autres bases gouvernementales)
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
-- INDEXES pour améliorer les performances
-- ============================================
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_lifecycle ON projects(lifecycle_stage);
CREATE INDEX IF NOT EXISTS idx_projects_manager ON projects(project_manager_id);
CREATE INDEX IF NOT EXISTS idx_projects_entity ON projects(responsible_entity_id);
CREATE INDEX IF NOT EXISTS idx_projects_dates ON projects(start_date, planned_end_date);
CREATE INDEX IF NOT EXISTS idx_project_phases_project ON project_phases(project_id);
CREATE INDEX IF NOT EXISTS idx_project_evaluations_project ON project_evaluations(project_id);
CREATE INDEX IF NOT EXISTS idx_project_risks_project ON project_risks(project_id);
CREATE INDEX IF NOT EXISTS idx_project_risks_level ON project_risks(risk_level);
CREATE INDEX IF NOT EXISTS idx_project_kpis_project ON project_kpis(project_id);
CREATE INDEX IF NOT EXISTS idx_project_alerts_project ON project_alerts(project_id);
CREATE INDEX IF NOT EXISTS idx_project_alerts_unread ON project_alerts(is_read, resolved);
CREATE INDEX IF NOT EXISTS idx_project_activity_log_project ON project_activity_log(project_id);
CREATE INDEX IF NOT EXISTS idx_project_activity_log_created ON project_activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_team_members_project ON project_team_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_team_members_user ON project_team_members(user_id);

-- ============================================
-- TRIGGERS pour mettre à jour updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_risks_updated_at BEFORE UPDATE ON project_risks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_kpis_updated_at BEFORE UPDATE ON project_kpis
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- RLS POLICIES (Row Level Security)
-- ============================================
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

-- Policies: Les utilisateurs authentifiés peuvent voir les projets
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

-- Policies similaires pour les autres tables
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
-- COMMENTAIRES sur les tables
-- ============================================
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

