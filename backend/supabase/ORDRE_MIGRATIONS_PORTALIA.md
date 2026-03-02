# Ordre des migrations SQL – Base Portalia

Ce document liste **tous les scripts et migrations SQL** à exécuter sur une **nouvelle base Portalia** (PostgreSQL/Supabase) pour reproduire l’intégralité du schéma : tables, contraintes, index, triggers, fonctions, RLS, rôles et permissions.

**Important :** Exécuter les fichiers **dans l’ordre indiqué**. Certains scripts sont optionnels (création d’admins, correctifs ponctuels) ou redondants si vous utilisez le script complet comme base.

---

## Partie 1 – Base du schéma (obligatoire)

Exécuter **une seule fois**, en premier.

| Ordre | Fichier | Description |
|------|---------|-------------|
| **1** | `SCRIPT_COMPLET_CREATION_BD.sql` | **Base principale.** Crée extensions, tables (profiles, entities, visitors, mail_entries, missions, audience_requests, projects + project_phases, project_evaluations, project_risks, project_kpis, project_kpi_history, project_alerts, project_documents, project_evidences, project_activity_log, project_team_members, project_ai_predictions, project_integrations), index, fonctions (`update_updated_at_column`, `update_audience_requests_updated_at`, `generate_verification_code`), triggers, RLS et politiques de base. |

**Ne pas exécuter après ce script :**  
`migration_create_audiences_module.sql` et `migration_create_projects_module.sql` (les tables concernées existent déjà avec un schéma plus complet).

---

## Partie 2 – Tables et colonnes supplémentaires (obligatoire)

À exécuter après le script complet, dans cet ordre.

| Ordre | Fichier | Description |
|------|---------|-------------|
| **2** | `migration_create_roles_table.sql` | Table `roles` + insertion des rôles par défaut + colonne `role_id` sur `profiles`. |
| **3** | `migration_create_entity_types_table.sql` | Table `entity_types` + données par défaut + colonne `entity_type_id` sur `entities`. |
| **4** | `migration_remove_profiles_role_check_constraint.sql` | Supprime la contrainte CHECK sur `profiles.role` pour utiliser les rôles dynamiques. |
| **5** | `migration_add_service_status.sql` | Colonnes et statuts étendus pour `mail_entries` et `visitors` (service_concerné_id, processing_notes, processed_at, rejected_at, processed_by) + politiques RLS par service. |
| **6** | `migration_fix_visitors_updated_at.sql` | Ajoute `updated_at` à `visitors` + trigger de mise à jour automatique. |
| **7** | `migration_sync_audiences_to_visitors.sql` | Colonne `audience_request_id` sur `visitors`, fonction et triggers de synchronisation audience → visiteur. |
| **8** | `migration_add_vpm_audience_workflow.sql` | Tables `audience_decisions`, `audience_messages`, `audience_notifications`, `message_templates` + RLS. |
| **9** | `migration_add_identity_documents.sql` | Table `identity_documents` + RLS et stockage. |
| **10** | `migration_add_code_unique_audiences.sql` | Renforce `requester_title`, `accompanying_persons_count`, `accompanying_persons_names`, `verification_code` et index (idempotent si déjà présents). |
| **11** | `add_accompanied_by_count.sql` | Colonne `accompanied_by_count` sur `audience_requests` (compatibilité). |
| **12** | `add_audience_enhancements.sql` | Colonnes `requester_title`, `accompanied_by_names` sur `audience_requests` (idempotent). |
| **13** | `add_verification_code.sql` | Colonne `verification_code` + index (idempotent). |
| **14** | `migration_add_host_id_to_visitors.sql` | Colonne `host_id` sur `visitors` + index. |
| **15** | `migration_add_currency_support.sql` | Colonnes `budget_currency` / `financial_currency` sur missions, projects, project_evaluations + index. |
| **16** | `migration_create_protocole_roles.sql` | Rôles protocole (orientation, réception centrale) + politiques RLS protocole. |
| **17** | `migration_create_chef_protocole_role.sql` | Rôle chef_protocole + profil associé. |
| **18** | `migration_add_official_audiences.sql` | Colonnes audiences officielles sur `audience_requests` + table `official_audience_history` + RLS. |
| **19** | `migration_create_vpm_agenda.sql` | Tables `vpm_agenda_events`, `vpm_agenda_day_settings`. |
| **20** | `migration_create_vpm_assistant_chat.sql` | Table `vpm_assistant_messages`. |
| **21** | `migration_add_realtime_notifications.sql` | Table `system_notifications` + RLS. |
| **22** | `migration_add_reschedule_whatsapp_messages.sql` | Extensions pour messages de report (WhatsApp) dans le workflow audience. |
| **23** | `migration_ensure_visitor_created_on_confirmation.sql` | Logique pour créer/mettre à jour le visiteur à la confirmation d’audience. |
| **24** | `migration_sync_existing_audiences_messages.sql` | Synchronisation des audiences existantes vers visiteurs et messages (utile si données déjà présentes). |

---

## Partie 3 – Synchronisation et notifications visiteurs (ordre fixe)

À exécuter **dans cet ordre** (voir `README_ORDER_MIGRATIONS.md`).

| Ordre | Fichier | Description |
|------|---------|-------------|
| **25** | `migration_fix_visitors_updated_at.sql` | Déjà exécuté en 6 ; à ignorer si fait. |
| **26** | `migration_improve_audience_visitor_sync.sql` | Fonctions et triggers de synchro audience → visiteur (create_or_update_visitor_from_audience, etc.). |
| **27** | `migration_add_visitor_whatsapp_notifications.sql` | Notifications WhatsApp visiteurs + politiques RLS équipe VPM/protocole. |

---

## Partie 4 – Correctifs RLS et permissions (obligatoire)

