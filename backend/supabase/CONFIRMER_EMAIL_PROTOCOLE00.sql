-- ============================================
-- CONFIRMER L'EMAIL POUR : protocole00@gouv.cd
-- ============================================
-- ID Utilisateur: 4059fe0b-adc7-4ec4-a917-a63ed75b4392
-- Email: protocole00@gouv.cd
-- Nom: Elisée Yuma
-- ============================================
-- Instructions: 
-- 1. Copiez ce script
-- 2. Allez sur Supabase Dashboard → SQL Editor
-- 3. Collez et exécutez (Run ou F5)
-- ============================================

-- Confirmer l'email
UPDATE auth.users
SET 
  email_confirmed_at = now(),
  updated_at = now()
WHERE email = 'protocole00@gouv.cd'
  AND id = '4059fe0b-adc7-4ec4-a917-a63ed75b4392';

-- Vérifier le résultat
SELECT 
  id,
  email,
  full_name,
  email_confirmed_at,
  created_at,
  last_sign_in_at,
  CASE 
    WHEN email_confirmed_at IS NOT NULL THEN '✅ Email confirmé - Peut se connecter'
    ELSE '❌ Email non confirmé'
  END as statut
FROM auth.users
WHERE email = 'protocole00@gouv.cd';

-- ============================================
-- RÉSULTAT ATTENDU
-- ============================================
-- Vous devriez voir :
-- - email_confirmed_at: [date/heure actuelle]
-- - statut: ✅ Email confirmé - Peut se connecter
-- ============================================

