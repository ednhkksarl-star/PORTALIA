# 🔧 Fix des Erreurs 500 - Dépendances Circulaires RLS

## ❌ Problème

Les erreurs 500 se produisent car les politiques RLS créent des **dépendances circulaires** :
- Les politiques essaient de lire depuis `profiles` pour vérifier le rôle
- Mais si le profil n'existe pas ou n'est pas accessible, cela crée une erreur 500

## ✅ Solution

Deux migrations ont été créées pour corriger ce problème :

1. **`migration_fix_profiles_rls.sql`** - Corrige les politiques pour `profiles`
2. **`migration_fix_rls_circular_dependency.sql`** - Corrige les dépendances circulaires pour toutes les tables

## 📋 Étapes pour Appliquer les Corrections

### Étape 1 : Appliquer la Migration des Dépendances Circulaires

1. Allez dans **Supabase Dashboard → SQL Editor**
2. Ouvrez le fichier `backend/supabase/migration_fix_rls_circular_dependency.sql`
3. Copiez tout le contenu
4. Collez dans l'éditeur SQL
5. Cliquez sur **"Run"**

### Étape 2 : Vérifier les Erreurs

Si vous voyez des erreurs lors de l'exécution, c'est normal. Certaines politiques peuvent déjà exister. Continuez.

### Étape 3 : Tester

1. Rechargez votre application
2. Les erreurs 500 devraient disparaître
3. Les requêtes vers `profiles`, `visitors`, et `mail_entries` devraient fonctionner

## 🔍 Ce que la Migration Fait

### Pour `profiles` :
- ✅ Évite les dépendances circulaires en vérifiant le rôle de manière sécurisée
- ✅ Permet aux admins de voir tous les profils
- ✅ Permet aux utilisateurs de voir leur propre profil

### Pour `visitors` :
- ✅ Ajoute une politique de base pour tous les utilisateurs authentifiés
- ✅ Ajoute une politique spécifique pour les admins et services
- ✅ Évite les erreurs si le profil n'existe pas

### Pour `mail_entries` :
- ✅ Ajoute une politique de base pour tous les utilisateurs authentifiés
- ✅ Ajoute une politique spécifique pour les admins et services
- ✅ Évite les erreurs si le profil n'existe pas

## ⚠️ Si les Erreurs Persistent

### Option 1 : Désactiver temporairement RLS (pour tester)

```sql
-- ATTENTION : Ne faites cela que pour tester !
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE visitors DISABLE ROW LEVEL SECURITY;
ALTER TABLE mail_entries DISABLE ROW LEVEL SECURITY;
```

Puis réactivez après avoir corrigé :

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE mail_entries ENABLE ROW LEVEL SECURITY;
```

### Option 2 : Vérifier les Logs Supabase

1. Allez dans **Supabase Dashboard → Logs → Postgres Logs**
2. Cherchez les erreurs détaillées
3. Partagez-les pour un diagnostic plus précis

### Option 3 : Vérifier que les Profils Existent

Exécutez cette requête pour vérifier que votre utilisateur a un profil :

```sql
SELECT id, email, full_name, role 
FROM profiles 
WHERE id = auth.uid();
```

Si aucun résultat, créez le profil manuellement :

```sql
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  auth.uid(),
  (SELECT email FROM auth.users WHERE id = auth.uid()),
  'Votre Nom',
  'admin_national'
);
```

## 📝 Notes Importantes

- Les politiques sont maintenant en **deux niveaux** :
  - **Niveau 1** : Politique de base pour tous les utilisateurs authentifiés
  - **Niveau 2** : Politique spécifique pour les admins et services

- Cela évite les dépendances circulaires car :
  - La politique de base ne dépend pas de `profiles`
  - La politique spécifique vérifie `profiles` de manière sécurisée

- Les politiques gèrent maintenant les cas où :
  - Le profil n'existe pas encore
  - Le profil n'est pas accessible
  - Les champs sont NULL

