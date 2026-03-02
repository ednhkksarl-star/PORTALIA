# 📋 Guide des Migrations - Système VPM et Pièces d'Identité

## 🎯 Vue d'Ensemble

Ce guide explique comment appliquer les migrations SQL pour activer:
1. Le système de gestion des pièces d'identité (scan, capture, upload)
2. Le workflow complet de gestion des audiences VPM

---

## 📦 Migrations Disponibles

### Migration 1: Pièces d'Identité
**Fichier:** `migration_add_identity_documents.sql`

**Ce qui est créé:**
- Table `identity_documents` pour stocker les documents
- Index pour optimiser les recherches
- Triggers pour `updated_at` automatique
- RLS policies pour la sécurité
- Support pour OCR (structure préparée)

**Fonctionnalités:**
- ✅ Scan via caméra (recto/verso)
- ✅ Upload de fichiers
- ✅ Saisie manuelle des informations
- ✅ Vérification par agents autorisés
- ✅ Recherche et filtrage avancés

---

### Migration 2: Workflow VPM
**Fichier:** `migration_add_vpm_audience_workflow.sql`

**Ce qui est créé:**
- Table `audience_decisions` : Décisions du VPM
- Table `audience_messages` : Messages générés automatiquement
- Table `audience_notifications` : Notifications internes
- Table `message_templates` : Templates de messages
- Fonction `generate_verification_code()` : Génération de codes uniques
- Templates par défaut (validation, annulation, report)
- RLS policies complètes

**Fonctionnalités:**
- ✅ Décisions VPM (valider, annuler, reporter)
- ✅ Génération automatique de messages
- ✅ Codes de vérification uniques
- ✅ Notifications automatiques
- ✅ Templates de messages configurables

---

## 🚀 Instructions d'Installation

### Étape 1: Préparer Supabase Storage

1. Aller dans Supabase Dashboard → Storage
2. Créer un nouveau bucket nommé: `identity-documents`
3. Configurer les politiques d'accès:
   - Authenticated users peuvent uploader
   - Authenticated users peuvent lire

### Étape 2: Exécuter les Migrations

#### Option A: Via Supabase Dashboard (Recommandé)

1. Ouvrir Supabase Dashboard
2. Aller dans SQL Editor
3. Exécuter dans l'ordre:

```sql
-- 1. Migration Pièces d'Identité
-- Copier-coller le contenu de migration_add_identity_documents.sql
-- Cliquer sur "Run"

-- 2. Migration Workflow VPM
-- Copier-coller le contenu de migration_add_vpm_audience_workflow.sql
-- Cliquer sur "Run"
```

#### Option B: Via CLI Supabase

```bash
# Si vous utilisez Supabase CLI
supabase db push
```

### Étape 3: Vérifier l'Installation

Exécuter ces requêtes pour vérifier:

```sql
-- Vérifier les tables créées
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
  'identity_documents',
  'audience_decisions',
  'audience_messages',
  'audience_notifications',
  'message_templates'
);

-- Vérifier les templates par défaut
SELECT template_type, template_name, is_default 
FROM message_templates;

-- Vérifier la fonction de génération de code
SELECT generate_verification_code();
```

---

## 🔍 Vérification des RLS Policies

Vérifier que les politiques RLS sont actives:

```sql
-- Vérifier les politiques sur identity_documents
SELECT * FROM pg_policies WHERE tablename = 'identity_documents';

-- Vérifier les politiques sur audience_decisions
SELECT * FROM pg_policies WHERE tablename = 'audience_decisions';

-- Vérifier les politiques sur audience_messages
SELECT * FROM pg_policies WHERE tablename = 'audience_messages';
```

---

## 📊 Structure des Tables

### identity_documents
```sql
- id (uuid, PK)
- visitor_id (uuid, FK → visitors)
- document_type (text: CNI, Passport, Permis, Carte_Electeur, Autre)
- document_number (text)
- full_name (text)
- front_image_url (text)
- back_image_url (text)
- scan_method (text: camera, upload, manual)
- is_verified (boolean)
- verified_by (uuid, FK → profiles)
- created_at (timestamp)
- updated_at (timestamp)
```

