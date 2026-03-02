-- Migration: Ajout du système de code unique (5 caractères) pour remplacer le QR code
-- Description: 
--   1. Ajouter requester_title (Mr, Mme, Mlle)
--   2. Ajouter accompanying_persons_count et accompanying_persons_names
--   3. Ajouter verification_code (5 caractères) pour remplacer QR code
--   4. Commenter/désactiver les champs QR code (garder pour compatibilité)

-- 1. Ajouter requester_title
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS requester_title TEXT CHECK (requester_title IN ('Mr', 'Mme', 'Mlle'));

-- 2. Ajouter les champs pour personnes accompagnantes
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS accompanying_persons_count INTEGER DEFAULT 0 CHECK (accompanying_persons_count >= 0);

ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS accompanying_persons_names TEXT[] DEFAULT ARRAY[]::TEXT[];

-- 3. Ajouter verification_code (code unique à 5 caractères alphanumériques)
ALTER TABLE audience_requests 
ADD COLUMN IF NOT EXISTS verification_code TEXT;

-- Index pour recherche rapide par code
CREATE INDEX IF NOT EXISTS idx_audience_requests_verification_code 
ON audience_requests(verification_code) 
WHERE verification_code IS NOT NULL;

-- Contrainte unique pour le code de vérification
CREATE UNIQUE INDEX IF NOT EXISTS idx_audience_requests_verification_code_unique 
ON audience_requests(verification_code) 
WHERE verification_code IS NOT NULL;

-- Fonction pour générer un code unique à 5 caractères (alphanumérique)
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

-- Commentaires pour documentation
COMMENT ON COLUMN audience_requests.requester_title IS 'Titre du demandeur: Mr, Mme, ou Mlle';
COMMENT ON COLUMN audience_requests.accompanying_persons_count IS 'Nombre de personnes qui accompagneront le demandeur';
COMMENT ON COLUMN audience_requests.accompanying_persons_names IS 'Tableau des noms des personnes accompagnantes';
COMMENT ON COLUMN audience_requests.verification_code IS 'Code unique à 5 caractères alphanumériques pour vérification (remplace QR code)';

-- Note: Les champs qr_code_data et qr_code_image_url sont conservés pour compatibilité
-- mais ne seront plus utilisés. Le système utilisera désormais verification_code.

