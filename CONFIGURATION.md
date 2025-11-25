# Guide de Configuration - CorviaX

## 1. Configuration de Supabase

### Étape 1 : Créer un projet Supabase
1. Allez sur [supabase.com](https://supabase.com)
2. Créez un nouveau projet
3. Notez votre **Project URL** et **anon public key**

### Étape 2 : Configurer le fichier .env
Créez le fichier `frontend/.env` avec :
```env
REACT_APP_SUPABASE_URL=https://votre-projet.supabase.co
REACT_APP_SUPABASE_ANON_KEY=votre-cle-anon-publique-ici
```

### Étape 3 : Exécuter le schéma SQL
1. Dans Supabase, allez dans **SQL Editor**
2. Copiez le contenu de `backend/supabase/schema.sql`
3. Exécutez le script

### Étape 4 : Créer votre premier utilisateur

#### Option A : Via l'interface Supabase (Recommandé)
1. Allez dans **Authentication** → **Users**
2. Cliquez sur **Add user** → **Create new user**
3. Remplissez :
   - **Email** : `admin@misdac.cd` (ou votre email)
   - **Password** : Choisissez un mot de passe sécurisé
   - **Auto Confirm User** : ✅ Cochez cette case
4. Cliquez sur **Create user**

#### Option B : Via SQL
Exécutez ce SQL dans l'éditeur Supabase :
```sql
-- Créer un utilisateur admin
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@misdac.cd',
  crypt('VotreMotDePasse123!', gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  NOW(),
  NOW(),
  '',
  '',
  '',
  ''
);
```

### Étape 5 : Créer le profil de l'utilisateur
Après avoir créé l'utilisateur, créez son profil :
```sql
-- Récupérer l'ID de l'utilisateur créé
SELECT id, email FROM auth.users WHERE email = 'admin@misdac.cd';

-- Créer le profil (remplacez 'USER_ID_ICI' par l'ID récupéré)
INSERT INTO public.profiles (id, email, full_name, role, entity_id)
VALUES (
  'USER_ID_ICI',
  'admin@misdac.cd',
  'Administrateur Principal',
  'admin_national',
  NULL
);
```

## 2. Connexion à l'application

Une fois l'utilisateur créé :
1. Allez sur `http://localhost:3001/login`
2. Connectez-vous avec :
   - **Email** : `admin@misdac.cd`
   - **Mot de passe** : Celui que vous avez défini

## 3. Créer une entité (Optionnel)

Pour tester le système décentralisé :
```sql
-- Créer une entité
INSERT INTO public.entities (name, type, parent_id)
VALUES ('Direction Provinciale', 'direction', NULL);

-- Mettre à jour le profil avec l'entité
UPDATE public.profiles 
SET entity_id = (SELECT id FROM entities WHERE name = 'Direction Provinciale')
WHERE email = 'admin@misdac.cd';
```

## 4. Dépannage

### Erreur "supabaseUrl is required"
- Vérifiez que le fichier `.env` existe dans `frontend/`
- Vérifiez que les variables commencent par `REACT_APP_`
- Redémarrez le serveur de développement (`npm start`)

### Erreur de connexion
- Vérifiez que l'utilisateur existe dans **Authentication** → **Users**
- Vérifiez que **Email Confirm** est coché
- Vérifiez que le profil existe dans la table `profiles`

### Logo ne s'affiche pas
- Faites **Ctrl+Shift+R** pour vider le cache
- Vérifiez que les logos sont dans `frontend/public/assets/`
