-- Migration: Synchronisation des colonnes accompanied_by et accompanying_persons
-- Description: Synchronise accompanied_by_count/accompanied_by_names avec accompanying_persons_count/accompanying_persons_names
-- Permet d'avoir les deux noms pour compatibilité maximale

-- Ajouter accompanied_by_count si elle n'existe pas (compatibilité)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'audience_requests' 
    AND column_name = 'accompanied_by_count'
  ) THEN
    ALTER TABLE audience_requests 
    ADD COLUMN accompanied_by_count INTEGER DEFAULT 0 CHECK (accompanied_by_count >= 0);
    
    COMMENT ON COLUMN audience_requests.accompanied_by_count IS 
      'Nombre de personnes qui accompagneront (alias de accompanying_persons_count)';
  END IF;
END $$;

-- Ajouter accompanied_by_names si elle n'existe pas (compatibilité)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'audience_requests' 
    AND column_name = 'accompanied_by_names'
  ) THEN
    ALTER TABLE audience_requests 
    ADD COLUMN accompanied_by_names TEXT;
    
    COMMENT ON COLUMN audience_requests.accompanied_by_names IS 
      'Noms des accompagnants en texte (alias de accompanying_persons_names)';
  END IF;
END $$;

-- Créer la fonction de synchronisation pour accompanied_by_count
CREATE OR REPLACE FUNCTION sync_accompanied_count()
RETURNS TRIGGER AS $func$
BEGIN
  -- Synchroniser accompanied_by_count depuis accompanying_persons_count
  IF NEW.accompanying_persons_count IS NOT NULL THEN
    NEW.accompanied_by_count := NEW.accompanying_persons_count;
  ELSIF NEW.accompanied_by_count IS NOT NULL THEN
    NEW.accompanying_persons_count := NEW.accompanied_by_count;
  END IF;
  RETURN NEW;
END;
$func$ LANGUAGE plpgsql;

-- Créer le trigger pour synchroniser accompanied_by_count
DROP TRIGGER IF EXISTS sync_accompanied_count ON audience_requests;
CREATE TRIGGER sync_accompanied_count
  BEFORE INSERT OR UPDATE ON audience_requests
  FOR EACH ROW
  EXECUTE FUNCTION sync_accompanied_count();

-- Créer la fonction de synchronisation pour accompanied_by_names
CREATE OR REPLACE FUNCTION sync_accompanied_names()
RETURNS TRIGGER AS $func$
BEGIN
  -- Synchroniser accompanied_by_names depuis accompanying_persons_names (array vers texte)
  IF NEW.accompanying_persons_names IS NOT NULL AND array_length(NEW.accompanying_persons_names, 1) > 0 THEN
    NEW.accompanied_by_names := array_to_string(NEW.accompanying_persons_names, ', ');
  ELSIF NEW.accompanied_by_names IS NOT NULL AND NEW.accompanied_by_names != '' THEN
    -- Synchroniser accompanying_persons_names depuis accompanied_by_names (texte vers array)
    NEW.accompanying_persons_names := string_to_array(NEW.accompanied_by_names, ', ');
  END IF;
  RETURN NEW;
END;
$func$ LANGUAGE plpgsql;

-- Créer le trigger pour synchroniser accompanied_by_names
DROP TRIGGER IF EXISTS sync_accompanied_names ON audience_requests;
CREATE TRIGGER sync_accompanied_names
  BEFORE INSERT OR UPDATE ON audience_requests
  FOR EACH ROW
  EXECUTE FUNCTION sync_accompanied_names();

