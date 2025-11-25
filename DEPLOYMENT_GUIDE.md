# 🚀 Guide de Déploiement - CorviaX

## 📦 Étape 1 : Push vers GitHub

### 1.1 Créer un dépôt sur GitHub

1. Allez sur [GitHub](https://github.com)
2. Cliquez sur le bouton **"+"** en haut à droite → **"New repository"**
3. Remplissez les informations :
   - **Repository name**: `corviax` (ou le nom de votre choix)
   - **Description**: "Système de gestion administrative pour MISDAC"
   - **Visibility**: Choisissez Public ou Private
   - **NE COCHEZ PAS** "Add a README file" (on l'a déjà)
4. Cliquez sur **"Create repository"**

### 1.2 Lier le dépôt local à GitHub

```bash
# Remplacez VOTRE_USERNAME par votre nom d'utilisateur GitHub
git remote add origin https://github.com/VOTRE_USERNAME/corviax.git

# Renommer la branche principale en main (si nécessaire)
git branch -M main

# Pousser le code vers GitHub
git push -u origin main
```

Si vous utilisez SSH :
```bash
git remote add origin git@github.com:VOTRE_USERNAME/corviax.git
git branch -M main
git push -u origin main
```

### 1.3 Vérification

Vérifiez que tout est bien poussé :
```bash
git remote -v
git status
```

## 🌐 Étape 2 : Déploiement sur Vercel

### 2.1 Préparation

Assurez-vous que votre code est bien sur GitHub avant de continuer.

### 2.2 Déploiement via le Dashboard Vercel (Recommandé)

1. **Créer un compte Vercel**
   - Allez sur [vercel.com](https://vercel.com)
   - Connectez-vous avec votre compte GitHub

2. **Importer le projet**
   - Cliquez sur **"Add New..."** → **"Project"**
   - Sélectionnez votre dépôt `corviax` depuis GitHub
   - Cliquez sur **"Import"**

3. **Configuration du projet**
   - **Framework Preset**: Create React App
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`
   - **Install Command**: `npm install`

4. **Variables d'environnement**
   - Cliquez sur **"Environment Variables"**
   - Ajoutez les variables suivantes :
     ```
     REACT_APP_SUPABASE_URL=votre_url_supabase
     REACT_APP_SUPABASE_ANON_KEY=votre_anon_key
     ```
   - Sélectionnez **Production**, **Preview**, et **Development**

5. **Déployer**
   - Cliquez sur **"Deploy"**
   - Attendez la fin du déploiement (2-3 minutes)

### 2.3 Déploiement via Vercel CLI (Alternative)

```bash
# Installer Vercel CLI globalement
npm i -g vercel

# Se connecter à Vercel
vercel login

# Aller dans le dossier frontend
cd frontend

# Déployer
vercel

# Suivre les instructions :
# - Set up and deploy? Y
# - Which scope? (Sélectionnez votre compte)
# - Link to existing project? N
# - Project name? corviax (ou votre choix)
# - Directory? ./
# - Override settings? N
```

### 2.4 Configuration des variables d'environnement (CLI)

```bash
# Dans le dossier frontend
vercel env add REACT_APP_SUPABASE_URL
# Collez votre URL Supabase
# Sélectionnez: Production, Preview, Development

vercel env add REACT_APP_SUPABASE_ANON_KEY
# Collez votre clé anonyme Supabase
# Sélectionnez: Production, Preview, Development
```

### 2.5 Redéploiement

Après avoir ajouté les variables d'environnement :
```bash
vercel --prod
```

## 🔧 Étape 3 : Configuration Supabase pour la Production

### 3.1 URLs autorisées

Dans votre dashboard Supabase :

1. Allez dans **Settings** → **API**
2. Dans **"URL Configuration"**, ajoutez :
   - Votre URL Vercel : `https://votre-projet.vercel.app`
   - URL de développement : `http://localhost:3000`

3. Allez dans **Settings** → **Auth** → **URL Configuration**
4. Ajoutez les mêmes URLs dans **"Site URL"** et **"Redirect URLs"**

### 3.2 Vérification RLS

Assurez-vous que toutes les migrations RLS sont appliquées :
- `migration_add_entities_rls.sql`
- `migration_fix_rls_clean.sql`
- `migration_add_service_status.sql`

## 📝 Étape 4 : Déploiement du Backend (Optionnel)

Si vous avez besoin du backend (pour certaines fonctionnalités) :

### Option 1 : Railway

1. Allez sur [railway.app](https://railway.app)
2. Créez un compte et connectez votre GitHub
3. Cliquez sur **"New Project"** → **"Deploy from GitHub repo"**
4. Sélectionnez votre dépôt
5. Configurez :
   - **Root Directory**: `backend`
   - **Start Command**: `npm start`
6. Ajoutez les variables d'environnement dans **Variables**

### Option 2 : Render

1. Allez sur [render.com](https://render.com)
2. Créez un compte
3. Cliquez sur **"New +"** → **"Web Service"**
4. Connectez votre dépôt GitHub
5. Configurez :
   - **Name**: corviax-backend
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
6. Ajoutez les variables d'environnement

## ✅ Vérification Post-Déploiement

1. **Testez l'application** :
   - Visitez votre URL Vercel
   - Testez la connexion
   - Vérifiez que les données se chargent

2. **Vérifiez les logs** :
   - Dashboard Vercel → **Deployments** → Cliquez sur un déploiement → **Logs**
   - Vérifiez qu'il n'y a pas d'erreurs

3. **Testez les fonctionnalités** :
   - Connexion/Déconnexion
   - Création de visiteurs/courriers
   - Recherche
   - Export
   - Statistiques

## 🔄 Mises à jour Futures

Pour mettre à jour l'application après des modifications :

```bash
# Faire vos modifications
git add .
git commit -m "Description des modifications"
git push origin main
```

Vercel redéploiera automatiquement votre application !

## 🆘 Dépannage

### Erreur : Variables d'environnement manquantes
- Vérifiez que toutes les variables sont bien configurées dans Vercel
- Redéployez après avoir ajouté les variables

### Erreur : CORS
- Vérifiez les URLs autorisées dans Supabase
- Ajoutez votre URL Vercel dans les settings Supabase

### Erreur : Build failed
- Vérifiez les logs dans Vercel
- Assurez-vous que toutes les dépendances sont dans `package.json`
- Vérifiez que le build fonctionne localement : `npm run build`

## 📞 Support

Pour toute question ou problème, consultez :
- [Documentation Vercel](https://vercel.com/docs)
- [Documentation Supabase](https://supabase.com/docs)
- [Documentation React](https://react.dev)


