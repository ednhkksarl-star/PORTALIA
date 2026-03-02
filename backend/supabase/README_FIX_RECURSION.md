# 🔧 Solution pour l'Erreur de Récursion Infinie RLS

## 🐛 Problème

Erreur : `infinite recursion detected in policy for relation "profiles"`

**Cause** : Les politiques RLS sur la table `profiles` interrogent la table `profiles` elle-même pour vérifier le rôle de l'utilisateur, créant une boucle infinie :

1. L'utilisateur essaie de lire `profiles`
2. La politique vérifie si l'utilisateur est admin en lisant `profiles`
3. Pour lire `profiles`, il faut vérifier la politique...
4. **Boucle infinie** 🔄

## ✅ Solutions

### Solution 1: Fonction Sécurisée (RECOMMANDÉ) ⭐

Utilisez `FIX_RLS_RECURSION.sql` qui crée une fonction `get_user_role()` qui peut lire `profiles` sans déclencher RLS.

**Avantages** :
- ✅ Évite la récursion
- ✅ Maintient la sécurité (seuls les admins peuvent voir tous les profils)
- ✅ Solution permanente

**Utilisation** :
1. Ouvrez **Supabase Dashboard** → **SQL Editor**
2. Copiez-collez le contenu de `FIX_RLS_RECURSION.sql`
3. Cliquez sur **"Run"**

---

### Solution 2: Politiques Simplifiées (Temporaire)

Utilisez `FIX_RLS_SIMPLE.sql` qui simplifie les politiques pour éviter la récursion.

**Avantages** :
- ✅ Simple et rapide
- ✅ Évite la récursion immédiatement

**Inconvénients** :
- ⚠️ Tous les utilisateurs authentifiés peuvent voir/modifier tous les profils
- ⚠️ Moins sécurisé (solution temporaire)

**Utilisation** :
1. Ouvrez **Supabase Dashboard** → **SQL Editor**
2. Copiez-collez le contenu de `FIX_RLS_SIMPLE.sql`
3. Cliquez sur **"Run"**

---

## 📋 Étapes Complètes pour Résoudre le Problème

### Étape 1: Créer le Profil Admin (si pas encore fait)

Exécutez d'abord `FIX_PROFIL_ADMIN.sql` pour créer le profil admin :

```sql
-- Désactiver temporairement RLS
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Créer le profil admin
INSERT INTO profiles (
  id, email, full_name, role, entity_id, created_at, updated_at
) VALUES (
  '04b1de40-cf37-4053-b4b1-4aecf39d8778'::uuid,
  'admin@misdac.cd',
  'Administrateur National',
  'admin_national',
  NULL,
  now(),
  now()
)
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    updated_at = now();

-- Réactiver RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
```

### Étape 2: Corriger les Politiques RLS

Exécutez `FIX_RLS_RECURSION.sql` (recommandé) ou `FIX_RLS_SIMPLE.sql` (temporaire).

### Étape 3: Vérifier

```sql
-- Vérifier que le profil existe
SELECT * FROM profiles WHERE email = 'admin@misdac.cd';

-- Vérifier que les politiques sont créées
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'profiles';
```

### Étape 4: Tester

1. Rafraîchissez votre application
2. Les erreurs 500 devraient avoir disparu
3. Vous devriez pouvoir voir votre profil et accéder au dashboard

---

## 🔍 Dépannage

### Erreur: "function get_user_role does not exist"

**Solution** : La fonction n'a pas été créée. Vérifiez que vous avez exécuté tout le script `FIX_RLS_RECURSION.sql`.

### Erreur: "permission denied"

**Solution** : Utilisez `FIX_RLS_SIMPLE.sql` qui simplifie les politiques, ou désactivez temporairement RLS :

```sql
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
-- Exécutez vos requêtes
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
```

### Les erreurs persistent

**Vérifications** :
1. Le profil admin existe bien
2. Les politiques ont été recréées (vérifiez avec `SELECT * FROM pg_policies WHERE tablename = 'profiles'`)
3. Vous êtes bien connecté (vérifiez dans la console du navigateur)

**Solution** : Videz le cache du navigateur et reconnectez-vous.

---

## 📝 Notes Techniques

### Pourquoi la récursion se produit ?

Les politiques RLS utilisent `EXISTS (SELECT 1 FROM profiles ...)` pour vérifier le rôle. Quand PostgreSQL évalue cette sous-requête, il doit vérifier les politiques RLS sur `profiles`, ce qui déclenche à nouveau la même politique, créant une boucle infinie.

### Comment la fonction évite la récursion ?

La fonction `get_user_role()` utilise `SECURITY DEFINER`, ce qui signifie qu'elle s'exécute avec les privilèges du propriétaire de la fonction (généralement le super-utilisateur), contournant ainsi RLS. Cela permet de lire `profiles` sans déclencher les politiques.

### Alternative: Stocker le rôle dans le JWT

Une autre solution serait de stocker le rôle dans le JWT lors de la connexion, mais cela nécessite des modifications dans le code de l'application.

---

## 🎯 Prochaines Étapes

Après avoir résolu la récursion :

1. ✅ Testez que tout fonctionne
2. ✅ Vérifiez que le profil admin est accessible
3. ✅ Si vous avez utilisé `FIX_RLS_SIMPLE.sql`, envisagez de passer à `FIX_RLS_RECURSION.sql` pour plus de sécurité
4. ✅ Créez d'autres utilisateurs si nécessaire

---

**Date**: 2025-01-XX  
**Version**: 1.0

