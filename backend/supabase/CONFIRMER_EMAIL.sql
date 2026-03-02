-- ============================================
-- SCRIPT POUR CONFIRMER L'EMAIL D'UN UTILISATEUR
-- ============================================
-- Usage: Exécutez ce script dans Supabase Dashboard → SQL Editor
-- Remplacez 'protocole00@gouv.cd' par l'email de l'utilisateur à confirmer
-- ============================================

-- Confirmer l'email pour un utilisateur spécifique
UPDATE auth.users
SET 
  email_confirmed_at = now(),
  updated_at = now()
WHERE email = 'protocole00@gouv.cd';

-- Vérifier que l'email est bien confirmé
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at,
  last_sign_in_at,
  CASE 
    WHEN email_confirmed_at IS NOT NULL THEN '✅ Confirmé'
    ELSE '❌ Non confirmé'
  END as statut_confirmation
FROM auth.users
WHERE email = 'protocole00@gouv.cd';

-- ============================================
-- ALTERNATIVE: Confirmer tous les emails non confirmés
-- (Utilisez avec précaution!)
-- ============================================
-- UPDATE auth.users
-- SET 
--   email_confirmed_at = now(),
--   updated_at = now()
-- WHERE email_confirmed_at IS NULL;

