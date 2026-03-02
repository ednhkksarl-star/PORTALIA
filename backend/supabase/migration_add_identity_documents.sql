-- ============================================
-- Migration: Ajout du système de gestion des pièces d'identité
-- Date: 2025-01-XX
-- Description: Permet le scan, capture et upload des pièces d'identité des visiteurs
-- ============================================

-- Table pour stocker les pièces d'identité
CREATE TABLE IF NOT EXISTS identity_documents (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Lien avec le visiteur
  visitor_id uuid REFERENCES visitors(id) ON DELETE CASCADE,
  
  -- Type de document
  document_type text NOT NULL CHECK (document_type IN ('CNI', 'Passport', 'Permis', 'Carte_Electeur', 'Autre')),
  
  -- Numéro du document (pour recherche)
  document_number text,
  
  -- Informations du document
  full_name text, -- Nom complet extrait du document
  date_of_birth date,
  place_of_birth text,
  nationality text,
  issue_date date,
  expiry_date date,
  issuing_authority text,
  
  -- Fichiers (stockés dans Supabase Storage)
  front_image_url text, -- URL de l'image recto
  back_image_url text, -- URL de l'image verso (si applicable)
  
  -- Métadonnées du scan
  scan_method text CHECK (scan_method IN ('camera', 'upload', 'manual')), -- Méthode de capture
  scan_quality text CHECK (scan_quality IN ('high', 'medium', 'low')), -- Qualité du scan
  file_size_bytes integer, -- Taille du fichier
  mime_type text, -- Type MIME (image/jpeg, image/png, etc.)
  
  -- OCR et extraction de données (optionnel, pour futur)
  ocr_data jsonb, -- Données extraites par OCR
  ocr_confidence numeric, -- Niveau de confiance de l'OCR (0-100)
  ocr_processed_at timestamp with time zone,
  
  -- Sécurité et accès
  is_verified boolean DEFAULT false, -- Document vérifié par un agent
  verified_by uuid REFERENCES profiles(id),
  verified_at timestamp with time zone,
  verification_notes text,
  
  -- Métadonnées
  uploaded_by uuid REFERENCES profiles(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index pour améliorer les performances de recherche
CREATE INDEX IF NOT EXISTS idx_identity_documents_visitor ON identity_documents(visitor_id);
CREATE INDEX IF NOT EXISTS idx_identity_documents_number ON identity_documents(document_number);
CREATE INDEX IF NOT EXISTS idx_identity_documents_type ON identity_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_identity_documents_full_name ON identity_documents(full_name);
CREATE INDEX IF NOT EXISTS idx_identity_documents_verified ON identity_documents(is_verified);

-- Trigger pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_identity_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_identity_documents_updated_at
  BEFORE UPDATE ON identity_documents
  FOR EACH ROW
  EXECUTE FUNCTION update_identity_documents_updated_at();

-- RLS Policies pour identity_documents
ALTER TABLE identity_documents ENABLE ROW LEVEL SECURITY;

-- Les agents d'accueil peuvent voir tous les documents
CREATE POLICY "Agents accueil can view identity documents" ON identity_documents
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service', 'securite')
    )
  );

-- Les agents d'accueil peuvent insérer des documents
CREATE POLICY "Agents accueil can insert identity documents" ON identity_documents
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
    )
  );

-- Les agents d'accueil peuvent mettre à jour les documents
CREATE POLICY "Agents accueil can update identity documents" ON identity_documents
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
    )
  );

-- Les admins peuvent supprimer les documents
CREATE POLICY "Admins can delete identity documents" ON identity_documents
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('admin_national', 'admin_provincial')
    )
  );

-- Commentaires pour la documentation
COMMENT ON TABLE identity_documents IS 'Stockage des pièces d''identité scannées/capturées des visiteurs';
COMMENT ON COLUMN identity_documents.scan_method IS 'Méthode de capture: camera (photo directe), upload (fichier), manual (saisie manuelle)';
COMMENT ON COLUMN identity_documents.ocr_data IS 'Données extraites par OCR en format JSON (pour futur développement)';

