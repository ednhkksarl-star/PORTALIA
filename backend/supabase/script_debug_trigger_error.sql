-- ============================================
-- Script de Debug : Erreur Trigger Audience
-- ============================================
-- Ce script permet de diagnostiquer les erreurs dans le trigger
-- ============================================

-- 1. Vérifier si la fonction create_or_update_visitor_from_audience existe
SELECT 
  'Fonction create_or_update_visitor_from_audience' as type,
  CASE WHEN EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'create_or_update_visitor_from_audience'
  ) THEN 'EXISTE' ELSE 'MANQUANTE' END as status;

-- 2. Vérifier si la fonction is_vpm_team_member_for_visitors existe
SELECT 
  'Fonction is_vpm_team_member_for_visitors' as type,
  CASE WHEN EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'is_vpm_team_member_for_visitors'
  ) THEN 'EXISTE' ELSE 'MANQUANTE' END as status;

-- 3. Vérifier les triggers sur audience_requests
SELECT 
  'Triggers sur audience_requests' as type,
  tgname as trigger_name,
  tgenabled as enabled
FROM pg_trigger
WHERE tgrelid = 'audience_requests'::regclass
  AND tgname LIKE '%visitor%';

-- 4. Tester la création d'un visiteur manuellement (simulation)
-- Remplacer 'AUDIENCE_ID' par un ID réel pour tester
/*
DO $$
DECLARE
  v_test_audience_id uuid := 'AUDIENCE_ID'; -- Remplacer par un ID réel
  v_test_audience audience_requests%ROWTYPE;
BEGIN
  SELECT * INTO v_test_audience
  FROM audience_requests
  WHERE id = v_test_audience_id;
  
  IF v_test_audience.id IS NULL THEN
    RAISE NOTICE 'Audience non trouvée';
  ELSE
    RAISE NOTICE 'Audience trouvée: %', v_test_audience.requester_name;
    RAISE NOTICE 'Status: %, Scheduled date: %', v_test_audience.status, v_test_audience.scheduled_date;
  END IF;
END $$;
*/

-- 5. Vérifier les contraintes sur audience_messages
SELECT 
  'Contraintes sur audience_messages' as type,
  conname as constraint_name,
  contype as constraint_type
FROM pg_constraint
WHERE conrelid = 'audience_messages'::regclass;

-- 6. Vérifier les colonnes NOT NULL sur audience_messages
SELECT 
  'Colonnes NOT NULL sur audience_messages' as type,
  column_name,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'audience_messages'
  AND is_nullable = 'NO'
ORDER BY column_name;

-- 7. Vérifier les dernières erreurs dans les logs (si accessible)
-- Note: Cela nécessite l'accès aux logs Supabase

-- 8. Tester la fonction is_vpm_team_member_for_visitors avec un UUID de test
-- Remplacer 'USER_ID' par un ID réel
/*
SELECT 
  'Test is_vpm_team_member_for_visitors' as type,
  is_vpm_team_member_for_visitors('USER_ID'::uuid) as result;
*/

