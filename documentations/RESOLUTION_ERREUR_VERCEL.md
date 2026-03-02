# 🔧 Résolution de l'Erreur Vercel

## ❌ Erreur Rencontrée

```
Error: Could not retrieve Project Settings. To link your Project, remove the `.vercel` directory and deploy again.
```

## ✅ Solution

Le dossier `.vercel` contient une ancienne configuration qui cause un conflit. Voici comment résoudre :

### Méthode 1 : Supprimer et redéployer (recommandé)

1. **Supprimer le dossier `.vercel`** :
   ```bash
   cd frontend
   rmdir /s /q .vercel
   ```

2. **Déployer en mode preview (première fois)** :
   ```bash
   vercel
   ```

3. **Répondre aux questions** :
   - **Set up and deploy?** → Tapez `Y` et Entrée
   - **Which scope?** → Sélectionnez votre compte (flèches + Entrée)
   - **Link to existing project?** → Tapez `N` et Entrée (première fois)
   - **Project name?** → Tapez `trigest` et Entrée
   - **Directory?** → Tapez `./` et Entrée

4. **Attendre la fin du déploiement preview**

5. **Configurer les variables d'environnement** (voir ci-dessous)

6. **Déployer en production** :
   ```bash
   vercel --prod
   ```

### Méthode 2 : Lier à un projet existant

Si vous avez déjà créé le projet sur Vercel Dashboard :

```bash
cd frontend
rmdir /s /q .vercel
vercel link
```

Puis suivez les instructions pour lier le projet existant.

## 🔐 Configuration des Variables d'Environnement

### Via Dashboard Vercel (recommandé)

1. Allez sur https://vercel.com/dashboard
2. Sélectionnez votre projet `trigest`
3. Cliquez sur **Settings** (Paramètres)
4. Cliquez sur **Environment Variables** (Variables d'environnement)
5. Ajoutez chaque variable pour **Production**, **Preview**, et **Development** :

| Variable | Description | Exemple |
|----------|-------------|---------|
| `SUPABASE_URL` | URL de votre projet Supabase | `https://xxxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | Clé publique Supabase | `eyJhbGc...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé service role (secrète) | `eyJhbGc...` |
| `ADMIN_PASSWORD` | Mot de passe admin | `VotreMotDePasse` |
| `DB_ENCRYPTION_KEY` | Clé de chiffrement (32+ caractères) | `VotreCle32Caracteres...` |
| `NODE_ENV` | Environnement | `production` |

### Via CLI (interactif)

```bash
cd frontend
vercel env add SUPABASE_URL
# Répétez pour chaque variable
vercel env add SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add ADMIN_PASSWORD
vercel env add DB_ENCRYPTION_KEY
```

Pour chaque commande, il vous demandera :
- **Environment** → Sélectionnez `Production`, `Preview`, `Development`
- **Value** → Collez la valeur

## ✅ Vérification

Après le déploiement, vérifiez que tout fonctionne :

1. **Vérifier l'URL de déploiement** : Vercel vous donnera une URL comme `https://trigest.vercel.app`

2. **Tester l'API Health Check** :
   ```
   https://votre-projet.vercel.app/api/health
   ```

3. **Vérifier les logs** :
   ```bash
   vercel logs
   ```

## 🐛 Autres Problèmes Courants

### Erreur : "Build failed"

- Vérifiez que `npm install` fonctionne : `cd frontend && npm install`
- Vérifiez les logs : `vercel logs`
- Testez localement : `vercel dev`

### Erreur : "Environment variable not found"

- Assurez-vous d'avoir ajouté les variables pour **Production** (pas seulement Preview)
- Redéployez après avoir ajouté les variables : `vercel --prod`

### Erreur : "Function timeout"

- Augmentez `maxDuration` dans `vercel.json` (limite selon votre plan)
- Plan Hobby : max 10 secondes
- Plan Pro : max 60 secondes

## 📝 Notes

- Le dossier `.vercel` sera recréé automatiquement après le déploiement
- Ne commitez **JAMAIS** le dossier `.vercel` dans Git
- Les variables d'environnement sont sécurisées dans Vercel Dashboard

