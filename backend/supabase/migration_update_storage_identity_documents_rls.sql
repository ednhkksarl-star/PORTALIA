-- ============================================
-- Migration: Mise à jour des politiques RLS pour le Storage identity-documents
-- Date: 2025-01-XX
-- Description: Étend les permissions pour inclure les rôles protocole et autres rôles autorisés
-- 
-- IMPORTANT: Cette migration doit être exécutée par un utilisateur avec les privilèges administrateur
-- ou via l'interface Supabase Dashboard (Storage > Policies)
-- ============================================

-- Fonction helper pour créer les politiques avec les bons privilèges
CREATE OR REPLACE FUNCTION create_storage_policies_for_identity_documents()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Supprimer les anciennes politiques Storage si elles existent
  DROP POLICY IF EXISTS "Users can view identity documents from their visitors" ON storage.objects;
  DROP POLICY IF EXISTS "Authenticated users can upload identity documents" ON storage.objects;
  DROP POLICY IF EXISTS "Users can update their own identity documents" ON storage.objects;
  DROP POLICY IF EXISTS "Users can delete their own identity documents" ON storage.objects;
  DROP POLICY IF EXISTS "Authenticated users can access identity-documents" ON storage.objects;

  -- Supprimer les nouvelles politiques si elles existent déjà (au cas où la migration a été partiellement exécutée)
  DROP POLICY IF EXISTS "Authorized roles can view identity documents storage" ON storage.objects;
  DROP POLICY IF EXISTS "Authorized roles can upload identity documents storage" ON storage.objects;
  DROP POLICY IF EXISTS "Authorized roles can update identity documents storage" ON storage.objects;
  DROP POLICY IF EXISTS "Admins can delete identity documents storage" ON storage.objects;

-- ============================================
-- NOUVELLES POLITIQUES RLS POUR STORAGE
-- ============================================

-- 1. POLITIQUE DE LECTURE (SELECT)
-- Les utilisateurs avec les rôles autorisés peuvent voir les documents d'identité
CREATE POLICY "Authorized roles can view identity documents storage" 
ON storage.objects 
FOR SELECT
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN (
      'admin_national',
      'admin_provincial',
      'admin_district',
      'agent_accueil',
      'chef_service',
      'chef_protocole',
      'protocole_orientation',
      'reception_centrale',
      'securite'
    )
  )
);

-- 2. POLITIQUE D'UPLOAD (INSERT)
-- Les utilisateurs avec les rôles autorisés peuvent uploader des documents d'identité
-- Le chemin doit suivre la structure: visitor_{visitor_id}/front/ ou visitor_{visitor_id}/back/
CREATE POLICY "Authorized roles can upload identity documents storage" 
ON storage.objects 
FOR INSERT
WITH CHECK (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND (
    -- Vérifier que le chemin contient un visitor_id valide
    (storage.foldername(name))[1] LIKE 'visitor_%'
    OR (storage.foldername(name))[2] LIKE 'visitor_%'
  )
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN (
      'admin_national',
      'admin_provincial',
      'admin_district',
      'agent_accueil',
      'chef_service',
      'chef_protocole',
      'protocole_orientation',
      'reception_centrale',
      'securite'
    )
  )
);

-- 3. POLITIQUE DE MISE À JOUR (UPDATE)
-- Les utilisateurs avec les rôles autorisés peuvent mettre à jour les documents qu'ils ont uploadés
CREATE POLICY "Authorized roles can update identity documents storage" 
ON storage.objects 
FOR UPDATE
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND (
    -- Le propriétaire du fichier peut le modifier
    owner = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN (
        'admin_national',
        'admin_provincial',
        'admin_district',
        'agent_accueil',
        'chef_service',
        'chef_protocole',
        'protocole_orientation',
        'reception_centrale',
        'securite'
      )
    )
  )
);

-- 4. POLITIQUE DE SUPPRESSION (DELETE)
-- Seuls les admins peuvent supprimer les documents d'identité
CREATE POLICY "Admins can delete identity documents storage" 
ON storage.objects 
FOR DELETE
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN (
      'admin_national',
      'admin_provincial',
      'admin_district'
    )
  )
);

-- ============================================
-- COMMENTAIRES
-- ============================================
COMMENT ON POLICY "Authorized roles can view identity documents storage" ON storage.objects IS 
  'Permet aux rôles autorisés (admins, agents d''accueil, protocole, sécurité) de voir les documents d''identité dans le Storage';

COMMENT ON POLICY "Authorized roles can upload identity documents storage" ON storage.objects IS 
  'Permet aux rôles autorisés (admins, agents d''accueil, protocole, sécurité) d''uploader des documents d''identité dans le Storage';

COMMENT ON POLICY "Authorized roles can update identity documents storage" ON storage.objects IS 
  'Permet aux rôles autorisés (admins, agents d''accueil, protocole, sécurité) de mettre à jour les documents d''identité dans le Storage';

COMMENT ON POLICY "Admins can delete identity documents storage" ON storage.objects IS 
  'Seuls les administrateurs peuvent supprimer les documents d''identité du Storage';

END;
$$;
