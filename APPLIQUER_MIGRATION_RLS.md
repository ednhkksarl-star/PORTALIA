# 🔧 Comment Appliquer la Migration RLS pour Corriger l'Erreur

## ❌ Erreur Actuelle

```
new row violates row-level security policy for table "profiles"
```

Cette erreur se produit car les politiques RLS (Row Level Security) sur la table `profiles` ne permettent pas la création de profils par les admins.

## ✅ Solution

Une migration SQL a été créée pour ajouter les politiques RLS manquantes.

## 📋 Étapes pour Appliquer la Migration

### Étape 1 : Ouvrir le SQL Editor dans Supabase

1. Allez sur [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Sélectionnez votre projet **CorviaX**
3. Cliquez sur **"SQL Editor"** dans le menu de gauche
4. Cliquez sur **"+ New query"** (Nouvelle requête)

### Étape 2 : Copier le Script de Migration

1. Ouvrez le fichier `backend/supabase/migration_fix_profiles_rls.sql`
2. Copiez tout le contenu du fichier

### Étape 3 : Coller et Exécuter

1. Collez le script dans l'éditeur SQL de Supabase
2. Cliquez sur **"Run"** (Exécuter) ou appuyez sur `Ctrl+Enter` (Windows) / `Cmd+Enter` (Mac)

### Étape 4 : Vérifier le Résultat

Vous devriez voir un message de succès indiquant que les politiques ont été créées.

## 🔍 Vérification

### Vérifier que les politiques sont créées

Exécutez cette requête dans le SQL Editor :

```sql
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'profiles'
ORDER BY policyname;
```

Vous devriez voir plusieurs politiques :
- `Users can view own profile`
- `Admins can view all profiles`
- `Chefs can view service profiles`
- `Users can insert own profile`
- `Admins can insert profiles`
- `Users can update own profile`
- `Admins can update all profiles`
- `Chefs can update service profiles`
- `Admins can delete profiles`

## 🎯 Ce que la Migration Fait

La migration ajoute les politiques RLS suivantes :

### ✅ Lecture (SELECT)
- Les utilisateurs peuvent voir leur propre profil
- Les admins peuvent voir tous les profils
- Les chefs de service peuvent voir les profils de leur service

### ✅ Création (INSERT)
- Les utilisateurs peuvent créer leur propre profil (lors de l'inscription)
- **Les admins peuvent créer des profils pour d'autres utilisateurs** ← C'est ce qui manquait !

### ✅ Modification (UPDATE)
- Les utilisateurs peuvent modifier leur propre profil
- Les admins peuvent modifier tous les profils
- Les chefs de service peuvent modifier les profils de leur service

### ✅ Suppression (DELETE)
- Les admins peuvent supprimer tous les profils

## 🧪 Test

Après avoir appliqué la migration :

1. Allez dans l'interface **Administration → Utilisateurs**
2. Cliquez sur **"+ Nouvel Utilisateur"**
3. Remplissez le formulaire et créez un utilisateur
4. L'utilisateur devrait être créé avec succès sans erreur RLS

## ⚠️ Si l'Erreur Persiste

### Vérifier que vous êtes connecté en tant qu'admin

1. Vérifiez que votre utilisateur a le rôle `admin_national` ou `admin_provincial`
2. Vérifiez dans Supabase Dashboard → Authentication → Users que votre utilisateur existe
3. Vérifiez dans la table `profiles` que votre utilisateur a bien le bon rôle

### Vérifier les politiques RLS

Exécutez cette requête pour voir les politiques actives :

```sql
SELECT * FROM pg_policies WHERE tablename = 'profiles';
```

### Vérifier que RLS est activé

```sql
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'profiles';
```

Le champ `rowsecurity` doit être `true`.

## 📝 Notes

- Cette migration est **sûre** : elle ne supprime pas de données, seulement des politiques
- Les politiques existantes sont d'abord supprimées puis recréées pour éviter les conflits
- Après cette migration, les admins pourront créer des utilisateurs sans erreur RLS

