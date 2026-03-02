-- Migration: Ajout des améliorations pour les audiences
-- Description: Ajoute requester_title et accompanied_by_names
-- Utilise DO $$ pour éviter les erreurs si les colonnes existent déjà

DO $$ 
BEGIN
  -- Ajouter requester_title si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'audience_requests' 
    AND column_name = 'requester_title'
  ) THEN
    ALTER TABLE audience_requests 
    ADD COLUMN requester_title TEXT CHECK (requester_title IN ('Mr', 'Mme', 'Mlle'));
    
    COMMENT ON COLUMN audience_requests.requester_title IS 
      'Titre du demandeur: Mr, Mme, ou Mlle';
  END IF;

  -- Ajouter accompanied_by_names (TEXT, pour compatibilité avec certains systèmes)
  -- Note: accompanying_persons_names (TEXT[]) existe déjà via migration_add_code_unique_audiences.sql
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'audience_requests' 
    AND column_name = 'accompanied_by_names'
  ) THEN
    ALTER TABLE audience_requests 
    ADD COLUMN accompanied_by_names TEXT;
    
    COMMENT ON COLUMN audience_requests.accompanied_by_names IS 
      'Noms des personnes accompagnantes (format texte, séparés par virgules ou saut de ligne). Pour compatibilité avec accompanying_persons_names (TEXT[])';
  END IF;
END $$;