À exécuter après les parties 1 à 3.

| Ordre | Fichier | Description |
|------|---------|-------------|
| **28** | `migration_add_entities_rls.sql` | RLS sur `entities` (lecture/écriture pour authentifiés). |
| **29** | `migration_fix_profiles_rls.sql` | Ajuste les politiques RLS sur `profiles`. |
| **30** | `migration_fix_rls_simple.sql` | Simplification / correction de politiques RLS. |
| **31** | `migration_fix_rls_clean.sql` | Nettoyage des politiques RLS. |
| **32** | `migration_fix_rls_circular_dependency.sql` | Corrige les dépendances circulaires RLS. |
| **33** | `migration_ensure_profile_read_access.sql` | Garantit la lecture du propre profil sur `profiles`. |
| **34** | `migration_add_chef_protocole_messages_permissions.sql` | Permissions chef protocole sur les messages. |
| **35** | `migration_add_assistant_vpm_permissions.sql` | Permissions assistant VPM. |
| **36** | `migration_add_assistant_vpm_audience_permissions.sql` | Permissions assistant VPM sur les audiences. |
| **37** | `migration_add_assistant_vpm_storage_permissions.sql` | Permissions stockage pour assistant VPM. |
| **38** | `migration_update_protocole_permissions.sql` | Mise à jour des permissions protocole. |
| **39** | `migration_fix_protocole_rls_issue.sql` | Correctif RLS protocole. |
| **40** | `migration_update_staff_messages_policy.sql` | Politiques RLS sur les messages staff. |
| **41** | `migration_update_identity_documents_rls.sql` | RLS sur `identity_documents`. |
| **42** | `migration_update_storage_identity_documents_rls.sql` | RLS stockage pour les pièces d’identité. |

---

## Partie 5 – Triggers et conflits (obligatoire)

| Ordre | Fichier | Description |
|------|---------|-------------|
| **43** | `migration_fix_trigger_conflicts.sql` | Résout les conflits de triggers (noms ou doublons). |
| **44** | `migration_fix_visitors_updated_at.sql` | Rappel : déjà en 6 ; à ignorer si déjà appliqué. |
| **45** | `migration_workflow_protocole_double.sql` | Évite les doublons dans le workflow protocole. |

---

## Partie 6 – Realtime (optionnel, après déploiement)

| Ordre | Fichier | Description |
|------|---------|-------------|
| **46** | `ACTIVER_REALTIME_SIMPLE.sql` | Ajoute `system_notifications` à la publication Realtime Supabase. |

---

## Partie 7 – Scripts optionnels (utilisateurs et correctifs ponctuels)

À utiliser selon besoin (création d’admins, confirmation d’email, correctifs 403/insertion). **Ne pas exécuter en aveugle** sur une base de production sans vérifier les emails et rôles.

| Fichier | Description |
|---------|-------------|
| `CREER_ADMIN.sql` | Crée un utilisateur admin (à adapter : email, mot de passe). |
| `CREER_ADMINS_NATIONAUX.sql` | Crée des admins nationaux. |
| `CREER_PROFIL_ADMIN.sql` | Crée le profil admin pour un utilisateur existant. |
| `CREER_PROFIL_ADMIN_DIRECT.sql` | Variante création profil admin. |
| `CONFIRMER_EMAIL.sql` | Confirmation d’email (à adapter). |
| `CONFIRMER_EMAIL_PROTOCOLE00.sql` | Confirmation email protocole. |
| `migration_confirm_email_assvpm.sql` | Confirmation email assistant VPM. |
| `FIX_USER_SIGNUP.sql` | Correctif inscription utilisateur. |
| `FIX_VISITORS_INSERT.sql` | Correctif insertion visiteurs. |
| `FIX_403_ENTITIES.sql` | Correctif 403 sur les entités. |
| `FIX_SERVICES_PUBLIC.sql` | Accès public aux services. |
| `FIX_RLS_SIMPLE.sql` | Simplification RLS. |
| `FIX_RLS_RECURSION.sql` | Correction récursion RLS. |
| `FIX_PROFIL_ADMIN.sql` | Correctif profil admin. |

---

## Partie 8 – Scripts à ne pas exécuter pour “reproduire le schéma”

- **Vérification / diagnostic uniquement (pas de modification de schéma) :**  
  `verify_migrations.sql`, `script_verify_messages.sql`, `script_diagnostic_visitors_messages.sql`, `script_debug_trigger_error.sql`
- **Base MySQL (autre projet) :**  
  `backend/create_database.sql` (idtrack_db)
- **Migrations redondantes si SCRIPT_COMPLET déjà exécuté :**  
  `migration_create_audiences_module.sql`, `migration_create_projects_module.sql`

---

## Résumé – Ordre minimal pour une base vierge “Portalia”

Pour une nouvelle base **sans données** :

1. **SCRIPT_COMPLET_CREATION_BD.sql**
2. De **migration_create_roles_table.sql** à **migration_sync_existing_audiences_messages.sql** (Parties 2 et 3, dans l’ordre).
3. **migration_improve_audience_visitor_sync.sql** puis **migration_add_visitor_whatsapp_notifications.sql**.
4. Toute la **Partie 4** (RLS et permissions).
5. **Partie 5** (triggers et workflow).
6. Si besoin : **ACTIVER_REALTIME_SIMPLE.sql** et, au choix, les scripts de la Partie 7.

En cas d’erreur “trigger already exists” ou “column already exists”, les scripts utilisent souvent `IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS` / `DROP POLICY IF EXISTS` ; vous pouvez ignorer l’erreur ou commenter la partie déjà appliquée.

---

**Date :** 2025-02  
**Base cible :** Portalia (PostgreSQL / Supabase)
