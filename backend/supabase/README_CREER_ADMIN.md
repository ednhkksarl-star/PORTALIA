# 🔐 Scripts pour Créer l'Utilisateur Admin National

## 📋 Informations de l'Admin

- **Email**: `admin@misdac.cd`
- **Mot de passe**: `Lisu@2025`
- **Rôle**: `admin_national`
- **Nom complet**: Administrateur National

## 🚀 Méthodes Disponibles

### Méthode 1: Script Node.js (RECOMMANDÉ) ⭐

Le script `CREER_ADMIN.js` utilise l'API Supabase Admin pour créer l'utilisateur de manière sécurisée.

#### Prérequis

1. **Installer les dépendances**:
```bash
cd backend/supabase
npm install @supabase/supabase-js dotenv
```

2. **Créer un fichier `.env`** dans `backend/supabase/`:
```env
SUPABASE_URL=https://votre-projet.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

⚠️ **IMPORTANT**: Utilisez la **Service Role Key** (pas l'anon key) !
- Trouvez-la dans: Supabase Dashboard → Settings → API → `service_role` key

#### Exécution

```bash
cd backend/supabase
node CREER_ADMIN.js
```

#### Résultat attendu

```
🚀 Création de l'utilisateur admin...
   Email: admin@misdac.cd
   Rôle: admin_national

📝 Création de l'utilisateur dans auth.users...
✅ Utilisateur créé dans auth.users
   ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

📝 Création du profil...
✅ Profil créé avec succès!

🎉 Utilisateur admin créé avec succès!

📋 Informations de connexion:
   Email: admin@misdac.cd
   Mot de passe: Lisu@2025
   Rôle: admin_national
```

---

### Méthode 2: Via Supabase Dashboard (Simple)

1. **Connectez-vous** à votre projet Supabase
   - Allez sur https://supabase.com/dashboard

2. **Créez l'utilisateur**
   - Menu gauche → **Authentication** → **Users**
   - Cliquez sur **"Add user"** → **"Create new user"**
   - Remplissez:
     - **Email**: `admin@misdac.cd`
     - **Password**: `Lisu@2025`
     - ✅ **Auto Confirm User** (cocher cette case)
   - Cliquez sur **"Create user"**

3. **Créez le profil** (via SQL Editor)
   - Menu gauche → **SQL Editor**
   - Copiez-collez ce script:

```sql
-- Créer le profil pour l'utilisateur admin
DO $$
DECLARE
  admin_user_id uuid;
  admin_email text := 'admin@misdac.cd';
BEGIN
  -- Récupérer l'ID de l'utilisateur depuis auth.users
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = admin_email;
  
  IF admin_user_id IS NOT NULL THEN
    -- Créer ou mettre à jour le profil
    INSERT INTO profiles (
      id,
      email,
      full_name,
      role,
      entity_id,
      created_at,
      updated_at
    ) VALUES (
      admin_user_id,
      admin_email,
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
    
    RAISE NOTICE '✅ Profil admin créé/mis à jour!';
  ELSE
    RAISE NOTICE '❌ Utilisateur non trouvé dans auth.users.';
  END IF;
END $$;
```

   - Cliquez sur **"Run"**

---

### Méthode 3: Script SQL Direct (Avancé)

Le script `CREER_ADMIN.sql` tente de créer l'utilisateur directement via SQL.

⚠️ **ATTENTION**: Cette méthode peut ne pas fonctionner selon votre configuration Supabase car:
- Elle nécessite l'extension `pgcrypto`
- Elle nécessite des permissions spéciales sur `auth.users`
- Le hashage du mot de passe peut ne pas être compatible

#### Utilisation

1. Allez dans **SQL Editor** dans Supabase Dashboard
2. Copiez-collez le contenu de `CREER_ADMIN.sql`
3. Exécutez le script

#### Si ça ne fonctionne pas

Utilisez plutôt la **Méthode 1** (script Node.js) ou la **Méthode 2** (Dashboard).

---

## ✅ Vérification

Après avoir créé l'utilisateur, vérifiez qu'il existe:

### Via SQL Editor

```sql
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at,
  p.full_name,
  p.role,
  p.entity_id
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email = 'admin@misdac.cd';
```

### Via Dashboard

1. **Authentication** → **Users** → Vérifiez que `admin@misdac.cd` existe
2. **Table Editor** → **profiles** → Vérifiez que le profil existe avec `role = 'admin_national'`

---

## 🔧 Dépannage

### Erreur: "SUPABASE_SERVICE_ROLE_KEY must be defined"

**Solution**: Créez un fichier `.env` avec vos variables Supabase.

### Erreur: "User already exists"

**Solution**: Le script détecte automatiquement si l'utilisateur existe et met à jour le profil. C'est normal.

### Erreur: "Permission denied" (SQL)

**Solution**: Utilisez la **Méthode 1** (script Node.js) qui utilise l'API Admin.

### L'utilisateur existe mais ne peut pas se connecter

**Vérifications**:
1. L'email est confirmé (`email_confirmed_at` n'est pas NULL)
2. Le profil existe dans la table `profiles`
3. Le rôle est bien `admin_national`

**Solution**: Si l'email n'est pas confirmé, utilisez le Dashboard pour confirmer manuellement ou recréez l'utilisateur avec "Auto Confirm" activé.

---

## 📝 Notes Importantes

1. **Service Role Key**: ⚠️ Ne partagez JAMAIS votre Service Role Key publiquement. Elle donne un accès complet à votre base de données.

2. **Mot de passe**: Changez le mot de passe après la première connexion si nécessaire.

3. **Sécurité**: L'admin national a accès complet à toutes les données. Utilisez ce compte avec précaution.

4. **Premier utilisateur**: Si c'est le premier utilisateur de votre application, créez-le avant de configurer les autres utilisateurs.

---

## 🎯 Prochaines Étapes

Après avoir créé l'admin:

1. ✅ Connectez-vous avec `admin@misdac.cd` / `Lisu@2025`
2. ✅ Vérifiez que vous avez accès à toutes les fonctionnalités
3. ✅ Créez d'autres utilisateurs si nécessaire
4. ✅ Configurez les entités (services, provinces, etc.)

---

**Date**: 2025-01-XX  
**Version**: 1.0

