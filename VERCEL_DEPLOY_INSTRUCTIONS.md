# 🚀 Instructions de Déploiement Vercel

## Méthode 1 : Déploiement via Dashboard Vercel (Recommandé) ⭐

### Étape 1 : Préparer votre dépôt GitHub

Assurez-vous que votre code est bien poussé sur GitHub (voir `GITHUB_PUSH_INSTRUCTIONS.md`).

### Étape 2 : Créer un compte Vercel

1. Allez sur [vercel.com](https://vercel.com)
2. Cliquez sur **"Sign Up"**
3. Choisissez **"Continue with GitHub"** pour connecter votre compte GitHub
4. Autorisez Vercel à accéder à vos dépôts

### Étape 3 : Importer le projet

1. Dans le dashboard Vercel, cliquez sur **"Add New..."** → **"Project"**
2. Vous verrez la liste de vos dépôts GitHub
3. Trouvez et cliquez sur **"corviax"** (ou le nom de votre dépôt)
4. Cliquez sur **"Import"**

### Étape 4 : Configurer le projet

Vercel détectera automatiquement que c'est un projet React, mais vérifiez ces paramètres :

- **Framework Preset**: `Create React App` (détecté automatiquement)
- **Root Directory**: `frontend` ⚠️ **IMPORTANT**
- **Build Command**: `npm run build` (par défaut)
- **Output Directory**: `build` (par défaut)
- **Install Command**: `npm install` (par défaut)

### Étape 5 : Ajouter les variables d'environnement

**AVANT de cliquer sur "Deploy", ajoutez les variables d'environnement :**

1. Cliquez sur **"Environment Variables"**
2. Ajoutez les variables suivantes :

   **Variable 1 :**
   - **Name**: `REACT_APP_SUPABASE_URL`
   - **Value**: Votre URL Supabase (ex: `https://xxxxx.supabase.co`)
   - **Environments**: Cochez ✅ Production, ✅ Preview, ✅ Development

   **Variable 2 :**
   - **Name**: `REACT_APP_SUPABASE_ANON_KEY`
   - **Value**: Votre clé anonyme Supabase
   - **Environments**: Cochez ✅ Production, ✅ Preview, ✅ Development

3. Cliquez sur **"Save"** pour chaque variable

### Étape 6 : Déployer

1. Cliquez sur **"Deploy"**
2. Attendez 2-3 minutes que le déploiement se termine
3. Une fois terminé, vous verrez votre URL : `https://corviax-xxxxx.vercel.app`

### Étape 7 : Configurer Supabase pour la production

1. Allez dans votre dashboard Supabase
2. **Settings** → **API** → **URL Configuration**
3. Ajoutez votre URL Vercel dans **"Allowed URLs"** :
   ```
   https://corviax-xxxxx.vercel.app
   https://*.vercel.app
   ```

4. **Settings** → **Auth** → **URL Configuration**
5. Ajoutez dans **"Site URL"** :
   ```
   https://corviax-xxxxx.vercel.app
   ```

6. Ajoutez dans **"Redirect URLs"** :
   ```
   https://corviax-xxxxx.vercel.app/*
   ```

## Méthode 2 : Déploiement via Vercel CLI

### Étape 1 : Installer Vercel CLI

```bash
npm install -g vercel
```

### Étape 2 : Se connecter

```bash
vercel login
```

Suivez les instructions pour vous connecter avec votre compte GitHub.

### Étape 3 : Aller dans le dossier frontend

```bash
cd frontend
```

### Étape 4 : Déployer

```bash
vercel
```

Répondez aux questions :
- **Set up and deploy?** → `Y`
- **Which scope?** → Sélectionnez votre compte
- **Link to existing project?** → `N` (pour la première fois)
- **Project name?** → `corviax` (ou votre choix)
- **Directory?** → `./` (point actuel)
- **Override settings?** → `N`

### Étape 5 : Ajouter les variables d'environnement

```bash
# Ajouter REACT_APP_SUPABASE_URL
vercel env add REACT_APP_SUPABASE_URL
# Collez votre URL Supabase
# Sélectionnez: Production, Preview, Development

# Ajouter REACT_APP_SUPABASE_ANON_KEY
vercel env add REACT_APP_SUPABASE_ANON_KEY
# Collez votre clé anonyme Supabase
# Sélectionnez: Production, Preview, Development
```

### Étape 6 : Redéployer avec les variables

```bash
vercel --prod
```

## 🔄 Mises à jour automatiques

Une fois connecté à GitHub, Vercel redéploiera automatiquement votre application à chaque `git push` sur la branche `main` !

Pour pousser des modifications :

```bash
git add .
git commit -m "Vos modifications"
git push origin main
```

Vercel détectera automatiquement le push et redéploiera.

## 📊 Vérifier les déploiements

1. Allez sur votre dashboard Vercel
2. Cliquez sur votre projet
3. Onglet **"Deployments"** pour voir l'historique
4. Cliquez sur un déploiement pour voir les logs

## ⚠️ Dépannage

### Erreur : "Build failed"

1. Vérifiez les logs dans Vercel
2. Assurez-vous que le build fonctionne localement :
   ```bash
   cd frontend
   npm run build
   ```
3. Vérifiez que toutes les dépendances sont dans `package.json`

### Erreur : "Environment variables missing"

1. Vérifiez que les variables sont bien ajoutées dans Vercel
2. Redéployez après avoir ajouté les variables :
   ```bash
   vercel --prod
   ```

### Erreur : "CORS" ou "Authentication failed"

1. Vérifiez que votre URL Vercel est bien ajoutée dans Supabase
2. Vérifiez les variables d'environnement dans Vercel
3. Redéployez après les modifications

### Erreur : "Root directory not found"

- Assurez-vous que **Root Directory** est défini sur `frontend` dans les paramètres Vercel

## 🔗 URLs importantes

- **Dashboard Vercel**: https://vercel.com/dashboard
- **Documentation Vercel**: https://vercel.com/docs
- **Documentation React sur Vercel**: https://vercel.com/docs/frameworks/react

## ✅ Checklist de déploiement

- [ ] Code poussé sur GitHub
- [ ] Compte Vercel créé et connecté à GitHub
- [ ] Projet importé depuis GitHub
- [ ] Root Directory défini sur `frontend`
- [ ] Variables d'environnement ajoutées
- [ ] Déploiement réussi
- [ ] URL Vercel ajoutée dans Supabase
- [ ] Application testée en production

