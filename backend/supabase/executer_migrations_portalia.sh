#!/usr/bin/env bash
# ============================================
# Exécution des migrations Portalia dans l'ordre
# ============================================
# Usage:
#   ./executer_migrations_portalia.sh [REPERTOIRE_SQL]
#   Par défaut, le répertoire des scripts est celui où se trouve ce script.
#
# Prérequis: psql ou connexion Supabase (voir ci-dessous)
# ============================================

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="${1:-$SCRIPT_DIR}"
cd "$REPO"

# Liste des fichiers dans l'ordre d'exécution (Parties 1 à 5 du guide)
MIGRATIONS=(
  "SCRIPT_COMPLET_CREATION_BD.sql"
  "migration_create_roles_table.sql"
  "migration_create_entity_types_table.sql"
  "migration_remove_profiles_role_check_constraint.sql"
  "migration_add_service_status.sql"
  "migration_fix_visitors_updated_at.sql"
  "migration_sync_audiences_to_visitors.sql"
  "migration_add_vpm_audience_workflow.sql"
  "migration_add_identity_documents.sql"
  "migration_add_code_unique_audiences.sql"
  "add_accompanied_by_count.sql"
  "add_audience_enhancements.sql"
  "add_verification_code.sql"
  "migration_add_host_id_to_visitors.sql"
  "migration_add_currency_support.sql"
  "migration_create_protocole_roles.sql"
  "migration_create_chef_protocole_role.sql"
  "migration_add_official_audiences.sql"
  "migration_create_vpm_agenda.sql"
  "migration_create_vpm_assistant_chat.sql"
  "migration_add_realtime_notifications.sql"
  "migration_add_reschedule_whatsapp_messages.sql"
  "migration_ensure_visitor_created_on_confirmation.sql"
  "migration_sync_existing_audiences_messages.sql"
  "migration_improve_audience_visitor_sync.sql"
  "migration_add_visitor_whatsapp_notifications.sql"
  "migration_add_entities_rls.sql"
  "migration_fix_profiles_rls.sql"
  "migration_fix_rls_simple.sql"
  "migration_fix_rls_clean.sql"
  "migration_fix_rls_circular_dependency.sql"
  "migration_ensure_profile_read_access.sql"
  "migration_add_chef_protocole_messages_permissions.sql"
  "migration_add_assistant_vpm_permissions.sql"
  "migration_add_assistant_vpm_audience_permissions.sql"
  "migration_add_assistant_vpm_storage_permissions.sql"
  "migration_update_protocole_permissions.sql"
  "migration_fix_protocole_rls_issue.sql"
  "migration_update_staff_messages_policy.sql"
  "migration_update_identity_documents_rls.sql"
  "migration_update_storage_identity_documents_rls.sql"
  "migration_fix_trigger_conflicts.sql"
  "migration_workflow_protocole_double.sql"
)

echo "=============================================="
echo " Migrations Portalia - Répertoire: $REPO"
echo "=============================================="

# Si psql est disponible et que DATABASE_URL est défini, exécution via psql
if [ -n "$DATABASE_URL" ] && command -v psql &>/dev/null; then
  for f in "${MIGRATIONS[@]}"; do
    if [ -f "$f" ]; then
      echo ">>> Exécution: $f"
      psql "$DATABASE_URL" -f "$f" -v ON_ERROR_STOP=1 || { echo "ERREUR dans $f"; exit 1; }
    else
      echo ">>> Ignoré (absent): $f"
    fi
  done
  echo "=============================================="
  echo " Terminé."
  echo "=============================================="
  exit 0
fi

# Sinon, afficher l'ordre et les chemins pour exécution manuelle (ex. Supabase SQL Editor)
echo ""
echo "Variable DATABASE_URL non définie ou psql absent."
echo "Exécutez les fichiers suivants dans le SQL Editor Supabase, dans cet ordre:"
echo ""
for i in "${!MIGRATIONS[@]}"; do
  printf "%2d. %s\n" "$((i+1))" "${MIGRATIONS[$i]}"
done
echo ""
echo "Répertoire des fichiers: $REPO"
echo ""
