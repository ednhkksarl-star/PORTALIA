# 🔧 Guide de Configuration Supabase Auth

## 📍 Où configurer les paramètres d'authentification

### 1. Configuration "Enable email signup" et "Auto Confirm User"

#### Étape 1 : Accéder aux paramètres d'authentification

1. Connectez-vous à votre projet Supabase : [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Sélectionnez votre projet **CorviaX**
3. Dans le menu de gauche, cliquez sur **"Authentication"** (icône de clé)
4. Cliquez sur **"Sign In / Providers"** dans le sous-menu

#### Étape 2 : Configurer les paramètres

Vous êtes maintenant dans la section **"Sign In / Providers"** → **"Supabase Auth"**

**Section "User Signups"** :

1. **"Allow new users to sign up"**
   - ✅ **Activez** ce toggle (doit être vert/ON)
   - Description : "If this is disabled, new users will not be able to sign up to your application"
   - **C'est l'équivalent de "Enable email signup"**

2. **"Confirm email"**
   - ⚠️ **Désactivez** ce toggle pour activer "Auto Confirm User"
   - Si le toggle est **ON** (vert) : Les utilisateurs doivent confirmer leur email
   - Si le toggle est **OFF** (gris) : Les utilisateurs sont automatiquement confirmés (Auto Confirm User)
   - **Pour que la création automatique fonctionne, désactivez ce toggle**

3. Cliquez sur **"Save changes"** en bas à droite

#### Résumé visuel :

```
Authentication → Sign In / Providers → Supabase Auth

Section "User Signups" :
┌─────────────────────────────────────────────────┐
│ Allow new users to sign up          [ON] ✅     │
│ Allow manual linking                [OFF]       │
│ Allow anonymous sign-ins            [OFF]       │
│ Confirm email                       [OFF] ✅    │ ← Désactiver pour Auto Confirm
└─────────────────────────────────────────────────┘

[Save changes] ← Cliquer ici
```

### 2. Récupérer la Service Role Key

#### Étape 1 : Accéder aux paramètres API

1. Dans votre projet Supabase, cliquez sur l'icône **⚙️ Settings** (en bas du menu de gauche)
2. Cliquez sur **"API"** dans le menu Settings

#### Étape 2 : Trouver la Service Role Key

Vous verrez deux clés :

1. **anon public** (clé publique)
   - C'est celle que vous utilisez déjà dans `.env`
   - Visible et utilisable côté client
   - ⚠️ **Ne pas utiliser pour créer des utilisateurs**

2. **service_role** (clé secrète)
   - C'est la clé que vous devez utiliser pour l'API Admin
   - ⚠️ **NE JAMAIS exposer côté client !**
   - Utilisez-la uniquement dans :
     - Edge Functions Supabase
     - Backend Node.js
     - Scripts serveur

#### Résumé visuel :

```
Settings → API

┌─────────────────────────────────────────────┐
│ Project API keys                            │
├─────────────────────────────────────────────┤
│ anon public                                 │
│ eyJhbGc... (déjà dans .env)                 │
│                                             │
│ service_role                                │
│ eyJhbGc... ← COPIER CETTE CLÉ               │
│ ⚠️ Secret - never expose in client-side code│
└─────────────────────────────────────────────┘
```

## 🎯 Configuration Recommandée pour CorviaX

### Pour la création automatique d'utilisateurs :

1. **Authentication → Sign In / Providers → Supabase Auth** :
   - ✅ **Allow new users to sign up** : **ON**
   - ❌ **Confirm email** : **OFF** (pour Auto Confirm User)

2. **Settings → API** :
   - Notez la **service_role** key (pour usage futur si besoin d'Edge Function)

## 📝 Notes Importantes

### Pourquoi désactiver "Confirm email" ?

- Si activé : L'utilisateur créé reçoit un email de confirmation et doit cliquer sur le lien avant de pouvoir se connecter
- Si désactivé : L'utilisateur est automatiquement confirmé et peut se connecter immédiatement avec le mot de passe fourni

### Sécurité de la Service Role Key

⚠️ **IMPORTANT** : La clé `service_role` :
- Bypasse toutes les politiques RLS (Row Level Security)
- Donne un accès complet à votre base de données
- **NE JAMAIS** :
  - L'exposer dans le code frontend
  - La commiter dans Git
  - La partager publiquement
- **UTILISER UNIQUEMENT** :
  - Dans les Edge Functions Supabase
  - Dans votre backend Node.js (variables d'environnement)
  - Dans des scripts serveur sécurisés

## ✅ Vérification

Après configuration :

1. Testez la création d'un utilisateur dans l'interface
2. L'utilisateur devrait être créé dans Supabase Auth
3. Le mot de passe généré devrait être affiché
4. L'utilisateur devrait pouvoir se connecter immédiatement (si "Confirm email" est OFF)

## 🔗 Liens Utiles

- Dashboard Supabase : https://supabase.com/dashboard
- Documentation Auth : https://supabase.com/docs/guides/auth
- Edge Functions : https://supabase.com/docs/guides/functions

