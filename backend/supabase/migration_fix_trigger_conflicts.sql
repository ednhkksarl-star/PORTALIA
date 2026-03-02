-- ============================================
-- Migration: Correction des conflits de triggers
-- ============================================
-- Description: 
--   Supprime les triggers existants pour permettre une réexécution propre
--   des migrations de synchronisation audiences → visiteurs
-- ============================================

-- Supprimer tous les triggers liés à la création de visiteurs depuis les audiences
DROP TRIGGER IF EXISTS trigger_create_or_update_visitor_from_audience ON audience_requests;
DROP TRIGGER IF EXISTS trigger_create_visitor_on_audience_insert ON audience_requests;
DROP TRIGGER IF EXISTS trigger_create_visitor_from_audience ON audience_requests;
DROP TRIGGER IF EXISTS trigger_mark_whatsapp_notifications_sent ON audience_requests;

-- Note: Les fonctions restent intactes, seuls les triggers sont supprimés
-- Vous pouvez maintenant réexécuter les migrations dans l'ordre :
-- 1. migration_fix_visitors_updated_at.sql
-- 2. migration_improve_audience_visitor_sync.sql
-- 3. migration_add_visitor_whatsapp_notifications.sql

DO $$
BEGIN
  RAISE NOTICE 'Triggers supprimés. Vous pouvez maintenant réexécuter les migrations dans l''ordre correct.';
END $$;

