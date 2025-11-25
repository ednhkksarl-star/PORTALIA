# 🔧 Créer le Profil Manuellement si l'Erreur Persiste

## ❌ Problème

Si vous voyez toujours "Profile not found", cela signifie que votre utilisateur n'a pas de profil dans la table `profiles`.

## ✅ Solution : Créer le Profil Manuellement

### Étape 1 : Trouver votre User ID

1. Allez dans **Supabase Dashboard → Authentication → Users**
2. Trouvez votre utilisateur (admin@misdac.cd)
3. Copiez l'**User UID** (l'ID de l'utilisateur)

### Étape 2 : Créer le Profil via SQL

1. Allez dans **Supabase Dashboard → SQL Editor**
2. Exécutez cette requête (remplacez `VOTRE_USER_ID` par l'ID copié) :

```sql
-- Créer le profil pour votre utilisateur
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'VOTRE_USER_ID',  -- Remplacez par votre User UID
  'admin@misdac.cd',  -- Votre email
  'Administrateur Principal',  -- Votre nom
  'admin_national'  -- Votre rôle
)
ON CONFLICT (id) DO UPDATE
SET 
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role;
```

### Étape 3 : Vérifier

Exécutez cette requête pour vérifier que le profil est créé :

```sql
SELECT id, email, full_name, role 
FROM profiles 
WHERE email = 'admin@misdac.cd';
```

Vous devriez voir votre profil.

### Étape 4 : Recharger l'Application

1. Rechargez votre application
2. Les erreurs "Profile not found" devraient disparaître

## 🔍 Alternative : Créer le Profil via l'Interface

Si vous préférez utiliser l'interface :

1. Allez dans **Administration → Utilisateurs**
2. Cliquez sur **"+ Nouvel Utilisateur"**
3. Remplissez le formulaire avec :
   - Email : `admin@misdac.cd`
   - Nom complet : Votre nom
   - Rôle : `admin_national`
4. Cliquez sur **"Créer"**

⚠️ **Note** : Si cela échoue à cause des politiques RLS, utilisez d'abord la méthode SQL ci-dessus.

## 📝 Script Complet pour Créer Plusieurs Profils

Si vous avez plusieurs utilisateurs sans profils :

```sql
-- Créer des profils pour tous les utilisateurs Auth qui n'ont pas de profil
INSERT INTO profiles (id, email, full_name, role)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', au.email) as full_name,
  COALESCE(au.raw_user_meta_data->>'role', 'agent_accueil') as role
FROM auth.users au
LEFT JOIN profiles p ON p.id = au.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;
```

Ce script créera automatiquement des profils pour tous les utilisateurs Auth qui n'ont pas encore de profil.

