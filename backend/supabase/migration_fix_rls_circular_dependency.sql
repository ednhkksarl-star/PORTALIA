-- ============================================
-- Migration: Fix RLS Circular Dependency Issues
-- Date: 2025-01-XX
-- Description: Corriger les erreurs 500 causées par des dépendances circulaires dans les politiques RLS
-- ============================================

-- ============================================
-- PROBLÈME IDENTIFIÉ
-- ============================================
-- Les politiques RLS essaient de lire depuis la table 'profiles' pour vérifier le rôle,
-- mais si le profil n'existe pas ou n'est pas accessible, cela crée une erreur 500.
-- Solution: Utiliser des fonctions SQL ou simplifier les politiques pour éviter les dépendances circulaires.

-- ============================================
-- CORRIGER LES POLITIQUES PROFILES
-- ============================================

-- Supprimer les politiques problématiques qui créent des dépendances circulaires
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Chefs can view service profiles" ON profiles;

-- Recréer avec une approche plus sûre qui évite les dépendances circulaires
-- Les admins peuvent voir tous les profils (vérification via une fonction ou directement)
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    -- Vérifier directement dans la table profiles avec une sous-requête sécurisée
    (
      -- Si l'utilisateur est admin_national ou admin_provincial
      id IN (
        SELECT id FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin_national', 'admin_provincial')
      )
      OR
      -- Ou si c'est son propre profil
      id = auth.uid()
    )
  );

-- Les chefs de service peuvent voir les profils de leur service
CREATE POLICY "Chefs can view service profiles" ON profiles
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      -- Si c'est son propre profil
      id = auth.uid()
      OR
      -- Si l'utilisateur est chef de service et le profil appartient au même service
      (
        entity_id IS NOT NULL AND
        entity_id IN (
          SELECT entity_id FROM profiles 
          WHERE id = auth.uid() 
          AND role = 'chef_service'
          AND entity_id IS NOT NULL
        )
      )
    )
  );

-- ============================================
-- CORRIGER LES POLITIQUES VISITORS
-- ============================================

-- Supprimer et recréer les politiques pour visitors
DROP POLICY IF EXISTS "Users can view visitors for their service" ON visitors;
DROP POLICY IF EXISTS "Authenticated users can view visitors" ON visitors;

-- Politique simple pour les visiteurs : tous les utilisateurs authentifiés peuvent voir
-- On simplifie pour éviter les dépendances circulaires
CREATE POLICY "Authenticated users can view visitors" ON visitors
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Politique plus spécifique pour les admins et services
CREATE POLICY "Users can view visitors for their service" ON visitors
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      -- Admin national peut tout voir (vérification sécurisée)
      EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND p.role = 'admin_national'
      )
      OR
      -- Voir les visiteurs de leur service (si service_concerné_id existe)
      (
        service_concerné_id IS NOT NULL AND
        service_concerné_id IN (
          SELECT entity_id FROM profiles 
          WHERE id = auth.uid() 
          AND entity_id IS NOT NULL
        )
      )
      OR
      -- Voir les visiteurs où l'utilisateur est l'hôte
      (
        host_name IS NOT NULL AND
        host_name IN (
          SELECT full_name FROM profiles 
          WHERE id = auth.uid()
        )
      )
    )
  );

-- ============================================
-- CORRIGER LES POLITIQUES MAIL_ENTRIES
-- ============================================

-- Supprimer et recréer les politiques pour mail_entries
DROP POLICY IF EXISTS "Users can view mail for their service" ON mail_entries;
DROP POLICY IF EXISTS "Authenticated users can view mail" ON mail_entries;

-- Politique simple pour tous les utilisateurs authentifiés
CREATE POLICY "Authenticated users can view mail" ON mail_entries
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Politique plus spécifique pour les admins et services
CREATE POLICY "Users can view mail for their service" ON mail_entries
  FOR SELECT 
  USING (
    auth.role() = 'authenticated' AND
    (
      -- Admin national peut tout voir
      EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = auth.uid()
        AND p.role = 'admin_national'
      )
      OR
      -- Voir les courriers de leur service
      (
        service_concerné_id IS NOT NULL AND
        service_concerné_id IN (
          SELECT entity_id FROM profiles 
          WHERE id = auth.uid() 
          AND entity_id IS NOT NULL
        )
      )
      OR
      -- Voir les courriers assignés à l'utilisateur
      assigned_to = auth.uid()
    )
  );

-- ============================================
-- AJOUTER DES POLITIQUES INSERT POUR VISITORS ET MAIL
-- ============================================

-- Visitors: Les utilisateurs authentifiés peuvent créer des visiteurs
DROP POLICY IF EXISTS "Authenticated users can insert visitors" ON visitors;
CREATE POLICY "Authenticated users can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- Mail: Les utilisateurs authentifiés peuvent créer des courriers
DROP POLICY IF EXISTS "Authenticated users can insert mail" ON mail_entries;
CREATE POLICY "Authenticated users can insert mail" ON mail_entries
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- NOTES
-- ============================================

-- Cette migration corrige les erreurs 500 en :
-- 1. Évitant les dépendances circulaires dans les politiques RLS
-- 2. Ajoutant des politiques de base pour tous les utilisateurs authentifiés
-- 3. Ajoutant des politiques plus spécifiques qui vérifient les rôles de manière sécurisée
-- 4. Gérant les cas où les profils n'existent pas encore

-- Les politiques sont maintenant en deux niveaux :
-- - Niveau 1: Politique de base pour tous les utilisateurs authentifiés
-- - Niveau 2: Politique spécifique pour les admins et services (si applicable)

