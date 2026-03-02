# 🚀 Guide : Déployer le Backend sur Vercel

## 📋 Vue d'ensemble

Vercel utilise des **Serverless Functions** au lieu d'un serveur Express traditionnel. Chaque route doit être convertie en fonction serverless séparée dans le dossier `api/`.

## 🔄 Structure de Conversion

### Structure Actuelle (Express)
```
backend/
  ├── server.js        (serveur Express)
  ├── routes/
  │   ├── auth.js
  │   ├── agents.js
  │   └── ...
```

### Structure Vercel (Serverless Functions)
```
api/                    (à la racine du projet)
  ├── auth/
  │   ├── login.js     (POST /api/auth/login)
  │   └── verify.js    (POST /api/auth/verify)
  ├── agents/
  │   ├── index.js     (GET /api/agents)
  │   ├── [id].js      (GET /api/agents/:id)
  │   └── create.js    (POST /api/agents)
  └── ...
```

## 📝 Configuration Vercel

### 1. Fichier `vercel.json` à la racine

```json
{
  "version": 2,
  "builds": [
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "build"
      }
    },
    {
      "src": "api/**/*.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/api/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/frontend/$1"
    }
  ],
  "env": {
    "SUPABASE_URL": "@supabase_url",
    "SUPABASE_ANON_KEY": "@supabase_anon_key",
    "SUPABASE_SERVICE_ROLE_KEY": "@supabase_service_role_key"
  }
}
```

### 2. Variables d'environnement dans Vercel Dashboard

Ajoutez ces variables dans **Settings → Environment Variables** :
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_PASSWORD`
- `DB_ENCRYPTION_KEY`

## 🔧 Format d'une Serverless Function Vercel

### Exemple : `api/auth/login.js`

```javascript
const { createClient } = require('@supabase/supabase-js');

// Initialiser Supabase (runs once per deployment)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const supabaseAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

module.exports = async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Seulement POST autorisé
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username && !email) {
      return res.status(400).json({
        success: false,
        message: 'Username ou email requis'
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Mot de passe requis'
      });
    }

    // Logique d'authentification avec Supabase
    // ... votre code d'authentification ici ...

    res.status(200).json({
      success: true,
      message: 'Authentification réussie',
      data: { token, user }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};
```

## 📁 Structure Recommandée

### Option 1 : Intégrer dans le frontend (recommandé)

Créer le dossier `api/` dans `frontend/` :

```
frontend/
  ├── api/
  │   ├── auth/
  │   │   └── login.js
  │   ├── agents/
  │   │   └── index.js
  │   └── ...
  ├── src/
  └── package.json
```

Mettre à jour `frontend/vercel.json` :

```json
{
  "version": 2,
  "buildCommand": "npm run build",
  "outputDirectory": "build",
  "framework": "create-react-app",
  "functions": {
    "api/**/*.js": {
      "runtime": "@vercel/node"
    }
  },
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": "/api/$1"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### Option 2 : Structure monorepo

Créer `api/` à la racine et configurer le build complet.

## ⚙️ Gestion des Fichiers Statiques

Pour les uploads, utilisez **Supabase Storage** au lieu du système de fichiers local :

```javascript
// Au lieu de fs.writeFileSync
const { data, error } = await supabaseAdmin
  .storage
  .from('uploads')
  .upload(`photos/${filename}`, fileBuffer, {
    contentType: 'image/png'
  });
```

## 🚀 Déploiement

1. **Préparer les fonctions** :
   ```bash
   # Créer le dossier api
   mkdir -p frontend/api/auth
   mkdir -p frontend/api/agents
   # ... etc
   ```

2. **Convertir les routes** :
   - Copier la logique de chaque route Express
   - Adapter au format serverless (req, res)
   - Ajouter les headers CORS

3. **Déployer sur Vercel** :
   ```bash
   cd frontend
   vercel --prod
   ```

4. **Configurer les variables d'environnement** dans Vercel Dashboard

## 📌 Points Importants

✅ **Avantages** :
- Scalabilité automatique
- Pas de gestion de serveur
- Déploiement rapide
- Intégration native avec frontend

⚠️ **Limitations** :
- Timeout de 10s (Hobby) ou 60s (Pro)
- Pas de système de fichiers persistant (utiliser Supabase Storage)
- Cold starts possibles
- Variables d'environnement à configurer dans Vercel Dashboard

## 🔗 Références

- [Vercel Serverless Functions](https://vercel.com/docs/functions/serverless-functions)
- [Vercel Node.js Runtime](https://vercel.com/docs/functions/serverless-functions/runtimes/node-js)

