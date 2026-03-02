# 📋 Script Complet de Création de la Base de Données

## 📄 Fichier
`SCRIPT_COMPLET_CREATION_BD.sql`

## 🎯 Description
Ce script SQL recrée **complètement** toute la structure de la base de données TriGest-VPM dans Supabase, incluant :

- ✅ Toutes les tables avec leurs colonnes
- ✅ Tous les index pour les performances
- ✅ Toutes les fonctions (génération de codes, triggers, etc.)
- ✅ Tous les triggers pour la mise à jour automatique
- ✅ Toutes les politiques RLS (Row Level Security)
- ✅ Tous les commentaires pour la documentation

## 📊 Tables Créées

### Tables Principales
1. **profiles** - Profils utilisateurs
2. **entities** - Hiérarchie (National, Province, Commune, Service)
3. **visitors** - Gestion des visiteurs
4. **mail_entries** - Gestion des courriers
5. **missions** - Ordres de mission
6. **audience_requests** - Demandes d'audience (avec code de vérification)

### Tables Projets
7. **projects** - Projets principaux
8. **project_phases** - Phases des projets
9. **project_evaluations** - Évaluations (physique, financière, qualitative)
10. **project_risks** - Gestionnaire de risques
11. **project_kpis** - Indicateurs de performance
12. **project_kpi_history** - Historique des KPIs
13. **project_alerts** - Système d'alertes
14. **project_documents** - Rapports et documents
15. **project_evidences** - Preuves (photos, vidéos)
16. **project_activity_log** - Historique des actions
17. **project_team_members** - Équipe du projet
18. **project_ai_predictions** - Prédictions IA
19. **project_integrations** - Intégrations externes

## 🚀 Comment Utiliser

### Option 1: Via Supabase Dashboard (Recommandé)

1. **Connectez-vous** à votre nouveau projet Supabase
   - Allez sur https://supabase.com/dashboard
   - Sélectionnez votre projet (ou créez-en un nouveau)

2. **Ouvrez le SQL Editor**
   - Dans le menu de gauche, cliquez sur **"SQL Editor"**
   - Cliquez sur **"New query"**

3. **Copiez le script**
   - Ouvrez le fichier `SCRIPT_COMPLET_CREATION_BD.sql`
   - Copiez **tout le contenu** (Ctrl+A, Ctrl+C)

4. **Collez et exécutez**
   - Collez le script dans l'éditeur SQL (Ctrl+V)
   - Cliquez sur **"Run"** ou appuyez sur `Ctrl+Enter`

5. **Vérifiez les résultats**
   - Le script devrait s'exécuter sans erreur
   - Vérifiez dans **"Table Editor"** que toutes les tables sont créées

### Option 2: Via Supabase CLI

```bash
# Installer Supabase CLI si nécessaire
npm install -g supabase

# Se connecter à votre projet
supabase login

# Lier votre projet local
supabase link --project-ref votre-project-ref

# Exécuter le script
supabase db execute -f backend/supabase/SCRIPT_COMPLET_CREATION_BD.sql
```

## ⚠️ Important

### Avant d'exécuter le script

1. **Nouveau projet Supabase** : Ce script est conçu pour un projet **vide** ou **nouveau**
2. **Sauvegarde** : Si vous avez des données existantes, **sauvegardez-les d'abord**
3. **Extensions** : Le script active automatiquement l'extension `uuid-ossp`

### Après l'exécution

1. **Vérifiez les tables** : Allez dans **Table Editor** et vérifiez que toutes les tables sont présentes
2. **Vérifiez les politiques RLS** : Allez dans **Authentication** → **Policies** pour voir les politiques créées
3. **Testez les fonctions** : Testez la fonction `generate_verification_code()` si nécessaire

## 🔧 Fonctionnalités Incluses

### Code de Vérification (Audiences)
- Système de code unique à 5 caractères alphanumériques
- Remplace l'ancien système QR code
- Fonction `generate_verification_code()` pour génération automatique

### Support Multi-Devises
- Support CDF (Franc Congolais) et USD (Dollar US)
- Tables concernées : `missions`, `projects`, `project_evaluations`

### Row Level Security (RLS)
- Toutes les tables ont RLS activé
- Politiques configurées pour chaque rôle :
  - `admin_national` : Accès complet
  - `admin_provincial` : Accès provincial
  - `chef_service` : Accès au service
  - `agent_accueil` : Gestion des visiteurs/audiences
  - `agent_courrier` : Gestion des courriers
  - Autres rôles : Accès limité

### Triggers Automatiques
- Mise à jour automatique de `updated_at` sur plusieurs tables
- Génération automatique de codes de vérification

## 📝 Notes

- Le script utilise `CREATE TABLE IF NOT EXISTS` pour éviter les erreurs si une table existe déjà
- Les politiques RLS utilisent `DROP POLICY IF EXISTS` avant création pour éviter les conflits
- Tous les index sont créés avec `CREATE INDEX IF NOT EXISTS`

## 🐛 Dépannage

### Erreur: "extension uuid-ossp does not exist"
- Solution : Le script active automatiquement l'extension, mais si l'erreur persiste, exécutez manuellement :
  ```sql
  CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
  ```

### Erreur: "relation already exists"
- Solution : Le script utilise `IF NOT EXISTS`, mais si vous voulez tout recréer, supprimez d'abord les tables existantes

### Erreur: "policy already exists"
- Solution : Le script supprime les anciennes politiques avant de les recréer, mais si l'erreur persiste, supprimez manuellement les politiques en conflit

## 📚 Documentation Complémentaire

- Voir `backend/supabase/schema.sql` pour le schéma de base
- Voir `backend/supabase/migration_create_audiences_module.sql` pour les détails des audiences
- Voir `backend/supabase/migration_create_projects_module.sql` pour les détails des projets

## ✅ Checklist Post-Création

- [ ] Toutes les tables sont créées (19 tables)
- [ ] Toutes les politiques RLS sont actives
- [ ] Les fonctions sont créées (`generate_verification_code`, `update_updated_at_column`, etc.)
- [ ] Les triggers sont actifs
- [ ] Les index sont créés
- [ ] Testez la création d'un profil utilisateur
- [ ] Testez la création d'une entité
- [ ] Testez la création d'une demande d'audience
- [ ] Vérifiez que le code de vérification est généré automatiquement

---

**Date de création** : 2025-01-XX  
**Version** : 1.0  
**Auteur** : TriGest-VPM Team

