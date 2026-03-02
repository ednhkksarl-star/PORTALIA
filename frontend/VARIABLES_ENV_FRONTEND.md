# 🔐 Variables d'Environnement Frontend (React)

## ⚠️ IMPORTANT : Préfixe REACT_APP_

Les variables d'environnement pour React doivent avoir le préfixe **`REACT_APP_`** pour être accessibles dans le code frontend.

## 📋 Variables Obligatoires pour le Frontend

Dans **Vercel Dashboard** → **Settings** → **Environment Variables**, ajoutez :

### 1. REACT_APP_SUPABASE_URL
```
https://zhvfdphjgfnxxarhullp.supabase.co
```
Votre URL Supabase (sans `/auth/v1/`)

### 2. REACT_APP_SUPABASE_ANON_KEY
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
Clé publique (anon key) depuis Supabase Dashboard → Settings → API

## 🔧 Variables Backend (pour les Serverless Functions)

Ces variables sont utilisées dans `/api/*` et **N'ONT PAS** besoin du préfixe `REACT_APP_` :

### SUPABASE_URL
```
https://zhvfdphjgfnxxarhullp.supabase.co
```

### SUPABASE_ANON_KEY
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### SUPABASE_SERVICE_ROLE_KEY
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
⚠️ **SECRÈTE** - Utilisée uniquement dans les Serverless Functions

## 🎯 Configuration dans Vercel

### Pour le Frontend (variables REACT_APP_)

1. Allez sur : https://vercel.com/dashboard
2. Sélectionnez votre projet **trigest**
3. **Settings** → **Environment Variables**
4. Ajoutez :
   - Variable: `REACT_APP_SUPABASE_URL`
   - Valeur: `https://zhvfdphjgfnxxarhullp.supabase.co`
   - Environnements: ✅ Production, ✅ Preview, ✅ Development

5. Répétez pour `REACT_APP_SUPABASE_ANON_KEY`

### Pour les Serverless Functions (sans préfixe)

Ajoutez aussi les variables sans préfixe pour vos fonctions API :
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## ✅ Vérification

Après avoir ajouté les variables, **redéployez** :
```bash
cd frontend
vercel --prod --yes
```

## 🐛 Erreur 400 sur Supabase Auth

Si vous obtenez une erreur 400 sur `/auth/v1/token?grant_type=password`, vérifiez :

1. ✅ `REACT_APP_SUPABASE_URL` est bien configurée (sans `/auth/v1/`)
2. ✅ `REACT_APP_SUPABASE_ANON_KEY` est bien configurée
3. ✅ Les variables sont ajoutées pour **Production**
4. ✅ Le projet a été redéployé après avoir ajouté les variables

