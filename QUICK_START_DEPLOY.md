# ⚡ Démarrage Rapide - Déploiement

## 📋 Résumé des étapes

Votre code est maintenant prêt à être poussé sur GitHub et déployé sur Vercel !

## 🚀 Étapes rapides

### 1️⃣ Pousser vers GitHub (5 minutes)

1. Créez un dépôt sur [GitHub](https://github.com/new)
   - Nom : `corviax`
   - Visibilité : Public ou Private
   - **NE COCHEZ RIEN** (pas de README, .gitignore, etc.)

2. Exécutez ces commandes (remplacez `VOTRE_USERNAME`) :

```bash
git remote add origin https://github.com/VOTRE_USERNAME/corviax.git
git branch -M main
git push -u origin main
```

**Si GitHub demande un mot de passe**, utilisez un [Personal Access Token](https://github.com/settings/tokens) avec la scope `repo`.

📖 **Guide détaillé** : Voir `GITHUB_PUSH_INSTRUCTIONS.md`

### 2️⃣ Déployer sur Vercel (10 minutes)

1. Allez sur [vercel.com](https://vercel.com) et connectez-vous avec GitHub

2. Cliquez sur **"Add New..."** → **"Project"**

3. Sélectionnez votre dépôt `corviax`

4. **Configuration IMPORTANTE** :
   - **Root Directory** : `frontend` ⚠️
   - Framework : Create React App (auto-détecté)

5. **Ajoutez les variables d'environnement** :
   - `REACT_APP_SUPABASE_URL` = Votre URL Supabase
   - `REACT_APP_SUPABASE_ANON_KEY` = Votre clé anonyme Supabase
   - Cochez ✅ Production, ✅ Preview, ✅ Development

6. Cliquez sur **"Deploy"**

7. Attendez 2-3 minutes → Votre app est en ligne ! 🎉

📖 **Guide détaillé** : Voir `VERCEL_DEPLOY_INSTRUCTIONS.md`

### 3️⃣ Configurer Supabase (2 minutes)

1. Dashboard Supabase → **Settings** → **API**
2. Ajoutez votre URL Vercel dans **"Allowed URLs"**
3. **Settings** → **Auth** → **URL Configuration**
4. Ajoutez votre URL Vercel dans **"Site URL"** et **"Redirect URLs"**

## ✅ Vérification

- [ ] Code poussé sur GitHub
- [ ] Dépôt visible sur GitHub
- [ ] Projet déployé sur Vercel
- [ ] Variables d'environnement configurées
- [ ] Supabase configuré avec l'URL Vercel
- [ ] Application accessible et fonctionnelle

## 📚 Documentation complète

- `GITHUB_PUSH_INSTRUCTIONS.md` - Guide complet pour GitHub
- `VERCEL_DEPLOY_INSTRUCTIONS.md` - Guide complet pour Vercel
- `DEPLOYMENT_GUIDE.md` - Guide général de déploiement
- `README.md` - Documentation du projet

## 🆘 Besoin d'aide ?

Consultez les guides détaillés ou les sections "Dépannage" dans chaque fichier d'instructions.

---

**Bon déploiement ! 🚀**

