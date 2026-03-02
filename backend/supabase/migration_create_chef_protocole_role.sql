-- ============================================
-- Migration: Créer le rôle Chef de Protocole
-- ============================================
-- Description: Crée le rôle "chef_protocole" et assigne ce rôle à protocole001@gouv.cd
--              avec les permissions appropriées pour gérer les visiteurs et audiences
-- Date: 2025-01-XX
-- ============================================

-- ============================================
-- 1. CRÉER LE RÔLE CHEF DE PROTOCOLE
-- ============================================

INSERT INTO roles (code, name, description, permissions, is_active) VALUES
  (
    'chef_protocole',
    'Chef de Protocole',
    'Chef du service protocole avec accès complet aux visiteurs et audiences, y compris l''historique jusqu''à 5 ans',
    '{
      "view_visitors": true,
      "view_visitors_history": true,
      "view_visitors_history_years": 5,
      "manage_visitors": true,
      "view_audiences": true,
      "view_audiences_history": true,
      "view_audiences_history_years": 5,
      "manage_audiences": true,
      "check_in_visitors": true,
      "check_out_visitors": true,
      "verify_audiences": true,
      "export_data": true,
      "view_statistics": true
    }'::jsonb,
    true
  )
ON CONFLICT (code) DO UPDATE
SET 
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  permissions = EXCLUDED.permissions,
  updated_at = now();

-- ============================================
-- 2. CRÉER OU METTRE À JOUR LE PROFIL
-- ============================================

-- D'abord, vérifier si l'utilisateur existe dans auth.users
DO $$
DECLARE
  v_user_id uuid;
  v_role_id uuid;
BEGIN
  -- Récupérer l'ID du rôle chef_protocole
  SELECT id INTO v_role_id FROM roles WHERE code = 'chef_protocole';
  
  -- Vérifier si l'utilisateur existe dans auth.users
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE email = 'protocole001@gouv.cd';
  
  IF v_user_id IS NULL THEN
    -- Si l'utilisateur n'existe pas, créer un message d'erreur
    RAISE NOTICE 'L''utilisateur protocole001@gouv.cd n''existe pas dans auth.users. Veuillez d''abord créer cet utilisateur via l''interface d''authentification.';
  ELSE
    -- Mettre à jour ou créer le profil
    INSERT INTO profiles (id, email, full_name, role, role_id, created_at, updated_at)
    VALUES (
      v_user_id,
      'protocole001@gouv.cd',
      'Chef de Protocole',
      'chef_protocole',
      v_role_id,
      now(),
      now()
    )
    ON CONFLICT (id) DO UPDATE
    SET 
      email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
      role = EXCLUDED.role,
      role_id = EXCLUDED.role_id,
      updated_at = now();
    
    RAISE NOTICE 'Profil créé/mis à jour pour protocole001@gouv.cd avec le rôle chef_protocole';
  END IF;
END $$;

-- ============================================
-- 3. POLITIQUES RLS POUR LE CHEF DE PROTOCOLE
-- ============================================

-- VISITORS: Le chef de protocole peut voir tous les visiteurs (y compris historique)
DROP POLICY IF EXISTS "Chef protocole can view all visitors" ON visitors;
CREATE POLICY "Chef protocole can view all visitors" ON visitors
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_protocole'
    )
  );

-- VISITORS: Le chef de protocole peut modifier les visiteurs
DROP POLICY IF EXISTS "Chef protocole can update visitors" ON visitors;
CREATE POLICY "Chef protocole can update visitors" ON visitors
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_protocole'
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_protocole'
    )
  );

-- VISITORS: Le chef de protocole peut insérer des visiteurs
DROP POLICY IF EXISTS "Chef protocole can insert visitors" ON visitors;
CREATE POLICY "Chef protocole can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_protocole'
    )
  );

-- AUDIENCE_REQUESTS: Le chef de protocole peut voir toutes les audiences (y compris historique)
DROP POLICY IF EXISTS "Chef protocole can view all audiences" ON audience_requests;
CREATE POLICY "Chef protocole can view all audiences" ON audience_requests
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_protocole'
    )
  );

-- AUDIENCE_REQUESTS: Le chef de protocole peut modifier les audiences
DROP POLICY IF EXISTS "Chef protocole can update audiences" ON audience_requests;
CREATE POLICY "Chef protocole can update audiences" ON audience_requests
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_protocole'
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_protocole'
    )
  );

-- ============================================
-- 4. VÉRIFICATION
-- ============================================

-- Vérifier que le rôle a été créé
SELECT code, name, description, is_active 
FROM roles 
WHERE code = 'chef_protocole';

-- Vérifier que le profil a été créé/mis à jour
SELECT p.id, p.email, p.full_name, p.role, r.name as role_name
FROM profiles p
LEFT JOIN roles r ON p.role_id = r.id
WHERE p.email = 'protocole001@gouv.cd';

-- ============================================
-- 5. NOTES
-- ============================================
-- Si l'utilisateur protocole001@gouv.cd n'existe pas encore dans auth.users,
-- vous devez d'abord le créer via l'interface d'authentification Supabase
-- ou utiliser la fonction auth.users.create() via l'API Supabase.
--
-- Pour créer l'utilisateur via SQL (nécessite les privilèges appropriés) :
-- INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
-- VALUES (
--   uuid_generate_v4(),
--   'protocole001@gouv.cd',
--   crypt('Gouv@2026', gen_salt('bf')),
--   now(),
--   now(),
--   now()
-- );
-- 
-- Note: Il est recommandé d'utiliser l'interface Supabase ou l'API pour créer les utilisateurs.