### audience_decisions
```sql
- id (uuid, PK)
- audience_request_id (uuid, FK → audience_requests)
- decision_type (text: validated, cancelled, rescheduled)
- decided_by (uuid, FK → profiles)
- new_scheduled_date (date) -- Pour rescheduled
- new_scheduled_time (time) -- Pour rescheduled
- reschedule_reason (text) -- Pour rescheduled
- cancellation_reason (text) -- Pour cancelled
- created_at (timestamp)
```

### audience_messages
```sql
- id (uuid, PK)
- decision_id (uuid, FK → audience_decisions)
- audience_request_id (uuid, FK → audience_requests)
- message_type (text: validation, cancellation, reschedule)
- message_content (text) -- Généré automatiquement
- message_content_final (text) -- Après révision
- verification_code (text, UNIQUE)
- status (text: generated, reviewed, sent, failed)
- whatsapp_sent (boolean)
- reviewed_by (uuid, FK → profiles)
- created_at (timestamp)
- updated_at (timestamp)
```

### audience_notifications
```sql
- id (uuid, PK)
- decision_id (uuid, FK → audience_decisions)
- audience_request_id (uuid, FK → audience_requests)
- recipient_id (uuid, FK → profiles)
- recipient_role (text: assistant, parsec, protocol)
- notification_type (text: decision_made, message_ready, message_sent)
- title (text)
- message (text)
- is_read (boolean)
- created_at (timestamp)
```

### message_templates
```sql
- id (uuid, PK)
- template_type (text: validation, cancellation, reschedule)
- template_name (text, UNIQUE)
- content (text) -- Template avec variables {{variable}}
- available_variables (jsonb)
- is_active (boolean)
- is_default (boolean)
- created_at (timestamp)
- updated_at (timestamp)
```

---

## 🔧 Personnalisation

### Modifier les Templates de Messages

```sql
-- Mettre à jour un template
UPDATE message_templates
SET content = 'Votre nouveau message ici avec {{variable}}'
WHERE template_name = 'Template Validation Par Défaut';
```

### Ajouter un Nouveau Template

```sql
INSERT INTO message_templates (
  template_type,
  template_name,
  content,
  is_default,
  available_variables
) VALUES (
  'validation',
  'Mon Template Personnalisé',
  'Bonjour {{requester_name}}, votre audience est confirmée...',
  false,
  '{"requester_name", "verification_code"}'::jsonb
);
```

---

## ⚠️ Dépannage

### Erreur: "bucket does not exist"
**Solution:** Créer le bucket `identity-documents` dans Supabase Storage

### Erreur: "permission denied"
**Solution:** Vérifier les politiques RLS et les rôles des utilisateurs

### Erreur: "function does not exist"
**Solution:** Vérifier que toutes les fonctions ont été créées (notamment `generate_verification_code()`)

### Les templates ne sont pas créés
**Solution:** Vérifier que la section `INSERT INTO message_templates` a été exécutée

---

## 📝 Notes Importantes

1. **Ordre d'exécution:** Les migrations doivent être exécutées dans l'ordre
2. **Backup:** Faire un backup de la base avant d'exécuter les migrations
3. **RLS:** Les politiques RLS sont automatiquement activées
4. **Index:** Les index sont créés automatiquement pour optimiser les performances
5. **Triggers:** Les triggers pour `updated_at` sont automatiquement créés

---

## 🔗 Liens Utiles

- Documentation logique: `documentations/LOGIQUE_VPM_AUDIENCES.md`
- Guide d'implémentation: `documentations/IMPLEMENTATION_VPM_AUDIENCES.md`
- Composants frontend: `frontend/src/components/Visitors/`

---

**Date:** 2025-01-XX  
**Version:** 1.0

