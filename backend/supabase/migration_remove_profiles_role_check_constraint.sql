-- ============================================
-- Migration: Suppression de la contrainte CHECK sur profiles.role
-- ============================================
-- Description: Permet d'utiliser des rôles dynamiques depuis la table roles
--              au lieu d'être limité aux rôles codés en dur
-- ============================================

-- ============================================
-- 1. SUPPRIMER LA CONTRAINTE CHECK EXISTANTE
-- ============================================

-- Trouver le nom de la contrainte (peut varier selon la base de données)
DO $$
DECLARE
    constraint_name text;
BEGIN
    -- Chercher la contrainte CHECK sur la colonne role
    SELECT conname INTO constraint_name
    FROM pg_constraint
    WHERE conrelid = 'profiles'::regclass
      AND conname LIKE '%role%check%'
      AND contype = 'c';
    
    -- Si la contrainte existe, la supprimer
    IF constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE profiles DROP CONSTRAINT IF EXISTS %I', constraint_name);
        RAISE NOTICE 'Contrainte CHECK supprimée: %', constraint_name;
    ELSE
        -- Essayer avec des noms courants
        ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
        ALTER TABLE profiles DROP CONSTRAINT IF EXISTS check_profiles_role;
        RAISE NOTICE 'Tentative de suppression des contraintes CHECK courantes';
    END IF;
END $$;

-- Alternative: Supprimer directement si on connaît le nom exact
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS check_profiles_role;

-- ============================================
-- 2. VÉRIFIER QUE LA CONTRAINTE A ÉTÉ SUPPRIMÉE
-- ============================================

-- Afficher les contraintes restantes sur profiles.role
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'profiles'::regclass
  AND conname LIKE '%role%';

-- ============================================
-- 3. NOTES IMPORTANTES
-- ============================================
-- 
-- Après cette migration :
-- - La colonne role peut accepter n'importe quelle valeur text
-- - La validation des rôles doit être faite au niveau de l'application
-- - Les rôles doivent exister dans la table roles pour être valides
-- - La colonne role_id (si elle existe) peut être utilisée pour une validation FK
-- 
-- Pour une validation plus stricte, vous pouvez :
-- 1. Utiliser role_id avec une FK vers roles.id
-- 2. Créer un trigger qui valide que role existe dans roles.code
-- 3. Valider au niveau de l'application avant l'insertion
-- ============================================

