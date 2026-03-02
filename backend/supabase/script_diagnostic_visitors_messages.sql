-- ============================================
-- Script de Diagnostic : Visiteurs et Messages
-- ============================================
-- Ce script permet de diagnostiquer pourquoi les visiteurs et messages ne s'affichent pas
-- ============================================

-- 1. Vérifier les audiences confirmées
SELECT 
  'Audiences confirmées' as type,
  COUNT(*) as count
FROM audience_requests
WHERE status = 'confirmed'
  AND scheduled_date IS NOT NULL;

-- 2. Vérifier les visiteurs créés depuis les audiences
SELECT 
  'Visiteurs créés depuis audiences' as type,
  COUNT(*) as count
FROM visitors
WHERE audience_request_id IS NOT NULL;

-- 3. Vérifier les audiences confirmées SANS visiteur
SELECT 
  'Audiences confirmées SANS visiteur' as type,
  COUNT(*) as count
FROM audience_requests ar
WHERE ar.status = 'confirmed'
  AND ar.scheduled_date IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM visitors v 
    WHERE v.audience_request_id = ar.id
  );

-- 4. Vérifier les messages créés
SELECT 
  'Messages créés' as type,
  COUNT(*) as count,
  status
FROM audience_messages
GROUP BY status;

-- 5. Vérifier les audiences confirmées SANS message (et sans WhatsApp envoyé)
SELECT 
  'Audiences confirmées SANS message' as type,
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

-- 6. Vérifier les décisions créées
SELECT 
  'Décisions créées' as type,
  COUNT(*) as count,
  decision_type
FROM audience_decisions
GROUP BY decision_type;

-- 7. Vérifier les audiences confirmées SANS décision
SELECT 
  'Audiences confirmées SANS décision' as type,
  COUNT(*) as count
FROM audience_requests ar
WHERE ar.status = 'confirmed'
  AND ar.scheduled_date IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM audience_decisions ad 
    WHERE ad.audience_request_id = ar.id
  );

-- 8. Afficher quelques exemples d'audiences confirmées
SELECT 
  ar.id,
  ar.requester_name,
  ar.service_name,
  ar.scheduled_date,
  ar.scheduled_time,
  ar.whatsapp_message_sent,
  CASE WHEN EXISTS (SELECT 1 FROM visitors v WHERE v.audience_request_id = ar.id) THEN 'OUI' ELSE 'NON' END as visiteur_existe,
  CASE WHEN EXISTS (SELECT 1 FROM audience_messages am WHERE am.audience_request_id = ar.id AND am.status IN ('generated', 'reviewed')) THEN 'OUI' ELSE 'NON' END as message_existe,
  CASE WHEN EXISTS (SELECT 1 FROM audience_decisions ad WHERE ad.audience_request_id = ar.id) THEN 'OUI' ELSE 'NON' END as decision_existe
FROM audience_requests ar
WHERE ar.status = 'confirmed'
  AND ar.scheduled_date IS NOT NULL
ORDER BY ar.created_at DESC
LIMIT 10;

