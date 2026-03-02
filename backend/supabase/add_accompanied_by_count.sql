-- Migration: Ajout de accompanied_by_count pour compatibilité
-- Description: Ajoute la colonne accompanied_by_count comme alias/compatibilité
-- Utilise DO $$ pour éviter les erreurs si la colonne existe déjà

DO $$ 
BEGIN
  -- Ajouter accompanied_by_count si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'audience_requests' 
    AND column_name = 'accompanied_by_count'
  ) THEN
    ALTER TABLE audience_requests 
    ADD COLUMN accompanied_by_count INTEGER DEFAULT 0 CHECK (accompanied_by_count >= 0);
    
    COMMENT ON COLUMN audience_requests.accompanied_by_count IS 
      'Nombre de personnes qui accompagneront le demandeur (alias pour accompanying_persons_count)';
  END IF;
END $$;

