-- ============================================
-- Migration: Ajouter l'assistant VPM aux permissions Storage
-- Date: 2025-01-XX
-- Description: Ajoute l'assistant VPM aux politiques RLS du Storage identity-documents
-- ============================================

-- Note: Cette migration met à jour les politiques existantes en ajoutant 'assistant_vpm'
-- et les variantes (LIKE '%assistant%' OR LIKE '%vpm%' OR email = 'assvpm@gouv.cd')

-- Supprimer les politiques existantes pour les recréer avec l'assistant VPM
DROP POLICY IF EXISTS "Authorized roles can view identity documents storage" ON storage.objects;
DROP POLICY IF EXISTS "Authorized roles can upload identity documents storage" ON storage.objects;
DROP POLICY IF EXISTS "Authorized roles can update identity documents storage" ON storage.objects;

-- 1. POLITIQUE DE LECTURE (SELECT) - Avec assistant VPM
CREATE POLICY "Authorized roles can view identity documents storage" 
ON storage.objects 
FOR SELECT
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND (
      profiles.role IN (
        'admin_national',
        'admin_provincial',
        'admin_district',
        'agent_accueil',
        'chef_service',
        'chef_protocole',
        'protocole_orientation',
        'reception_centrale',
        'securite',
        'assistant_vpm'
      )
      OR profiles.role LIKE '%assistant%'
      OR profiles.role LIKE '%vpm%'
      OR profiles.email = 'assvpm@gouv.cd'
    )
  )
);

-- 2. POLITIQUE D'UPLOAD (INSERT) - Avec assistant VPM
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
    AND (
      profiles.role IN (
        'admin_national',
        'admin_provincial',
        'admin_district',
        'agent_accueil',
        'chef_service',
        'chef_protocole',
        'protocole_orientation',
        'reception_centrale',
        'securite',
        'assistant_vpm'
      )
      OR profiles.role LIKE '%assistant%'
      OR profiles.role LIKE '%vpm%'
      OR profiles.email = 'assvpm@gouv.cd'
    )
  )
);

-- 3. POLITIQUE DE MISE À JOUR (UPDATE) - Avec assistant VPM
CREATE POLICY "Authorized roles can update identity documents storage" 
ON storage.objects 
FOR UPDATE
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND (
      profiles.role IN (
        'admin_national',
        'admin_provincial',
        'admin_district',
        'agent_accueil',
        'chef_service',
        'chef_protocole',
        'protocole_orientation',
        'reception_centrale',
        'securite',
        'assistant_vpm'
      )
      OR profiles.role LIKE '%assistant%'
      OR profiles.role LIKE '%vpm%'
      OR profiles.email = 'assvpm@gouv.cd'
    )
  )
)
WITH CHECK (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND (
      profiles.role IN (
        'admin_national',
        'admin_provincial',
        'admin_district',
        'agent_accueil',
        'chef_service',
        'chef_protocole',
        'protocole_orientation',
        'reception_centrale',
        'securite',
        'assistant_vpm'
      )
      OR profiles.role LIKE '%assistant%'
      OR profiles.role LIKE '%vpm%'
      OR profiles.email = 'assvpm@gouv.cd'
    )
  )
);

-- Vérification
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'objects'
  AND policyname LIKE '%identity documents%'
ORDER BY policyname;

-- Message de confirmation
DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Assistant VPM ajouté aux permissions Storage identity-documents';
END $$;

