-- ============================================
-- Migration: Correction - Ajout de updated_at à la table visitors
-- ============================================
-- Description: 
--   Ajoute la colonne updated_at manquante à la table visitors
--   et crée un trigger pour la mettre à jour automatiquement
-- ============================================

-- ============================================
-- 1. AJOUTER LA COLONNE updated_at
-- ============================================

ALTER TABLE visitors
ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT timezone('utc'::text, now());

-- Mettre à jour les enregistrements existants avec la valeur de created_at
UPDATE visitors
SET updated_at = created_at
WHERE updated_at IS NULL;

-- ============================================
-- 2. CRÉER UN TRIGGER POUR METTRE À JOUR updated_at AUTOMATIQUEMENT
-- ============================================

CREATE OR REPLACE FUNCTION update_visitors_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

-- Supprimer l'ancien trigger s'il existe
DROP TRIGGER IF EXISTS trigger_update_visitors_updated_at ON visitors;

-- Créer le trigger
CREATE TRIGGER trigger_update_visitors_updated_at
  BEFORE UPDATE ON visitors
  FOR EACH ROW
  EXECUTE FUNCTION update_visitors_updated_at();

-- ============================================
-- 3. COMMENTAIRES
-- ============================================

COMMENT ON COLUMN visitors.updated_at IS 'Date de dernière modification du visiteur';
COMMENT ON FUNCTION update_visitors_updated_at IS 'Met à jour automatiquement updated_at lors de la modification d''un visiteur';

-- ============================================
-- 4. MESSAGE DE CONFIRMATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Colonne updated_at ajoutée à la table visitors';
  RAISE NOTICE 'Le trigger mettra à jour automatiquement cette colonne lors des modifications';
END $$;

