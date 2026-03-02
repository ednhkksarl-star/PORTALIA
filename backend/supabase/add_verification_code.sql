-- Migration: Ajout du code de vérification
-- Description: Ajoute verification_code comme colonne unique pour vérification des audiences
-- Utilise DO $$ pour éviter les erreurs si la colonne existe déjà

DO $$ 
BEGIN
  -- Ajouter verification_code si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'audience_requests' 
    AND column_name = 'verification_code'
  ) THEN
    ALTER TABLE audience_requests 
    ADD COLUMN verification_code TEXT;
    
    COMMENT ON COLUMN audience_requests.verification_code IS 
      'Code unique à 5 caractères alphanumériques pour vérification (remplace QR code)';
  END IF;

  -- Créer l'index pour recherche rapide si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_indexes 
    WHERE tablename = 'audience_requests' 
    AND indexname = 'idx_audience_requests_verification_code'
  ) THEN
    CREATE INDEX idx_audience_requests_verification_code 
    ON audience_requests(verification_code) 
    WHERE verification_code IS NOT NULL;
  END IF;

  -- Créer la contrainte unique si elle n'existe pas
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_indexes 
    WHERE tablename = 'audience_requests' 
    AND indexname = 'idx_audience_requests_verification_code_unique'
  ) THEN
    CREATE UNIQUE INDEX idx_audience_requests_verification_code_unique 
    ON audience_requests(verification_code) 
    WHERE verification_code IS NOT NULL;
  END IF;

  -- Créer ou remplacer la fonction de génération de code (délimiteur $func$)
  CREATE OR REPLACE FUNCTION generate_verification_code()
  RETURNS TEXT AS $func$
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
  $func$ LANGUAGE plpgsql;
END $$;

