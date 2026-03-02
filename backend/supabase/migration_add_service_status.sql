-- Migration: Ajouter les champs service_concerné et améliorer les statuts pour courriers et visiteurs
-- Date: 2025-01-XX
-- Description: Permettre la gestion des courriers et visiteurs par service avec statuts détaillés

-- ============================================
-- MAIL ENTRIES (Courriers)
-- ============================================

-- Ajouter le champ service_concerné (entity_id) pour les courriers
ALTER TABLE mail_entries 
ADD COLUMN IF NOT EXISTS service_concerné_id uuid REFERENCES entities(id);

-- Mettre à jour la contrainte de statut pour inclure les nouveaux statuts
ALTER TABLE mail_entries 
DROP CONSTRAINT IF EXISTS mail_entries_status_check;

ALTER TABLE mail_entries 
ADD CONSTRAINT mail_entries_status_check 
CHECK (status IN ('registered', 'assigned', 'in_progress', 'processed', 'rejected', 'closed'));

-- Ajouter un champ pour les notes/commentaires lors du traitement
ALTER TABLE mail_entries 
ADD COLUMN IF NOT EXISTS processing_notes text;

-- Ajouter un champ pour la date de traitement
ALTER TABLE mail_entries 
ADD COLUMN IF NOT EXISTS processed_at timestamp with time zone;

-- Ajouter un champ pour la date de rejet
ALTER TABLE mail_entries 
ADD COLUMN IF NOT EXISTS rejected_at timestamp with time zone;

-- ============================================
-- VISITORS (Visiteurs)
-- ============================================

-- Ajouter le champ service_concerné (entity_id) pour les visiteurs
ALTER TABLE visitors 
ADD COLUMN IF NOT EXISTS service_concerné_id uuid REFERENCES entities(id);

-- Mettre à jour la contrainte de statut pour inclure les nouveaux statuts
ALTER TABLE visitors 
DROP CONSTRAINT IF EXISTS visitors_status_check;

ALTER TABLE visitors 
ADD CONSTRAINT visitors_status_check 
CHECK (status IN ('expected', 'present', 'departed', 'in_progress', 'processed', 'rejected'));

-- Ajouter un champ pour les notes/commentaires lors du traitement
ALTER TABLE visitors 
ADD COLUMN IF NOT EXISTS processing_notes text;

-- Ajouter un champ pour la date de traitement
ALTER TABLE visitors 
ADD COLUMN IF NOT EXISTS processed_at timestamp with time zone;

-- Ajouter un champ pour la date de rejet
ALTER TABLE visitors 
ADD COLUMN IF NOT EXISTS rejected_at timestamp with time zone;

-- Ajouter un champ pour le service qui traite le visiteur
ALTER TABLE visitors 
ADD COLUMN IF NOT EXISTS processed_by uuid REFERENCES profiles(id);

-- ============================================
-- INDEXES pour améliorer les performances
-- ============================================

CREATE INDEX IF NOT EXISTS idx_mail_entries_service_concerné ON mail_entries(service_concerné_id);
CREATE INDEX IF NOT EXISTS idx_mail_entries_status ON mail_entries(status);
CREATE INDEX IF NOT EXISTS idx_mail_entries_assigned_to ON mail_entries(assigned_to);

CREATE INDEX IF NOT EXISTS idx_visitors_service_concerné ON visitors(service_concerné_id);
CREATE INDEX IF NOT EXISTS idx_visitors_status ON visitors(status);
CREATE INDEX IF NOT EXISTS idx_visitors_processed_by ON visitors(processed_by);

-- ============================================
-- RLS POLICIES pour la gestion par service
-- ============================================

-- Mail: Les utilisateurs peuvent voir les courriers assignés à leur service
DROP POLICY IF EXISTS "Users can view mail for their service" ON mail_entries;
CREATE POLICY "Users can view mail for their service" ON mail_entries
  FOR SELECT USING (
    auth.role() = 'authenticated' AND (
      -- Admin national peut tout voir
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      -- Sinon, voir seulement les courriers de leur service
      service_concerné_id IN (
        SELECT entity_id FROM profiles WHERE profiles.id = auth.uid()
      )
      OR
      -- Ou les courriers assignés à l'utilisateur
      assigned_to = auth.uid()
    )
  );

-- Mail: Les utilisateurs peuvent mettre à jour les courriers de leur service
DROP POLICY IF EXISTS "Users can update mail for their service" ON mail_entries;
CREATE POLICY "Users can update mail for their service" ON mail_entries
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND (
      -- Admin national peut tout modifier
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      -- Chef de service peut modifier les courriers de son service
      service_concerné_id IN (
        SELECT entity_id FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
      )
      OR
      -- Agent courrier peut modifier les courriers assignés
      assigned_to = auth.uid() AND EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'agent_courrier'
      )
    )
  );

-- Visitors: Les utilisateurs peuvent voir les visiteurs de leur service
DROP POLICY IF EXISTS "Users can view visitors for their service" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can view visitors" ON visitors;

-- Politique de base pour tous les utilisateurs authentifiés
CREATE POLICY "Authenticated users can view visitors" ON visitors
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Politique spécifique pour les admins et services
CREATE POLICY "Users can view visitors for their service" ON visitors
  FOR SELECT USING (
    auth.role() = 'authenticated' AND (
      -- Admin national peut tout voir
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      -- Sinon, voir seulement les visiteurs de leur service
      service_concerné_id IN (
        SELECT entity_id FROM profiles WHERE profiles.id = auth.uid()
      )
      OR
      -- Ou les visiteurs où l'utilisateur est l'hôte
      host_name IN (
        SELECT full_name FROM profiles WHERE profiles.id = auth.uid()
      )
    )
  );

-- Visitors: Les utilisateurs peuvent mettre à jour les visiteurs de leur service
DROP POLICY IF EXISTS "Users can update visitors for their service" ON visitors;
CREATE POLICY "Users can update visitors for their service" ON visitors
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND (
      -- Admin national peut tout modifier
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'admin_national'
      )
      OR
      -- Chef de service peut modifier les visiteurs de son service
      service_concerné_id IN (
        SELECT entity_id FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'chef_service'
      )
      OR
      -- Agent accueil peut modifier les visiteurs
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() 
        AND profiles.role = 'agent_accueil'
      )
    )
  );

