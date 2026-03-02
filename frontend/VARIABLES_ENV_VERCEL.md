# 🔐 Variables d'Environnement pour Vercel

## Variables Obligatoires

### 1. SUPABASE_URL
```
https://votre-projet.supabase.co
```
Récupérez depuis votre dashboard Supabase → Settings → API

### 2. SUPABASE_ANON_KEY
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
Clé publique (anon key) depuis Supabase Dashboard → Settings → API

### 3. SUPABASE_SERVICE_ROLE_KEY
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
⚠️ **SECRÈTE** - Clé service role depuis Supabase Dashboard → Settings → API
**Ne JAMAIS exposer dans le frontend !**

## Variables Optionnelles

### 4. ADMIN_PASSWORD
```
VotreMotDePasseAdmin123!
```
Mot de passe administrateur pour l'authentification (si utilisé)

### 5. DB_ENCRYPTION_KEY
```
kcvR0oOG+SWoZEQzPhT7NSBTGSTuuSCmIM3ocRqbTQU=
```
**Clé générée automatiquement** - Utilisée pour chiffrer les exports

⚠️ **IMPORTANT** : Ce n'est PAS `VERCEL_OIDC_TOKEN` !
- `VERCEL_OIDC_TOKEN` = Token OAuth généré par Vercel (automatique)
- `DB_ENCRYPTION_KEY` = Votre clé de chiffrement (à créer vous-même)

### 6. NODE_ENV
```
production
```
Environnement Node.js (optionnel, Vercel le définit automatiquement)

## 🔧 Comment Ajouter dans Vercel

1. Allez sur : https://vercel.com/dashboard
2. Sélectionnez votre projet **trigest**
3. **Settings** → **Environment Variables**
4. Cliquez sur **Add New**
5. Ajoutez chaque variable pour **Production**, **Preview**, et **Development**
6. Cliquez sur **Save**

## 🎯 Clé de Chiffrement Générée

Une clé sécurisée a été générée pour vous :
```
kcvR0oOG+SWoZEQzPhT7NSBTGSTuuSCmIM3ocRqbTQU=
```

Copiez cette valeur pour la variable `DB_ENCRYPTION_KEY` dans Vercel.

