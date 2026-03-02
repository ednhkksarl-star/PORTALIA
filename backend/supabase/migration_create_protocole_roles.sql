-- ============================================
-- Migration: Créer les rôles Protocole Orientation et Réception Centrale
-- ============================================
-- Description: Crée deux rôles distincts pour les agents de protocole
--              avec des niveaux d'accès différents selon leur fonction
-- Date: 2025-01-XX
-- ============================================

-- ============================================
-- 0. COLONNES AUDIENCE_REQUESTS POUR LE WORKFLOW PROTOCOLE (nécessaires aux politiques RLS ci-dessous)
-- ============================================
ALTER TABLE audience_requests
ADD COLUMN IF NOT EXISTS reception_checked_in_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS reception_checked_in_by uuid REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS orientation_checked_in_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS orientation_checked_in_by uuid REFERENCES profiles(id);

CREATE INDEX IF NOT EXISTS idx_audience_reception_checked
ON audience_requests(reception_checked_in_at)
WHERE reception_checked_in_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_audience_orientation_checked
ON audience_requests(orientation_checked_in_at)
WHERE orientation_checked_in_at IS NOT NULL;

-- ============================================
-- 1. CRÉER LES RÔLES PROTOCOLE
-- ============================================

-- Rôle: Protocole Orientation
INSERT INTO roles (code, name, description, permissions, is_active) VALUES
  (
    'protocole_orientation',
    'Protocole Orientation',
    'Agent de protocole chargé de l''orientation des visiteurs et de la gestion des audiences',
    '{
      "view_visitors": true,
      "view_visitors_own": true,
      "manage_visitors": true,
      "view_audiences": true,
      "view_audiences_own": true,
      "manage_audiences": true,
      "check_in_visitors": true,
      "check_out_visitors": true,
      "verify_audiences": true,
      "view_statistics": true,
      "level": "orientation"
    }'::jsonb,
    true
  )
ON CONFLICT (code) DO UPDATE
SET 
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  permissions = EXCLUDED.permissions,
  updated_at = now();

-- Rôle: Réception Centrale
INSERT INTO roles (code, name, description, permissions, is_active) VALUES
  (
    'reception_centrale',
    'Réception Centrale',
    'Agent de réception centrale chargé de l''accueil et de l''enregistrement des visiteurs',
    '{
      "view_visitors": true,
      "view_visitors_own": true,
      "manage_visitors": true,
      "view_audiences": true,
      "view_audiences_own": true,
      "check_in_visitors": true,
      "check_out_visitors": true,
      "verify_audiences": true,
      "view_statistics": true,
      "level": "reception"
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
-- 2. CRÉER OU METTRE À JOUR LES PROFILS
-- ============================================

-- Profil: protocole01@gouv.cd = Protocole Orientation
DO $$
DECLARE
  v_user_id uuid;
  v_role_id uuid;
BEGIN
  -- Récupérer l'ID du rôle protocole_orientation
  SELECT id INTO v_role_id FROM roles WHERE code = 'protocole_orientation';
  
  -- Vérifier si l'utilisateur existe dans auth.users
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE email = 'protocole01@gouv.cd';
  
  IF v_user_id IS NULL THEN
    RAISE NOTICE 'L''utilisateur protocole01@gouv.cd n''existe pas dans auth.users. Veuillez d''abord créer cet utilisateur via l''interface d''authentification.';
  ELSE
    -- Mettre à jour ou créer le profil
    INSERT INTO profiles (id, email, full_name, role, role_id, created_at, updated_at)
    VALUES (
      v_user_id,
      'protocole01@gouv.cd',
      'Protocole Orientation',
      'protocole_orientation',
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
    
    RAISE NOTICE 'Profil créé/mis à jour pour protocole01@gouv.cd avec le rôle protocole_orientation';
  END IF;
END $$;

-- Profil: protocole00@gouv.cd = Réception Centrale
DO $$
DECLARE
  v_user_id uuid;
  v_role_id uuid;
BEGIN
  -- Récupérer l'ID du rôle reception_centrale
  SELECT id INTO v_role_id FROM roles WHERE code = 'reception_centrale';
  
  -- Vérifier si l'utilisateur existe dans auth.users
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE email = 'protocole00@gouv.cd';
  
  IF v_user_id IS NULL THEN
    RAISE NOTICE 'L''utilisateur protocole00@gouv.cd n''existe pas dans auth.users. Veuillez d''abord créer cet utilisateur via l''interface d''authentification.';
  ELSE
    -- Mettre à jour ou créer le profil
    INSERT INTO profiles (id, email, full_name, role, role_id, created_at, updated_at)
    VALUES (
      v_user_id,
      'protocole00@gouv.cd',
      'Réception Centrale',
      'reception_centrale',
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
    
    RAISE NOTICE 'Profil créé/mis à jour pour protocole00@gouv.cd avec le rôle reception_centrale';
  END IF;
END $$;

-- ============================================
-- 3. POLITIQUES RLS POUR PROTOCOLE ORIENTATION
-- ============================================

-- VISITORS: Protocole Orientation peut voir les visiteurs liés aux audiences qu'il gère
-- (visiteurs validés à la réception et transférés à l'orientation)
DROP POLICY IF EXISTS "Protocole orientation can view assigned visitors" ON visitors;
CREATE POLICY "Protocole orientation can view assigned visitors" ON visitors
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      -- Peut voir les visiteurs qu'il a créés
      created_by = auth.uid() OR
      -- Peut voir les visiteurs liés aux audiences validées à la réception
      EXISTS (
        SELECT 1 FROM audience_requests ar
        WHERE ar.id = visitors.audience_request_id
        AND ar.reception_checked_in_at IS NOT NULL
        AND ar.status IN ('confirmed', 'checked_in', 'completed')
      ) OR
      -- Peut voir tous les visiteurs présents aujourd'hui qui ont été validés à la réception
      (
        status = 'present' 
        AND DATE(check_in_time) = CURRENT_DATE
        AND EXISTS (
          SELECT 1 FROM audience_requests ar
          WHERE ar.id = visitors.audience_request_id
          AND ar.reception_checked_in_at IS NOT NULL
        )
      )
    ) AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'protocole_orientation'
    )
  );

-- VISITORS: Protocole Orientation peut modifier les visiteurs qu'il gère
DROP POLICY IF EXISTS "Protocole orientation can update assigned visitors" ON visitors;
CREATE POLICY "Protocole orientation can update assigned visitors" ON visitors
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    (
      created_by = auth.uid() OR
      status = 'present' OR
      EXISTS (
        SELECT 1 FROM audience_requests ar
        WHERE ar.id = visitors.audience_request_id
        AND ar.status IN ('confirmed', 'checked_in')
      )
    ) AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'protocole_orientation'
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'protocole_orientation'
    )
  );

