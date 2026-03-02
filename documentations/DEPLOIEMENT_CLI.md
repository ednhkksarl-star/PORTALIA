# 🚀 Guide de Déploiement Vercel via CLI

## ✅ Prérequis

1. ✅ Vercel CLI installé : `npm install -g vercel`
2. ✅ Dépendances installées : `npm install` dans le dossier frontend
3. ✅ Configuration `vercel.json` prête

## 📋 Étapes de Déploiement

### 1. Se connecter à Vercel

```bash
cd frontend
vercel login
```

### 2. Déployer (première fois)

```bash
cd frontend
vercel
```

Répondez aux questions :
- **Set up and deploy?** → `Y`
- **Which scope?** → Sélectionnez votre compte
- **Link to existing project?** → `N` (première fois)
- **Project name?** → `trigest` (ou le nom de votre choix)
- **Directory?** → `./` (dossier actuel)

### 3. Configurer les Variables d'Environnement

Après le premier déploiement, configurez les variables :

```bash
vercel env add SUPABASE_URL production
vercel env add SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add ADMIN_PASSWORD production
vercel env add DB_ENCRYPTION_KEY production
```

Ou configurez-les via le Dashboard Vercel :
1. Allez sur https://vercel.com/dashboard
2. Sélectionnez votre projet
3. **Settings** → **Environment Variables**
4. Ajoutez les variables pour `Production`, `Preview`, et `Development`

### 4. Déployer en Production

```bash
cd frontend
vercel --prod
```

## 🔄 Commandes Utiles

### Tester localement avant de déployer
```bash
cd frontend
vercel dev
```

### Voir les logs
```bash
vercel logs
```

### Lister les déploiements
```bash
vercel ls
```

### Supprimer un déploiement
```bash
vercel rm <deployment-url>
```

### Voir les variables d'environnement
```bash
vercel env ls
```

## ⚙️ Configuration des Variables d'Environnement

Les variables nécessaires sont :

```
SUPABASE_URL=https://votre-projet.supabase.co
SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
ADMIN_PASSWORD=votre_mot_de_passe_admin
DB_ENCRYPTION_KEY=votre_clé_de_32_caractères_minimum
NODE_ENV=production
```

## 🐛 Résolution de Problèmes

### Erreur : "Project not found"
```bash
vercel link
```

### Erreur : "Environment variable not found"
- Vérifiez que les variables sont configurées dans Vercel Dashboard
- Ou utilisez `vercel env add` pour chaque variable

### Erreur : "Build failed"
- Vérifiez les logs : `vercel logs`
- Testez localement : `vercel dev`
- Vérifiez que `vercel.json` est correct

## 📝 Notes

- Le premier déploiement crée un projet sur Vercel
- Les déploiements suivants avec `vercel --prod` mettent à jour le projet
- Les variables d'environnement doivent être configurées pour chaque environnement (production, preview, development)

