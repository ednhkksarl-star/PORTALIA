# 📋 Guide de Gestion des Courriers et Visiteurs

## Vue d'ensemble

Le système permet maintenant de gérer les courriers et visiteurs par service avec des statuts détaillés et un module de gestion des utilisateurs pour les administrateurs.

## 🗄️ Migration de la Base de Données

### Étape 1 : Exécuter la migration SQL

Avant d'utiliser les nouvelles fonctionnalités, vous devez exécuter la migration SQL dans Supabase :

1. Allez dans **Supabase Dashboard** → **SQL Editor**
2. Ouvrez le fichier `backend/supabase/migration_add_service_status.sql`
3. Copiez et exécutez le script SQL

Cette migration ajoute :
- Le champ `service_concerné_id` pour les courriers et visiteurs
- Les nouveaux statuts : `in_progress`, `processed`, `rejected`
- Les champs de traitement : `processing_notes`, `processed_at`, `rejected_at`
- Les politiques RLS (Row Level Security) pour la gestion par service

## 📧 Gestion des Courriers

### Statuts disponibles

1. **Enregistré** (`registered`) - Courrier enregistré, non assigné
2. **Assigné** (`assigned`) - Courrier assigné à un service
3. **En cours** (`in_progress`) - Courrier en cours de traitement
4. **Traité** (`processed`) - Courrier traité avec succès
5. **Rejeté** (`rejected`) - Courrier rejeté
6. **Fermé** (`closed`) - Courrier fermé/archivé

### Fonctionnalités

#### Enregistrement d'un courrier
- Lors de la création, vous pouvez sélectionner le **service concerné**
- Le courrier est créé avec le statut "Enregistré"

#### Traitement par le service
- Les utilisateurs avec les rôles suivants peuvent modifier les statuts :
  - `admin_national` - Peut tout modifier
  - `chef_service` - Peut modifier les courriers de son service
  - `agent_courrier` - Peut modifier les courriers assignés

#### Actions disponibles
- Cliquer sur l'icône 👁️ pour voir les détails
- Dans le modal de détails :
  - Changer le statut (Assigné, En cours, Traité, Rejeté, Fermé)
  - Assigner/modifier le service concerné
  - Ajouter des notes de traitement
  - Voir les dates de traitement/rejet

## 👥 Gestion des Visiteurs

### Statuts disponibles

1. **Attendu** (`expected`) - Visiteur attendu
2. **Présent** (`present`) - Visiteur présent dans les locaux
3. **Parti** (`departed`) - Visiteur parti
4. **En cours** (`in_progress`) - Visiteur en cours de traitement
5. **Traité** (`processed`) - Visiteur traité
6. **Rejeté** (`rejected`) - Visiteur rejeté

### Fonctionnalités

#### Enregistrement d'un visiteur
- Lors de la création, vous pouvez sélectionner le **service concerné**
- Le visiteur est créé avec le statut "Présent" et l'heure d'arrivée

#### Traitement par le service
- Les utilisateurs avec les rôles suivants peuvent modifier les statuts :
  - `admin_national` - Peut tout modifier
  - `chef_service` - Peut modifier les visiteurs de son service
  - `agent_accueil` - Peut modifier les visiteurs

#### Actions disponibles
- Cliquer sur l'icône 👁️ pour voir les détails
- Dans le modal de détails :
  - Changer le statut (Présent, Parti, En cours, Traité, Rejeté)
  - Assigner/modifier le service concerné
  - Ajouter des notes de traitement
  - Voir les dates de traitement/rejet
- Bouton "Sortie" rapide pour les visiteurs présents

## 👤 Gestion des Utilisateurs (Admin)

### Accès
- Seuls les utilisateurs avec les rôles `admin_national` ou `admin_provincial` peuvent accéder à cette section
- Accessible via le menu "Administration" dans la sidebar

### Fonctionnalités CRUD

#### Créer un utilisateur
1. Cliquer sur "Nouvel Utilisateur"
2. Remplir le formulaire :
   - **Email** : Email de l'utilisateur (requis)
   - **Nom complet** : Nom complet (requis)
   - **Rôle** : Sélectionner parmi les rôles disponibles
   - **Entité/Service** : Optionnel, assigner à une entité
3. **Important** : Après la création du profil, vous devez créer l'utilisateur dans Supabase Authentication avec le même email

#### Modifier un utilisateur
1. Cliquer sur l'icône ✏️ à côté de l'utilisateur
2. Modifier les informations
3. Sauvegarder

#### Supprimer un utilisateur
1. Cliquer sur l'icône 🗑️ à côté de l'utilisateur
2. Confirmer la suppression
3. **Note** : La suppression du profil supprimera aussi l'utilisateur dans Supabase Auth (CASCADE)

### Rôles disponibles

- **Admin National** - Accès complet à toutes les fonctionnalités
- **Admin Provincial** - Accès aux fonctionnalités de sa province
- **Chef de Service** - Gestion des courriers/visiteurs de son service
- **Agent Accueil** - Gestion des visiteurs
- **Agent Courrier** - Gestion des courriers
- **Sécurité** - Accès aux fonctionnalités de sécurité
- **DPO** - Accès aux données personnelles
- **Auditeur** - Accès en lecture seule pour audit

## 🔒 Sécurité et Permissions

### Row Level Security (RLS)

Les politiques RLS ont été configurées pour :
- Les utilisateurs ne voient que les courriers/visiteurs de leur service (sauf admin national)
- Seuls les chefs de service et agents peuvent modifier les statuts
- Les admins nationaux ont accès complet

### Vérification des permissions

Le système vérifie automatiquement :
- Le rôle de l'utilisateur
- L'entité/service de l'utilisateur
- Les permissions nécessaires pour chaque action

## 📝 Notes importantes

1. **Création d'utilisateurs** : Après avoir créé un profil, vous devez créer l'utilisateur dans Supabase Authentication manuellement ou via l'API Admin.

2. **Services/Entités** : Assurez-vous d'avoir créé les entités (services) dans la table `entities` avant de les assigner.

3. **Statuts** : Les statuts suivent un workflow logique :
   - Courrier : Enregistré → Assigné → En cours → Traité/Rejeté → Fermé
   - Visiteur : Attendu → Présent → En cours → Traité/Rejeté → Parti

4. **Dates automatiques** : Les dates de traitement et de rejet sont enregistrées automatiquement lors du changement de statut.

## 🚀 Prochaines étapes

Pour utiliser le système :

1. ✅ Exécuter la migration SQL
2. ✅ Créer des entités/services dans Supabase
3. ✅ Créer des utilisateurs avec les rôles appropriés
4. ✅ Commencer à enregistrer des courriers et visiteurs
5. ✅ Les services peuvent maintenant traiter leurs courriers/visiteurs

## 📞 Support

En cas de problème, vérifier :
- Les logs de la console du navigateur
- Les logs Supabase
- Les politiques RLS dans Supabase Dashboard

