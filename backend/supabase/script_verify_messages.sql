-- ============================================
-- Script de Vérification : Messages WhatsApp
-- ============================================
-- Ce script permet de vérifier si les messages sont créés et accessibles
-- ============================================

-- 1. Vérifier le nombre total de messages
SELECT 
  'Total messages' as type,
  COUNT(*) as count
FROM audience_messages;

-- 2. Vérifier les messages par statut
SELECT 
  'Messages par statut' as type,
  status,
  COUNT(*) as count
FROM audience_messages
GROUP BY status;

-- 3. Vérifier les messages avec statut 'generated' ou 'reviewed'
SELECT 
  'Messages en attente (generated/reviewed)' as type,
  COUNT(*) as count
FROM audience_messages
WHERE status IN ('generated', 'reviewed');

-- 4. Vérifier les audiences confirmées avec message créé
SELECT 
  'Audiences confirmées avec message' as type,
  COUNT(*) as count
FROM audience_requests ar
WHERE ar.status = 'confirmed'
  AND EXISTS (
    SELECT 1 FROM audience_messages am 
    WHERE am.audience_request_id = ar.id
  );

-- 5. Vérifier les audiences confirmées SANS message (mais avec WhatsApp non envoyé)
SELECT 
  'Audiences confirmées SANS message (WhatsApp non envoyé)' as type,
  COUNT(*) as count
FROM audience_requests ar
WHERE ar.status = 'confirmed'
  AND ar.scheduled_date IS NOT NULL
  AND (ar.whatsapp_message_sent = false OR ar.whatsapp_message_sent IS NULL)
  AND (ar.whatsapp_sent_at IS NULL)
  AND NOT EXISTS (
    SELECT 1 FROM audience_messages am 
    WHERE am.audience_request_id = ar.id
    AND am.status IN ('generated', 'reviewed')
  );

-- 6. Afficher quelques exemples de messages
SELECT 
  am.id,
  am.status,
  am.message_type,
  am.verification_code,
  ar.requester_name,
  ar.service_name,
  ar.scheduled_date,
  ar.whatsapp_message_sent,
  CASE WHEN ad.id IS NOT NULL THEN 'OUI' ELSE 'NON' END as decision_existe
FROM audience_messages am
LEFT JOIN audience_requests ar ON ar.id = am.audience_request_id
LEFT JOIN audience_decisions ad ON ad.id = am.decision_id
WHERE am.status IN ('generated', 'reviewed')
ORDER BY am.created_at DESC
LIMIT 10;

-- 7. Vérifier les permissions RLS pour audience_messages
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE tablename = 'audience_messages'
ORDER BY policyname;

-- 8. Vérifier si le chef de protocole peut voir les messages
-- (Cette requête doit être exécutée en tant que chef de protocole pour tester)
SELECT 
  'Test: Messages visibles par utilisateur actuel' as type,
  COUNT(*) as count
FROM audience_messages
WHERE status IN ('generated', 'reviewed');

