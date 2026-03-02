-- Migration: Ajouter le support multi-devises (CDF/USD) pour les budgets
-- Date: 2025-01-XX
-- Description: Ajoute un champ currency aux tables missions et projects pour supporter CDF et USD

-- ============================================
-- MISSIONS: Ajouter le champ currency
-- ============================================
ALTER TABLE missions 
ADD COLUMN IF NOT EXISTS budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF';

-- Mettre à jour les missions existantes pour avoir CDF par défaut
UPDATE missions 
SET budget_currency = 'CDF' 
WHERE budget_currency IS NULL;

-- ============================================
-- PROJECTS: Ajouter le champ currency
-- ============================================
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF';

-- Mettre à jour les projets existants pour avoir CDF par défaut
UPDATE projects 
SET budget_currency = 'CDF' 
WHERE budget_currency IS NULL;

-- ============================================
-- PROJECT_EVALUATIONS: Ajouter le champ currency pour les évaluations financières
-- ============================================
ALTER TABLE project_evaluations 
ADD COLUMN IF NOT EXISTS financial_currency text CHECK (financial_currency IN ('CDF', 'USD')) DEFAULT 'CDF';

-- ============================================
-- INDEXES pour améliorer les performances
-- ============================================
CREATE INDEX IF NOT EXISTS idx_missions_budget_currency ON missions(budget_currency);
CREATE INDEX IF NOT EXISTS idx_projects_budget_currency ON projects(budget_currency);

-- ============================================
-- COMMENTAIRES
-- ============================================
COMMENT ON COLUMN missions.budget_currency IS 'Devise du budget estimé: CDF (Franc Congolais) ou USD (Dollar US)';
COMMENT ON COLUMN projects.budget_currency IS 'Devise des budgets: CDF (Franc Congolais) ou USD (Dollar US)';
COMMENT ON COLUMN project_evaluations.financial_currency IS 'Devise de l''évaluation financière: CDF ou USD';

