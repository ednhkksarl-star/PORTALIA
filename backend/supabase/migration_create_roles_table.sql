-- ============================================
-- Migration: Créer la table roles pour CRUD
-- ============================================
-- Description: Crée une table roles pour permettre la gestion dynamique des rôles
--              et modifie la table profiles pour référencer cette table
-- ============================================

-- ============================================
-- 1. CRÉER LA TABLE ROLES
-- ============================================

CREATE TABLE IF NOT EXISTS roles (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  code text NOT NULL UNIQUE, -- Code unique du rôle (ex: 'admin_national')
  name text NOT NULL, -- Nom affiché (ex: 'Administrateur National')
  description text, -- Description du rôle
  permissions jsonb DEFAULT '{}'::jsonb, -- Permissions du rôle (pour usage futur)
  is_active boolean DEFAULT true, -- Actif ou non
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- 2. INSÉRER LES RÔLES EXISTANTS
-- ============================================

INSERT INTO roles (code, name, description, is_active) VALUES
  ('admin_national', 'Administrateur National', 'Administrateur avec accès complet au système', true),
  ('admin_provincial', 'Administrateur Provincial', 'Administrateur avec accès provincial', true),
  ('chef_service', 'Chef de Service', 'Chef d''un service ou département', true),
  ('agent_accueil', 'Agent d''Accueil', 'Agent chargé de l''accueil des visiteurs', true),
  ('agent_courrier', 'Agent Courrier', 'Agent chargé de la gestion du courrier', true),
  ('securite', 'Sécurité', 'Agent de sécurité', true),
  ('dpo', 'Délégué à la Protection des Données', 'Responsable de la protection des données', true),
  ('auditeur', 'Auditeur', 'Auditeur interne', true)
ON CONFLICT (code) DO NOTHING;

-- ============================================
-- 3. MODIFIER LA TABLE PROFILES
-- ============================================
-- Note: On garde la colonne role pour la compatibilité, mais on peut aussi créer
-- une colonne role_id qui référence roles.id si nécessaire

-- Pour l'instant, on garde la structure actuelle avec la contrainte CHECK
-- mais on peut ajouter une colonne role_id optionnelle pour référence future

-- Option 1: Ajouter une colonne role_id (recommandé pour l'avenir)
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS role_id uuid REFERENCES roles(id);

-- Option 2: Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- ============================================
-- 4. MIGRER LES DONNÉES EXISTANTES
-- ============================================
-- Mettre à jour role_id pour les profils existants

UPDATE profiles p
SET role_id = r.id
FROM roles r
WHERE p.role = r.code
AND p.role_id IS NULL;

-- ============================================
-- 5. POLITIQUES RLS POUR LA TABLE ROLES
-- ============================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

-- SELECT: Tous les utilisateurs authentifiés peuvent voir les rôles actifs
CREATE POLICY "Authenticated users can view active roles" ON roles
  FOR SELECT 
  USING (auth.role() = 'authenticated' AND is_active = true);

-- SELECT: Les admins peuvent voir tous les rôles (actifs et inactifs)
CREATE POLICY "Admins can view all roles" ON roles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- INSERT: Seuls les admins peuvent créer des rôles
CREATE POLICY "Admins can insert roles" ON roles
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- UPDATE: Seuls les admins peuvent modifier les rôles
CREATE POLICY "Admins can update roles" ON roles
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- DELETE: Seuls les admins peuvent supprimer les rôles (soft delete recommandé)
CREATE POLICY "Admins can delete roles" ON roles
  FOR DELETE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- ============================================
-- 6. TRIGGER POUR METTRE À JOUR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_roles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_roles_updated_at ON roles;
CREATE TRIGGER trigger_update_roles_updated_at
  BEFORE UPDATE ON roles
  FOR EACH ROW
  EXECUTE FUNCTION update_roles_updated_at();

-- ============================================
-- 7. VÉRIFICATION
-- ============================================

-- Vérifier que les rôles ont été créés
SELECT code, name, is_active FROM roles ORDER BY code;

-- Vérifier que les profils ont été mis à jour
SELECT COUNT(*) as total_profiles, 
       COUNT(role_id) as profiles_with_role_id,
       COUNT(*) - COUNT(role_id) as profiles_without_role_id
FROM profiles;

