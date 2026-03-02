-- ============================================
-- Script simple pour activer Realtime sur system_notifications
-- ============================================
-- 
-- INSTRUCTIONS :
-- 1. Copiez ce script
-- 2. Allez dans Supabase Dashboard > SQL Editor
-- 3. Collez et exécutez ce script
-- 4. Vérifiez avec la requête de vérification en bas
-- ============================================

-- Activer Realtime pour la table system_notifications
ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;

-- ============================================
-- VÉRIFICATION
-- ============================================
-- Exécutez cette requête pour vérifier que Realtime est activé :
-- 
-- SELECT * FROM pg_publication_tables 
-- WHERE pubname = 'supabase_realtime' 
-- AND tablename = 'system_notifications';
--
-- Si la requête retourne une ligne, Realtime est activé ✅
-- ============================================

