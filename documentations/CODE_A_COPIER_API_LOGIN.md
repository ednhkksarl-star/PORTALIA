# 📋 Code Prêt à Copier pour `/api/auth/login`

## 🎯 Structure Minimale pour Résoudre l'Erreur 500

### 1. Fichier : `api/_helpers/supabase.js`

```javascript
const { createClient } = require('@supabase/supabase-js');

let supabase = null;
let supabaseAdmin = null;

function getSupabaseClient() {
  if (!supabase) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('SUPABASE_URL et SUPABASE_ANON_KEY doivent être définis');
    }

    supabase = createClient(supabaseUrl, supabaseKey);
  }
  return supabase;
}

function getSupabaseAdmin() {
  if (!supabaseAdmin) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return null;
    }

    supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
  }
  return supabaseAdmin;
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );
}

function handleCors(req, res) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

module.exports = {
  getSupabaseClient,
  getSupabaseAdmin,
  setCorsHeaders,
  handleCors
};
```

### 2. Fichier : `api/auth/login.js`

```javascript
const { getSupabaseClient, handleCors } = require('../_helpers/supabase');

module.exports = async (req, res) => {
  // Gérer CORS
  if (handleCors(req, res)) return;

  // Seulement POST autorisé
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.'
    });
  }

  try {
    const { email, password, username } = req.body;

    // Validation
    if ((!email && !username) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email/username et mot de passe requis'
      });
    }

    // Récupérer le client Supabase
    const supabase = getSupabaseClient();

    // Authentification avec Supabase (par email)
    if (email) {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authError) {
        return res.status(401).json({
          success: false,
          message: 'Identifiants incorrects',
          error: authError.message
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Authentification réussie',
        data: {
          token: authData.session.access_token,
          refresh_token: authData.session.refresh_token,
          user: authData.user
        }
      });
    }

    // Si vous utilisez username au lieu de email
    // Vous devrez adapter selon votre système
    return res.status(400).json({
      success: false,
      message: 'Email requis pour l\'authentification'
    });

  } catch (error) {
    console.error('Login error:', error);
    
    // Logs détaillés en développement
    const errorDetails = process.env.NODE_ENV === 'development' 
      ? { message: error.message, stack: error.stack }
      : undefined;

    return res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      ...errorDetails
    });
  }
};
```

### 3. Installation des Dépendances

Dans votre `package.json`, ajoutez :

```json
{
  "dependencies": {
    "@supabase/supabase-js": "^2.84.0"
  }
}
```

Puis installez :
```bash
npm install @supabase/supabase-js
```

### 4. Variables d'Environnement dans Vercel

Dans **Vercel Dashboard** → **Settings** → **Environment Variables**, ajoutez :

| Variable | Valeur | Important |
|----------|--------|-----------|
| `SUPABASE_URL` | `https://xxx.supabase.co` | ⚠️ Sans `/auth/v1/` |
| `SUPABASE_ANON_KEY` | `eyJhbGc...` | Clé publique (anon key) |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGc...` | Optionnel (pour admin) |

**⚠️ IMPORTANT** : 
- Pas de préfixe `REACT_APP_` pour les Serverless Functions !
- Ajoutez pour **Production**, **Preview**, et **Development**

### 5. Configuration `vercel.json`

Assurez-vous d'avoir cette configuration :

```json
{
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

### 6. Test Local (avant déploiement)

```bash
vercel dev
```

Testez avec :
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

### 7. Redéployer

Après avoir ajouté les variables :

```bash
vercel --prod --yes
```

---

## ✅ Checklist de Vérification

- [ ] Le fichier `api/_helpers/supabase.js` existe
- [ ] Le fichier `api/auth/login.js` existe
- [ ] `@supabase/supabase-js` est installé dans `package.json`
- [ ] Les variables `SUPABASE_URL` et `SUPABASE_ANON_KEY` sont configurées dans Vercel
- [ ] Les variables sont ajoutées pour **Production**
- [ ] Le projet a été redéployé après avoir ajouté les variables
- [ ] La fonction est testée localement avec `vercel dev`

---

## 🐛 Débogage de l'Erreur 500

### Vérifier les Logs

```bash
vercel logs
```

Ou dans Vercel Dashboard → **Functions** → **View Logs**

### Erreurs Communes

1. **"SUPABASE_URL et SUPABASE_ANON_KEY doivent être définis"**
   → Variables d'environnement manquantes

2. **"Cannot find module '@supabase/supabase-js'"**
   → `npm install @supabase/supabase-js` manquant

3. **"Module not found: '../_helpers/supabase'"**
   → Le fichier `api/_helpers/supabase.js` n'existe pas

4. **"Invalid API key"**
   → La clé Supabase est incorrecte (vérifiez dans Supabase Dashboard)

---

## 📝 Format de Réponse Attendu

Votre frontend attend probablement cette structure :

```json
{
  "success": true,
  "message": "Authentification réussie",
  "data": {
    "token": "eyJhbGci...",
    "user": {
      "id": "...",
      "email": "user@example.com"
    }
  }
}
```

Ou en cas d'erreur :

```json
{
  "success": false,
  "message": "Identifiants incorrects"
}
```

---

## 🎯 Version Simplifiée (pour tester rapidement)

Si vous voulez tester sans Supabase d'abord :

```javascript
// api/auth/login.js
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email et mot de passe requis'
      });
    }

    // Test simple - remplacez par votre logique
    return res.status(200).json({
      success: true,
      message: 'Test réussi',
      data: {
        token: 'test-token-123',
        user: { email }
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
```

Cela vous permettra de vérifier que la fonction est bien appelée avant d'ajouter la logique Supabase.

