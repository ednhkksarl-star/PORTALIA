-- ============================================
-- Script de Vérification des Migrations
-- ============================================
-- Ce script vérifie que toutes les migrations ont été correctement appliquées
-- ============================================

DO $$
DECLARE
  v_errors text[] := ARRAY[]::text[];
  v_count integer;
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'VÉRIFICATION DES MIGRATIONS';
  RAISE NOTICE '========================================';
  
  -- 1. Vérifier que la colonne updated_at existe dans visitors
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'visitors'
      AND column_name = 'updated_at';
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Colonne updated_at manquante dans visitors');
    ELSE
      RAISE NOTICE '✅ Colonne updated_at existe dans visitors';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification de updated_at: ' || SQLERRM);
  END;
  
  -- 2. Vérifier que le trigger trigger_update_visitors_updated_at existe
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_trigger
    WHERE tgname = 'trigger_update_visitors_updated_at'
      AND tgrelid = 'visitors'::regclass;
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Trigger trigger_update_visitors_updated_at manquant');
    ELSE
      RAISE NOTICE '✅ Trigger trigger_update_visitors_updated_at existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification du trigger updated_at: ' || SQLERRM);
  END;
  
  -- 3. Vérifier que la fonction create_or_update_visitor_from_audience existe
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'create_or_update_visitor_from_audience';
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Fonction create_or_update_visitor_from_audience manquante');
    ELSE
      RAISE NOTICE '✅ Fonction create_or_update_visitor_from_audience existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification de la fonction: ' || SQLERRM);
  END;
  
  -- 4. Vérifier que le trigger trigger_create_or_update_visitor_from_audience existe
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_trigger
    WHERE tgname = 'trigger_create_or_update_visitor_from_audience'
      AND tgrelid = 'audience_requests'::regclass;
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Trigger trigger_create_or_update_visitor_from_audience manquant');
    ELSE
      RAISE NOTICE '✅ Trigger trigger_create_or_update_visitor_from_audience existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification du trigger: ' || SQLERRM);
  END;
  
  -- 5. Vérifier que le trigger trigger_create_visitor_on_audience_insert existe
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_trigger
    WHERE tgname = 'trigger_create_visitor_on_audience_insert'
      AND tgrelid = 'audience_requests'::regclass;
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Trigger trigger_create_visitor_on_audience_insert manquant');
    ELSE
      RAISE NOTICE '✅ Trigger trigger_create_visitor_on_audience_insert existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification du trigger insert: ' || SQLERRM);
  END;
  
  -- 6. Vérifier que la fonction is_vpm_team_member_for_visitors existe
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'is_vpm_team_member_for_visitors';
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Fonction is_vpm_team_member_for_visitors manquante');
    ELSE
      RAISE NOTICE '✅ Fonction is_vpm_team_member_for_visitors existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification de is_vpm_team_member_for_visitors: ' || SQLERRM);
  END;
  
  -- 7. Vérifier que la fonction notify_visitors_without_whatsapp existe
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'notify_visitors_without_whatsapp';
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Fonction notify_visitors_without_whatsapp manquante');
    ELSE
      RAISE NOTICE '✅ Fonction notify_visitors_without_whatsapp existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification de notify_visitors_without_whatsapp: ' || SQLERRM);
  END;
  
  -- 8. Vérifier que le trigger trigger_mark_whatsapp_notifications_sent existe
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_trigger
    WHERE tgname = 'trigger_mark_whatsapp_notifications_sent'
      AND tgrelid = 'audience_requests'::regclass;
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Trigger trigger_mark_whatsapp_notifications_sent manquant');
    ELSE
      RAISE NOTICE '✅ Trigger trigger_mark_whatsapp_notifications_sent existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification du trigger whatsapp: ' || SQLERRM);
  END;
  
  -- 9. Vérifier que les politiques RLS existent
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'visitors'
      AND policyname = 'VPM team and protocol can view all visitors';
    
    IF v_count = 0 THEN
      v_errors := array_append(v_errors, '❌ Politique RLS "VPM team and protocol can view all visitors" manquante');
    ELSE
      RAISE NOTICE '✅ Politique RLS "VPM team and protocol can view all visitors" existe';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification des politiques RLS: ' || SQLERRM);
  END;
  
  -- 10. Vérifier que les colonnes whatsapp existent dans audience_requests
  BEGIN
    SELECT COUNT(*) INTO v_count
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'audience_requests'
      AND column_name IN ('whatsapp_message_sent', 'whatsapp_sent_at');
    
    IF v_count < 2 THEN
      v_errors := array_append(v_errors, '❌ Colonnes whatsapp_message_sent ou whatsapp_sent_at manquantes dans audience_requests');
    ELSE
      RAISE NOTICE '✅ Colonnes whatsapp_message_sent et whatsapp_sent_at existent dans audience_requests';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_errors := array_append(v_errors, '❌ Erreur lors de la vérification des colonnes whatsapp: ' || SQLERRM);
  END;
  
  -- Résumé
  RAISE NOTICE '========================================';
  IF array_length(v_errors, 1) IS NULL THEN
    RAISE NOTICE '✅ TOUTES LES VÉRIFICATIONS ONT RÉUSSI';
    RAISE NOTICE 'Les migrations ont été correctement appliquées.';
  ELSE
    RAISE NOTICE '❌ ERREURS DÉTECTÉES:';
    FOR i IN 1..array_length(v_errors, 1) LOOP
      RAISE NOTICE '%', v_errors[i];
    END LOOP;
  END IF;
  RAISE NOTICE '========================================';
END $$;

