# 👥 Guide de Gestion des Rôles

## 📋 Vue d'ensemble

Le système de gestion des rôles permet aux administrateurs de créer, modifier, activer/désactiver et supprimer les rôles utilisateurs de manière dynamique, similaire à la gestion des entités/services.

## 🚀 Installation

### 1. Exécuter la Migration SQL

Avant d'utiliser la fonctionnalité, exécutez la migration SQL dans Supabase :

1. Allez sur **Supabase Dashboard** → **SQL Editor**
2. Copiez-collez le contenu de `backend/supabase/migration_create_roles_table.sql`
3. Cliquez sur **Run**

Cette migration va :
- ✅ Créer la table `roles`
- ✅ Insérer les rôles existants
- ✅ Ajouter une colonne `role_id` dans `profiles` (pour référence future)
- ✅ Configurer les politiques RLS
- ✅ Créer un trigger pour `updated_at`

### 2. Vérifier la Migration

```sql
-- Vérifier que les rôles ont été créés
SELECT code, name, is_active FROM roles ORDER BY code;

-- Vérifier que les profils ont été mis à jour
SELECT COUNT(*) as total_profiles, 
       COUNT(role_id) as profiles_with_role_id
FROM profiles;
```

## 🎯 Utilisation

### Accéder à la Gestion des Rôles

1. Connectez-vous en tant qu'administrateur (`admin_national` ou `admin_provincial`)
2. Dans le menu latéral, cliquez sur **Administration**
3. Dans le sous-menu, cliquez sur **Rôles**

### Créer un Nouveau Rôle

1. Cliquez sur **Nouveau Rôle**
2. Remplissez le formulaire :
   - **Code du rôle** : Code unique en minuscules (ex: `agent_secretariat`)
     - Doit commencer par une lettre
     - Peut contenir des lettres, chiffres et underscores
   - **Nom du rôle** : Nom affiché (ex: `Agent de Secrétariat`)
   - **Description** : Description optionnelle du rôle
   - **Rôle actif** : Cochez pour rendre le rôle disponible
3. Cliquez sur **Créer**

### Modifier un Rôle

1. Cliquez sur l'icône **✏️ Modifier** à côté du rôle
2. Modifiez les champs (le code n'est pas modifiable)
3. Cliquez sur **Mettre à jour**

### Activer/Désactiver un Rôle

1. Cliquez sur l'icône **🔄 Activer/Désactiver** à côté du rôle
2. Les rôles inactifs ne seront pas disponibles lors de la création d'utilisateurs

### Supprimer un Rôle

1. Cliquez sur l'icône **🗑️ Supprimer** à côté du rôle
2. ⚠️ **Attention** : Un rôle ne peut pas être supprimé s'il est utilisé par des utilisateurs
3. Si des utilisateurs utilisent le rôle, désactivez-le plutôt que de le supprimer

## 📊 Fonctionnalités

### Compteur d'Utilisateurs

Chaque rôle affiche le nombre d'utilisateurs qui l'utilisent actuellement. Cela aide à identifier les rôles en cours d'utilisation.

### Statut Actif/Inactif

- **Actif** : Le rôle est disponible lors de la création/modification d'utilisateurs
- **Inactif** : Le rôle est masqué mais les utilisateurs existants conservent ce rôle

### Validation

- Le code du rôle doit être unique
- Le code doit respecter le format : lettres minuscules, chiffres et underscores uniquement
- Le code doit commencer par une lettre

## 🔐 Permissions

Seuls les administrateurs (`admin_national` et `admin_provincial`) peuvent :
- ✅ Voir tous les rôles (actifs et inactifs)
- ✅ Créer de nouveaux rôles
- ✅ Modifier les rôles existants
- ✅ Activer/désactiver les rôles
- ✅ Supprimer les rôles (si non utilisés)

Les autres utilisateurs ne peuvent pas accéder à cette section.

## 🗄️ Structure de la Base de Données

### Table `roles`

```sql
CREATE TABLE roles (
  id uuid PRIMARY KEY,
  code text UNIQUE NOT NULL,        -- Code unique (ex: 'admin_national')
  name text NOT NULL,                -- Nom affiché (ex: 'Administrateur National')
  description text,                  -- Description optionnelle
  permissions jsonb DEFAULT '{}',    -- Permissions (pour usage futur)
  is_active boolean DEFAULT true,    -- Actif ou non
  created_at timestamp,
  updated_at timestamp
);
```

### Relation avec `profiles`

La table `profiles` conserve la colonne `role` (text) pour la compatibilité, et une nouvelle colonne `role_id` (uuid) référence `roles.id` pour une intégration future.

## 🔄 Migration des Données Existantes

Les rôles existants sont automatiquement migrés lors de l'exécution de la migration :

- `admin_national` → Rôle créé avec description
- `admin_provincial` → Rôle créé avec description
- `chef_service` → Rôle créé avec description
- `agent_accueil` → Rôle créé avec description
- `agent_courrier` → Rôle créé avec description
- `securite` → Rôle créé avec description
- `dpo` → Rôle créé avec description
- `auditeur` → Rôle créé avec description

## ⚠️ Notes Importantes

1. **Suppression de rôles** : Ne supprimez pas un rôle s'il est utilisé par des utilisateurs. Désactivez-le plutôt.

2. **Modification du code** : Le code d'un rôle ne peut pas être modifié après création. Créez un nouveau rôle si nécessaire.

3. **Compatibilité** : La colonne `role` (text) dans `profiles` est conservée pour la compatibilité. Le système fonctionne avec les deux colonnes.

4. **Permissions futures** : La colonne `permissions` (jsonb) est prête pour une gestion fine des permissions par rôle dans le futur.

## 🆘 Dépannage

### Erreur : "Un rôle avec ce code existe déjà"
- Le code du rôle doit être unique. Choisissez un autre code.

### Erreur : "Impossible de supprimer ce rôle : X utilisateur(s) l'utilisent"
- Désactivez le rôle plutôt que de le supprimer
- Réassignez les utilisateurs à un autre rôle avant de supprimer

### Les rôles n'apparaissent pas
- Vérifiez que la migration SQL a été exécutée
- Vérifiez que vous êtes connecté en tant qu'administrateur
- Vérifiez les politiques RLS dans Supabase

## 📚 Ressources

- Migration SQL : `backend/supabase/migration_create_roles_table.sql`
- Composant React : `frontend/src/components/Services/RolesList.js`
- Documentation Supabase RLS : [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)

