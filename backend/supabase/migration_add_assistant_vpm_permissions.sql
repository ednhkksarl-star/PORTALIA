-- ============================================
-- Migration: Permissions pour Assistant VPM
-- Date: 2025-01-XX
-- Description: Ajoute les permissions RLS pour l'assistant VPM (assvpm@gouv.cd)
--              pour voir les visiteurs, audiences et accéder à l'historique
-- ============================================

-- ============================================
-- 1. VÉRIFIER LE RÔLE DE L'ASSISTANT VPM
-- ============================================

-- Afficher le rôle actuel de l'utilisateur assvpm@gouv.cd
SELECT 
  p.id,
  p.email,
  p.role,
  p.full_name
FROM profiles p
WHERE p.email = 'assvpm@gouv.cd';

-- ============================================
-- 2. AJOUTER LES PERMISSIONS RLS POUR VISITORS
-- ============================================

-- VISITORS: Assistant VPM peut voir tous les visiteurs
DROP POLICY IF EXISTS "Assistant VPM can view all visitors" ON visitors;
CREATE POLICY "Assistant VPM can view all visitors" ON visitors
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        -- Si le rôle est 'assistant_vpm' ou contient 'assistant'
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        -- Ou si l'email correspond
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- VISITORS: Assistant VPM peut modifier les visiteurs
DROP POLICY IF EXISTS "Assistant VPM can update visitors" ON visitors;
CREATE POLICY "Assistant VPM can update visitors" ON visitors
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- ============================================
-- 3. AJOUTER LES PERMISSIONS RLS POUR AUDIENCE_REQUESTS
-- ============================================

-- AUDIENCE_REQUESTS: Assistant VPM peut voir toutes les audiences
DROP POLICY IF EXISTS "Assistant VPM can view all audiences" ON audience_requests;
CREATE POLICY "Assistant VPM can view all audiences" ON audience_requests
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- AUDIENCE_REQUESTS: Assistant VPM peut modifier les audiences
DROP POLICY IF EXISTS "Assistant VPM can update audiences" ON audience_requests;
CREATE POLICY "Assistant VPM can update audiences" ON audience_requests
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND (
        p.role = 'assistant_vpm'
        OR p.role LIKE '%assistant%'
        OR p.role LIKE '%vpm%'
        OR p.email = 'assvpm@gouv.cd'
      )
    )
  );

-- ============================================
-- 4. VÉRIFICATION
-- ============================================

-- Vérifier que les politiques ont été créées
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE policyname LIKE '%Assistant VPM%'
ORDER BY tablename, policyname;

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE 'Migration terminée: Permissions RLS ajoutées pour l''assistant VPM';
  RAISE NOTICE 'L''assistant VPM peut maintenant voir et modifier les visiteurs et audiences';
END $$;

