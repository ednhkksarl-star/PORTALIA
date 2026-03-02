# 🔧 Solution pour les Erreurs 500 - Profil Admin Manquant

## 🐛 Problème

Vous voyez ces erreurs :
- `Failed to load resource: the server responded with a status of 500`
- `Profile not found, using basic user data`
- Erreurs 500 sur toutes les requêtes Supabase

**Cause** : L'utilisateur existe dans `auth.users` mais le profil n'existe pas dans la table `profiles`.

## ✅ Solution Rapide

### Option 1: Script SQL Direct (RECOMMANDÉ) ⭐

1. **Ouvrez Supabase Dashboard** → **SQL Editor**

2. **Copiez-collez ce script** :

```sql
-- Désactiver temporairement RLS
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Créer le profil admin
INSERT INTO profiles (
  id,
  email,
  full_name,
  role,
  entity_id,
  created_at,
  updated_at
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
SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  updated_at = now();

-- Réactiver RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
```

3. **Cliquez sur "Run"**

4. **Vérifiez** que le profil a été créé :
```sql
SELECT * FROM profiles WHERE email = 'admin@misdac.cd';
```

5. **Rafraîchissez votre application** - Les erreurs 500 devraient disparaître !

---

### Option 2: Script Node.js (Si Option 1 ne fonctionne pas)

1. **Installez les dépendances** :
```bash
cd backend/supabase
npm install @supabase/supabase-js dotenv
```

2. **Créez un fichier `.env`** :
```env
SUPABASE_URL=https://votre-projet.supabase.co
SUPABASE_SERVICE_ROLE_KEY=votre-service-role-key
```

3. **Exécutez le script** :
```bash
node CREER_ADMIN.js
```

Le script détectera automatiquement que l'utilisateur existe et créera le profil.

---

### Option 3: Via Dashboard Supabase

1. **Table Editor** → **profiles**
2. **Insert row** (ou cliquez sur "Insert" → "Insert row")
3. Remplissez :
   - **id**: `04b1de40-cf37-4053-b4b1-4aecf39d8778`
   - **email**: `admin@misdac.cd`
   - **full_name**: `Administrateur National`
   - **role**: `admin_national`
   - **entity_id**: (laissez vide)
   - **created_at**: (laissez vide, sera rempli automatiquement)
   - **updated_at**: (laissez vide, sera rempli automatiquement)
4. **Save**

⚠️ **Note** : Si vous obtenez une erreur de permission, utilisez l'**Option 1** qui désactive temporairement RLS.

---

## 🔍 Vérification

Après avoir créé le profil, vérifiez :

### 1. Le profil existe
```sql
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  u.email_confirmed_at
FROM profiles p
JOIN auth.users u ON p.id = u.id
WHERE p.email = 'admin@misdac.cd';
```

### 2. Les politiques RLS sont actives
```sql
SELECT tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'profiles';
```

### 3. Testez la connexion
- Déconnectez-vous de l'application
- Reconnectez-vous avec `admin@misdac.cd` / `Lisu@2025`
- Les erreurs 500 devraient avoir disparu

---

## 🐛 Dépannage

### Erreur: "permission denied for table profiles"
**Solution** : Utilisez l'**Option 1** qui désactive temporairement RLS.

### Erreur: "duplicate key value violates unique constraint"
**Solution** : Le profil existe déjà. Vérifiez avec :
```sql
SELECT * FROM profiles WHERE email = 'admin@misdac.cd';
```

### Erreur: "invalid input syntax for type uuid"
**Solution** : Vérifiez que l'ID utilisateur est correct. Trouvez-le avec :
```sql
SELECT id, email FROM auth.users WHERE email = 'admin@misdac.cd';
```

### Les erreurs 500 persistent après création du profil
**Vérifications** :
1. Le profil a bien le rôle `admin_national`
2. Les politiques RLS sont bien configurées
3. L'utilisateur est bien connecté (vérifiez dans la console du navigateur)

**Solution** : Videz le cache du navigateur et reconnectez-vous.

---

## 📝 Notes

- L'ID utilisateur `04b1de40-cf37-4053-b4b1-4aecf39d8778` est visible dans les erreurs de la console
- Si vous avez un autre ID utilisateur, remplacez-le dans le script
- Après création du profil, toutes les requêtes Supabase devraient fonctionner normalement

---

**Date**: 2025-01-XX  
**Version**: 1.0

