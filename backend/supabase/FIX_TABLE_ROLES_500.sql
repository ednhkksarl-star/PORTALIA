-- ============================================
-- FIX 500 sur GET /rest/v1/roles
-- ============================================
-- À exécuter dans Supabase SQL Editor (projet Portalia).
-- Crée la table roles si absente, insère les rôles, et autorise la lecture anon.
-- ============================================

-- 1. Créer la table roles si elle n'existe pas
CREATE TABLE IF NOT EXISTS roles (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  permissions jsonb DEFAULT '{}'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Insérer les rôles par défaut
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

-- 3. Activer RLS
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

-- 4. Supprimer l'ancienne politique anon si elle existe (éviter doublon)
DROP POLICY IF EXISTS "Allow anon to view active roles" ON roles;

-- 5. Une seule politique SELECT simple pour anon + authenticated (évite 500)
CREATE POLICY "Allow anon to view active roles" ON roles
  FOR SELECT
  USING (is_active = true);

-- 6. Politiques pour les utilisateurs authentifiés (admins) - optionnel, pour édition
DROP POLICY IF EXISTS "Authenticated users can view active roles" ON roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON roles;

CREATE POLICY "Authenticated users can view active roles" ON roles
  FOR SELECT
  USING (auth.role() = 'authenticated' AND is_active = true);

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

-- Vérification
SELECT id, code, name, is_active FROM roles ORDER BY name;
