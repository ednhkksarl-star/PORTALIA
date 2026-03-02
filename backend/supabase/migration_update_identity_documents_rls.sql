-- ============================================
-- Migration: Mise à jour des politiques RLS pour identity_documents
-- Date: 2025-01-XX
-- Description: Étend les permissions pour inclure les rôles protocole et autres rôles autorisés
-- ============================================

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Agents accueil can view identity documents" ON identity_documents;
DROP POLICY IF EXISTS "Agents accueil can insert identity documents" ON identity_documents;
DROP POLICY IF EXISTS "Agents accueil can update identity documents" ON identity_documents;
DROP POLICY IF EXISTS "Admins can delete identity documents" ON identity_documents;

-- Supprimer les nouvelles politiques si elles existent déjà (au cas où la migration a été partiellement exécutée)
DROP POLICY IF EXISTS "Authorized roles can view identity documents" ON identity_documents;
DROP POLICY IF EXISTS "Authorized roles can insert identity documents" ON identity_documents;
DROP POLICY IF EXISTS "Authorized roles can update identity documents" ON identity_documents;

-- ============================================
-- NOUVELLES POLITIQUES RLS
-- ============================================

-- 1. POLITIQUE DE LECTURE (SELECT)
-- Les utilisateurs avec les rôles suivants peuvent voir les documents d'identité :
-- - Admins (tous niveaux)
-- - Agents d'accueil
-- - Chef de service
-- - Chef de protocole
-- - Protocole orientation
-- - Réception centrale
-- - Sécurité
CREATE POLICY "Authorized roles can view identity documents" ON identity_documents
  FOR SELECT
  USING (
    EXISTS (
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

-- 2. POLITIQUE D'INSERTION (INSERT)
-- Les utilisateurs avec les rôles suivants peuvent insérer des documents d'identité :
-- - Admins (tous niveaux)
-- - Agents d'accueil
-- - Chef de service
-- - Chef de protocole
-- - Protocole orientation
-- - Réception centrale
-- - Sécurité
CREATE POLICY "Authorized roles can insert identity documents" ON identity_documents
  FOR INSERT
  WITH CHECK (
    EXISTS (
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
-- Les utilisateurs avec les rôles suivants peuvent mettre à jour les documents d'identité :
-- - Admins (tous niveaux)
-- - Agents d'accueil
-- - Chef de service
-- - Chef de protocole
-- - Protocole orientation
-- - Réception centrale
-- - Sécurité
CREATE POLICY "Authorized roles can update identity documents" ON identity_documents
  FOR UPDATE
  USING (
    EXISTS (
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

-- 4. POLITIQUE DE SUPPRESSION (DELETE)
-- Seuls les admins peuvent supprimer les documents d'identité
CREATE POLICY "Admins can delete identity documents" ON identity_documents
  FOR DELETE
  USING (
    EXISTS (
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
COMMENT ON POLICY "Authorized roles can view identity documents" ON identity_documents IS 
  'Permet aux rôles autorisés (admins, agents d''accueil, protocole, sécurité) de voir les documents d''identité';

COMMENT ON POLICY "Authorized roles can insert identity documents" ON identity_documents IS 
  'Permet aux rôles autorisés (admins, agents d''accueil, protocole, sécurité) d''insérer des documents d''identité';

COMMENT ON POLICY "Authorized roles can update identity documents" ON identity_documents IS 
  'Permet aux rôles autorisés (admins, agents d''accueil, protocole, sécurité) de mettre à jour les documents d''identité';

COMMENT ON POLICY "Admins can delete identity documents" ON identity_documents IS 
  'Seuls les administrateurs peuvent supprimer les documents d''identité';

