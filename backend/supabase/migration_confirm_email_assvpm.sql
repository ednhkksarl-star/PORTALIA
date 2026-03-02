-- ============================================
-- Migration: Confirmer l'email pour assvpm@gouv.cd
-- Date: 2025-01-XX
-- Description: Confirme l'email de l'utilisateur assvpm@gouv.cd
-- ============================================

-- Confirmer l'email dans auth.users
-- Note: confirmed_at est une colonne générée, elle sera mise à jour automatiquement
UPDATE auth.users
SET 
  email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
  updated_at = NOW()
WHERE email = 'assvpm@gouv.cd';

-- Vérifier que l'email a été confirmé
DO $$
DECLARE
  v_user_id uuid;
  v_email_confirmed timestamp with time zone;
BEGIN
  -- Récupérer l'ID de l'utilisateur
  SELECT id, email_confirmed_at INTO v_user_id, v_email_confirmed
  FROM auth.users
  WHERE email = 'assvpm@gouv.cd';

  IF v_user_id IS NULL THEN
    RAISE NOTICE 'L''utilisateur assvpm@gouv.cd n''existe pas dans auth.users.';
  ELSIF v_email_confirmed IS NULL THEN
    RAISE NOTICE 'L''email n''a pas pu être confirmé pour assvpm@gouv.cd.';
  ELSE
    RAISE NOTICE 'Email confirmé avec succès pour assvpm@gouv.cd. Date de confirmation: %', v_email_confirmed;
  END IF;
END $$;

-- Afficher les informations de l'utilisateur
-- Note: confirmed_at sera automatiquement mis à jour car c'est une colonne générée
SELECT 
  id,
  email,
  email_confirmed_at,
  confirmed_at, -- Colonne générée (sera automatiquement mise à jour)
  created_at,
  updated_at
FROM auth.users
WHERE email = 'assvpm@gouv.cd';

