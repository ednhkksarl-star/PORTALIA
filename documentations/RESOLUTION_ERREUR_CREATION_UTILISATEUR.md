# 🔧 Résolution des Erreurs de Création d'Utilisateur

## 🐛 Problèmes Identifiés

### 1. Erreur 409 : "duplicate key value violates unique constraint profiles_pkey"

**Cause** : Un profil avec le même ID existe déjà dans la table `profiles`. Cela peut arriver si :
- Un trigger crée automatiquement le profil lors de la création dans `auth.users`
- Le code essaie aussi de créer le profil manuellement
- Une tentative précédente a créé l'utilisateur mais échoué sur le profil

### 2. Erreur 429 : "For security purposes, you can only request this after X seconds"

**Cause** : Rate limiting de Supabase. L'API client (`auth.signUp`) limite le nombre de requêtes par période pour éviter les abus.

## ✅ Solutions Implémentées

### Solution 1 : Utiliser l'API Backend au lieu de l'API Client

Un nouvel endpoint `/api/users/create` a été créé qui :
- ✅ Utilise l'API Admin de Supabase (pas de rate limiting)
- ✅ Gère automatiquement les conflits de profil (UPSERT)
- ✅ Confirme automatiquement l'email
- ✅ Génère un mot de passe sécurisé si non fourni

### Solution 2 : Gestion Intelligente des Conflits

Le code vérifie maintenant :
1. Si l'utilisateur existe déjà dans `auth.users`
2. Si le profil existe déjà
3. Utilise UPSERT pour mettre à jour le profil si nécessaire

## 📝 Fichiers Modifiés

### 1. `frontend/api/users/create.js` (NOUVEAU)
Endpoint backend pour créer des utilisateurs avec l'API Admin.

### 2. `frontend/src/services/adminService.js` (MODIFIÉ)
La fonction `createUserComplete` utilise maintenant l'API backend au lieu de `auth.signUp`.

## 🚀 Utilisation

Le code frontend n'a pas besoin d'être modifié. La fonction `createUserComplete` fonctionne de la même manière mais utilise maintenant l'API backend en interne.

```javascript
import { createUserComplete } from '../services/adminService';

const result = await createUserComplete({
  email: 'user@example.com',
  password: 'optional-password', // Optionnel
  full_name: 'John Doe',
  role: 'agent_accueil',
  entity_id: null // Optionnel
});

// result.password contient le mot de passe généré si non fourni
```

## 🔍 Vérification

### Tester la Création d'Utilisateur

1. Allez dans l'interface de création d'utilisateur
2. Remplissez le formulaire
3. Cliquez sur "Créer"
4. L'utilisateur devrait être créé sans erreur

### Vérifier dans Supabase

```sql
-- Vérifier l'utilisateur dans auth.users
SELECT id, email, email_confirmed_at, created_at
FROM auth.users
WHERE email = 'votre-email@exemple.com';

-- Vérifier le profil
SELECT id, email, full_name, role, entity_id
FROM profiles
WHERE email = 'votre-email@exemple.com';
```

## 🆘 Dépannage

### L'erreur 409 persiste

Si vous voyez encore l'erreur 409, cela signifie qu'un profil existe déjà. Le code devrait maintenant gérer cela automatiquement, mais vous pouvez :

1. **Vérifier manuellement** :
```sql
SELECT * FROM profiles WHERE email = 'votre-email@exemple.com';
```

2. **Supprimer le profil si nécessaire** :
```sql
DELETE FROM profiles WHERE email = 'votre-email@exemple.com';
-- Puis réessayez la création
```

### L'erreur 429 persiste

Si vous voyez encore l'erreur 429 :
- Attendez 60 secondes avant de réessayer
- L'endpoint `/api/users/create` utilise l'API Admin qui n'a pas de rate limiting, donc cela ne devrait plus arriver

### L'utilisateur est créé mais le profil n'existe pas

Si l'utilisateur existe dans `auth.users` mais pas dans `profiles` :

1. **Vérifier le trigger** :
```sql
SELECT * FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';
```

2. **Créer le profil manuellement** :
```sql
INSERT INTO profiles (id, email, full_name, role, entity_id)
SELECT 
  id,
  email,
  raw_user_meta_data->>'full_name' as full_name,
  raw_user_meta_data->>'role' as role,
  NULL as entity_id
FROM auth.users
WHERE email = 'votre-email@exemple.com'
AND id NOT IN (SELECT id FROM profiles);
```

## 📚 Ressources

- [Documentation Supabase Admin API](https://supabase.com/docs/reference/javascript/auth-admin-api)
- [Gestion des Conflits PostgreSQL](https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT)

