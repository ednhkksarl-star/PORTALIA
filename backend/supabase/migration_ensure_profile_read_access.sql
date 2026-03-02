-- ============================================
-- Migration: Garantir l'accès en lecture au profil
-- ============================================
-- Description: S'assurer qu'un utilisateur authentifié peut toujours lire son propre profil
--              même si d'autres politiques RLS échouent
-- Date: 2025-01-XX
-- ============================================

-- Supprimer les politiques qui pourraient bloquer la lecture du propre profil
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;

-- Recréer la politique la plus simple possible pour garantir l'accès
-- Cette politique doit être la première à être évaluée
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT 
  USING (auth.uid() = id);

-- S'assurer que RLS est activé
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- NOTES
-- ============================================
-- Cette politique garantit qu'un utilisateur authentifié peut toujours
-- lire son propre profil, ce qui est essentiel pour le fonctionnement
-- de l'application. Les autres politiques (admins, chefs, etc.) sont
-- évaluées en plus de celle-ci.

