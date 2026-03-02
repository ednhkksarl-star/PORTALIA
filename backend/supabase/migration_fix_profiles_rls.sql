-- ============================================
-- Migration: Fix RLS Policies for profiles table
-- Date: 2025-01-XX
-- Description: Ajouter les politiques RLS manquantes pour permettre la création, modification et suppression de profils
-- ============================================

-- ============================================
-- SUPPRIMER LES ANCIENNES POLITIQUES (si elles existent)
-- ============================================

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can view service profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can update service profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;

-- ============================================
-- POLITIQUES SELECT (Lecture)
-- ============================================

-- Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT 
  USING (auth.uid() = id);

-- Les admins peuvent voir tous les profils
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- Les chefs de service peuvent voir les profils de leur service
CREATE POLICY "Chefs can view service profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      -- Le profil appartient au même service que le chef
      entity_id IN (
        SELECT entity_id FROM profiles WHERE id = auth.uid()
      )
      OR
      -- L'utilisateur est un chef de service
      EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND p.role = 'chef_service'
      )
    )
  );

-- ============================================
-- POLITIQUES INSERT (Création)
-- ============================================

-- Les utilisateurs peuvent créer leur propre profil (lors de l'inscription)
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT 
  WITH CHECK (auth.uid() = id);

-- Les admins peuvent créer des profils pour d'autres utilisateurs
CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('admin_national', 'admin_provincial')
    )
  );

-- ============================================
-- POLITIQUES UPDATE (Modification)
-- ============================================

-- Les utilisateurs peuvent modifier leur propre profil
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Les admins peuvent modifier tous les profils
CREATE POLICY "Admins can update all profiles" ON profiles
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

-- Les chefs de service peuvent modifier les profils de leur service
CREATE POLICY "Chefs can update service profiles" ON profiles
  FOR UPDATE 
  USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_service'
      AND p.entity_id = profiles.entity_id
    )
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role = 'chef_service'
      AND p.entity_id = profiles.entity_id
    )
  );

-- ============================================
-- POLITIQUES DELETE (Suppression)
-- ============================================

-- Les admins peuvent supprimer tous les profils
CREATE POLICY "Admins can delete profiles" ON profiles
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
-- NOTES
-- ============================================

-- Cette migration permet :
-- 1. Aux utilisateurs de créer leur propre profil lors de l'inscription
-- 2. Aux admins (admin_national, admin_provincial) de créer/modifier/supprimer tous les profils
-- 3. Aux chefs de service de voir et modifier les profils de leur service
-- 4. Aux utilisateurs de modifier leur propre profil

-- Pour appliquer cette migration :
-- 1. Allez dans Supabase Dashboard → SQL Editor
-- 2. Copiez-collez ce script
-- 3. Exécutez-le

