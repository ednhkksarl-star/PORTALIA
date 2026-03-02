# 🚀 Déploiement Backend sur Vercel - Guide Rapide

## ✅ Ce qui a été configuré

1. **`frontend/vercel.json`** - Configuration mise à jour pour les Serverless Functions
2. **`frontend/api/_helpers/supabase.js`** - Helpers réutilisables pour Supabase
3. **`frontend/api/health.js`** - Endpoint de health check
4. **`frontend/api/auth/login.js`** - Exemple de route d'authentification

## 📋 Étapes pour déployer

### 1. Installer les dépendances backend dans le frontend

```bash
cd frontend
npm install @supabase/supabase-js
```

Si vous utilisez d'autres packages du backend (multer, jsonwebtoken, etc.) :
```bash
npm install multer jsonwebtoken crypto-js
```

### 2. Convertir vos routes Express en Serverless Functions

Pour chaque route dans `backend/routes/`, créez un fichier correspondant dans `frontend/api/` :

#### Structure de mapping :

| Route Express | Serverless Function Vercel |
|--------------|---------------------------|
| `POST /api/auth/login` | `api/auth/login.js` |
| `GET /api/agents` | `api/agents/index.js` |
| `GET /api/agents/:id` | `api/agents/[id].js` |
| `POST /api/agents` | `api/agents/create.js` ou `api/agents/index.js` (avec if req.method) |

#### Format d'une fonction :

```javascript
const { handleCors, getSupabaseAdmin } = require('../_helpers/supabase');

module.exports = async (req, res) => {
  if (handleCors(req, res)) return;

  // Votre logique ici
  const supabaseAdmin = getSupabaseAdmin();
  // ...
  
  res.status(200).json({ success: true, data: ... });
};
```

### 3. Configurer les variables d'environnement dans Vercel

Dans le **Vercel Dashboard** → **Settings** → **Environment Variables**, ajoutez :

```
SUPABASE_URL=votre_url_supabase
SUPABASE_ANON_KEY=votre_anon_key
SUPABASE_SERVICE_ROLE_KEY=votre_service_role_key
ADMIN_PASSWORD=votre_mot_de_passe
DB_ENCRYPTION_KEY=votre_clé_chiffrement
NODE_ENV=production
```

### 4. Mettre à jour l'URL de l'API dans le frontend

Dans `frontend/src/services/api.js`, modifiez :

```javascript
// Pour production Vercel, pas besoin d'URL complète
const API_URL = process.env.REACT_APP_API_URL || '/api';
```

Ou créez un fichier `.env.production` dans `frontend/` :
```
REACT_APP_API_URL=/api
```

### 5. Gérer les uploads de fichiers

**IMPORTANT** : Vercel ne supporte pas le système de fichiers persistant. Utilisez **Supabase Storage** :

```javascript
// Dans vos fonctions API
const { getSupabaseAdmin } = require('../_helpers/supabase');

async function uploadFile(buffer, filename, bucket = 'uploads') {
  const supabaseAdmin = getSupabaseAdmin();
  
  const { data, error } = await supabaseAdmin
    .storage
    .from(bucket)
    .upload(filename, buffer, {
      contentType: 'image/png', // ou autre
      upsert: false
    });

  if (error) throw error;

  // Obtenir l'URL publique
  const { data: urlData } = supabaseAdmin
    .storage
    .from(bucket)
    .getPublicUrl(filename);

  return urlData.publicUrl;
}
```

### 6. Déployer sur Vercel

```bash
cd frontend
vercel --prod
```

Ou connectez votre repo GitHub à Vercel pour un déploiement automatique.

## 🧪 Tester localement

Pour tester vos fonctions localement avant de déployer :

```bash
cd frontend
npx vercel dev
```

Cela démarre un serveur local avec les mêmes fonctions que Vercel.

## 📝 Checklist de conversion

Pour chaque route à convertir :

- [ ] Créer le fichier dans `frontend/api/` avec la bonne structure
- [ ] Utiliser les helpers depuis `_helpers/supabase.js`
- [ ] Gérer CORS avec `handleCors()`
- [ ] Vérifier les méthodes HTTP autorisées
- [ ] Convertir la logique de base de données vers Supabase
- [ ] Gérer les erreurs avec try/catch
- [ ] Retourner des réponses au format JSON
- [ ] Tester localement avec `vercel dev`
- [ ] Vérifier les variables d'environnement

## ⚠️ Limitations Vercel

1. **Timeout** :
   - Plan Hobby : 10 secondes max
   - Plan Pro : 60 secondes max
   
2. **Cold starts** : Première requête après inactivité peut prendre 1-2 secondes

3. **Fichiers statiques** : Utiliser Supabase Storage, pas le système de fichiers local

4. **Variables d'environnement** : Configurer dans Vercel Dashboard

## 🔗 Ressources

- [GUIDE_VERCEL_BACKEND.md](./GUIDE_VERCEL_BACKEND.md) - Guide détaillé
- [EXEMPLE_API_VERCEL.md](./EXEMPLE_API_VERCEL.md) - Exemples concrets
- [Documentation Vercel Functions](https://vercel.com/docs/functions/serverless-functions)

## 🆘 Support

En cas de problème :
1. Vérifiez les logs dans Vercel Dashboard → Functions
2. Testez localement avec `vercel dev`
3. Vérifiez que toutes les variables d'environnement sont configurées
4. Assurez-vous que les dépendances sont installées dans `frontend/package.json`

