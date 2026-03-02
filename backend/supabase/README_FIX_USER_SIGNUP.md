# 🔧 Solution pour l'Erreur "Database error saving new user"

## 🐛 Problème

Erreur : `Database error saving new user` lors de la création d'un utilisateur

**Causes possibles** :
1. **Trigger manquant** : Pas de trigger automatique pour créer le profil lors de la création d'un utilisateur
2. **Politiques RLS** : Les politiques RLS bloquent la création du profil
3. **Contrainte de base de données** : Une contrainte échoue lors de la création

## ✅ Solution

### Étape 1: Exécuter le Script SQL

1. Ouvrez **Supabase Dashboard** → **SQL Editor**
2. Copiez-collez le contenu de `FIX_USER_SIGNUP.sql`
3. Cliquez sur **"Run"**

Ce script va :
- ✅ Créer une fonction `handle_new_user()` qui crée automatiquement le profil
- ✅ Créer un trigger sur `auth.users` qui appelle cette fonction
- ✅ S'assurer que les politiques RLS permettent la création
- ✅ Vérifier que tout est correctement configuré

### Étape 2: Vérifier le Trigger

Après avoir exécuté le script, vérifiez que le trigger existe :

```sql
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND trigger_schema = 'auth';
```

Vous devriez voir `on_auth_user_created`.

### Étape 3: Tester la Création

1. Retournez dans votre application
2. Essayez de créer un nouvel utilisateur
3. L'erreur devrait avoir disparu et le profil devrait être créé automatiquement !

## 🔍 Dépannage

### L'erreur persiste

**Vérifications** :
1. Le trigger existe-t-il ?
   ```sql
   SELECT * FROM information_schema.triggers 
   WHERE trigger_name = 'on_auth_user_created';
   ```

2. La fonction existe-t-elle ?
   ```sql
   SELECT * FROM information_schema.routines 
   WHERE routine_name = 'handle_new_user';
   ```

3. Les politiques RLS permettent-elles l'insertion ?
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'profiles' 
   AND cmd = 'INSERT';
   ```

### Erreur: "function handle_new_user() does not exist"

**Solution** : Vérifiez que vous avez exécuté tout le script `FIX_USER_SIGNUP.sql`, notamment la partie qui crée la fonction.

### Erreur: "permission denied"

**Solution** : La fonction utilise `SECURITY DEFINER` qui devrait contourner RLS. Si vous avez toujours des erreurs, vérifiez que :
1. La fonction est bien créée avec `SECURITY DEFINER`
2. Le propriétaire de la fonction a les permissions nécessaires

### Le profil n'est pas créé automatiquement

**Vérifications** :
1. Le trigger s'exécute-t-il ?
   - Vérifiez les logs Supabase pour voir si le trigger est appelé
   - Vérifiez s'il y a des erreurs dans les logs

2. Les métadonnées sont-elles correctes ?
   - Le trigger utilise `raw_user_meta_data->>'full_name'` et `raw_user_meta_data->>'role'`
   - Si ces valeurs ne sont pas fournies, le trigger utilise des valeurs par défaut

## 📝 Notes Techniques

### Comment ça fonctionne ?

1. **Création de l'utilisateur** : Quand `auth.signUp()` est appelé, Supabase crée un utilisateur dans `auth.users`
2. **Trigger automatique** : Le trigger `on_auth_user_created` s'exécute **après** l'insertion
3. **Création du profil** : La fonction `handle_new_user()` crée automatiquement un profil dans `profiles`
4. **Contournement RLS** : La fonction utilise `SECURITY DEFINER`, ce qui lui permet de contourner RLS

### Pourquoi SECURITY DEFINER ?

`SECURITY DEFINER` permet à la fonction de s'exécuter avec les privilèges du propriétaire de la fonction (généralement le super-utilisateur), contournant ainsi RLS. C'est nécessaire car :
- L'utilisateur vient d'être créé et n'a peut-être pas encore de profil
- Les politiques RLS peuvent bloquer la création du profil
- Le trigger doit pouvoir créer le profil même si l'utilisateur n'a pas encore les permissions

### Métadonnées utilisateur

Le trigger récupère les informations depuis `raw_user_meta_data` :
- `full_name` : Nom complet de l'utilisateur
- `role` : Rôle de l'utilisateur

Si ces valeurs ne sont pas fournies lors de la création, le trigger utilise :
- `full_name` : L'email de l'utilisateur
- `role` : `'agent_accueil'` (rôle par défaut)

## 🎯 Alternative : Création manuelle du profil

Si vous préférez créer le profil manuellement dans votre code (comme dans `createUserComplete`), vous pouvez désactiver le trigger :

```sql
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
```

Mais dans ce cas, assurez-vous que votre code crée toujours le profil après la création de l'utilisateur.

---

**Date**: 2025-01-XX  
**Version**: 1.0