-- VISITORS: Protocole Orientation peut créer des visiteurs
DROP POLICY IF EXISTS "Protocole orientation can insert visitors" ON visitors;
CREATE POLICY "Protocole orientation can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'protocole_orientation'
    )
  );

-- AUDIENCE_REQUESTS: Protocole Orientation peut voir les audiences validées à la réception
-- (workflow: Réception valide d'abord, puis Orientation prend le relais)
DROP POLICY IF EXISTS "Protocole orientation can view active audiences" ON audience_requests;
CREATE POLICY "Protocole orientation can view active audiences" ON audience_requests
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    status IN ('confirmed', 'checked_in', 'completed') AND
    -- Ne voir que les audiences validées à la réception centrale
    reception_checked_in_at IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'protocole_orientation'
    )
  );

-- AUDIENCE_REQUESTS: Protocole Orientation peut modifier les audiences validées à la réception
DROP POLICY IF EXISTS "Protocole orientation can update active audiences" ON audience_requests;
CREATE POLICY "Protocole orientation can update active audiences" ON audience_requests
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    status IN ('confirmed', 'checked_in') AND
    -- Ne modifier que les audiences validées à la réception centrale
    reception_checked_in_at IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'protocole_orientation'
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'protocole_orientation'
    )
  );

-- ============================================
-- 4. POLITIQUES RLS POUR RÉCEPTION CENTRALE
-- ============================================

-- VISITORS: Réception Centrale peut voir tous les visiteurs (accès plus large)
DROP POLICY IF EXISTS "Reception centrale can view all visitors" ON visitors;
CREATE POLICY "Reception centrale can view all visitors" ON visitors
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'reception_centrale'
    )
  );

-- VISITORS: Réception Centrale peut modifier tous les visiteurs
DROP POLICY IF EXISTS "Reception centrale can update all visitors" ON visitors;
CREATE POLICY "Reception centrale can update all visitors" ON visitors
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'reception_centrale'
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'reception_centrale'
    )
  );

-- VISITORS: Réception Centrale peut créer des visiteurs
DROP POLICY IF EXISTS "Reception centrale can insert visitors" ON visitors;
CREATE POLICY "Reception centrale can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'reception_centrale'
    )
  );

-- AUDIENCE_REQUESTS: Réception Centrale peut voir toutes les audiences
DROP POLICY IF EXISTS "Reception centrale can view all audiences" ON audience_requests;
CREATE POLICY "Reception centrale can view all audiences" ON audience_requests
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'reception_centrale'
    )
  );

-- AUDIENCE_REQUESTS: Réception Centrale peut modifier les audiences (check-in, etc.)
DROP POLICY IF EXISTS "Reception centrale can update audiences" ON audience_requests;
CREATE POLICY "Reception centrale can update audiences" ON audience_requests
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'reception_centrale'
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'reception_centrale'
    )
  );

-- ============================================
-- 5. VÉRIFICATION
-- ============================================

-- Vérifier que les rôles ont été créés
SELECT code, name, description, is_active 
FROM roles 
WHERE code IN ('protocole_orientation', 'reception_centrale')
ORDER BY code;

-- Vérifier que les profils ont été créés/mis à jour
SELECT p.id, p.email, p.full_name, p.role, r.name as role_name
FROM profiles p
LEFT JOIN roles r ON p.role_id = r.id
WHERE p.email IN ('protocole01@gouv.cd', 'protocole00@gouv.cd')
ORDER BY p.email;

-- ============================================
-- 6. NOTES
-- ============================================
-- Différences entre les deux rôles :
--
-- RÉCEPTION CENTRALE (protocole00@gouv.cd):
-- - Voit TOUS les visiteurs (accès large pour la réception)
-- - Voit TOUTES les audiences (accès complet)
-- - Valide les visiteurs à leur arrivée (reception_checked_in_at)
-- - Premier niveau du workflow protocole
-- - Accès étendu pour gérer l'accueil central
--
-- PROTOCOLE ORIENTATION (protocole01@gouv.cd):
-- - Voit uniquement les visiteurs validés par la réception centrale
-- - Voit uniquement les audiences validées à la réception (reception_checked_in_at IS NOT NULL)
-- - Prend le relais après la validation de la réception
-- - Oriente les visiteurs vers les services appropriés
-- - Deuxième niveau du workflow protocole
-- - Accès limité aux données validées par la réception
--
-- Si les utilisateurs n'existent pas encore dans auth.users,
-- vous devez d'abord les créer via l'interface d'authentification Supabase
-- ou utiliser la fonction auth.users.create() via l'API Supabase.

