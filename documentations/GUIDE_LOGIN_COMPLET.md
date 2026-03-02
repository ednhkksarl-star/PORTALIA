# 🔐 Guide Complet : Système de Login - 3 Approches

Ce projet utilise actuellement **l'Approche 1 (Supabase Direct)**. Voici les 3 approches disponibles avec leurs codes complets à copier.

---

## 📋 APPROCHE 1 : Supabase Direct (Utilisée Actuellement)

### ✅ Avantages
- Simple et rapide
- Pas besoin de backend
- Gestion automatique des sessions
- Pas d'erreur 500 (pas de serveur à gérer)

### 📁 Structure

```
frontend/
  ├── src/
  │   ├── components/
  │   │   └── Login.js          ← Composant login
  │   ├── services/
  │   │   └── supabase.js       ← Configuration Supabase
  │   └── App.js                ← Gestion de session
```

### 1. Configuration Supabase (`src/services/supabase.js`)

```javascript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);
```

### 2. Composant Login (`src/components/Login.js`)

```javascript
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) throw error;

      if (data.user) {
        navigate('/');
      }
    } catch (err) {
      setError('Erreur de connexion : ' + err.message);
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        placeholder="Email"
        autoComplete="email"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        placeholder="Mot de passe"
        autoComplete="current-password"
      />
      {error && <div className="error">{error}</div>}
      <button type="submit" disabled={loading}>
        {loading ? 'Connexion...' : 'Se Connecter'}
      </button>
    </form>
  );
};

export default Login;
```

### 3. Gestion de Session (`src/App.js`)

```javascript
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './services/supabase';
import Login from './components/Login';
import Dashboard from './components/Dashboard';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Vérifier la session active
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Écouter les changements d'authentification
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div>Chargement...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={session ? <Navigate to="/" replace /> : <Login />}
        />
        <Route
          path="/*"
          element={session ? <Dashboard session={session} /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </Router>
  );
}

export default App;
```

### ✅ Variables d'Environnement Vercel

```
REACT_APP_SUPABASE_URL=https://xxx.supabase.co
REACT_APP_SUPABASE_ANON_KEY=eyJhbGc...
```

---

## 📋 APPROCHE 2 : Serverless Function Vercel (Pour API `/api/auth/login`)

### ✅ Avantages
- Contrôle total sur la logique
- Peut ajouter des validations custom
- Compatible avec votre autre projet qui utilise `/api/auth/login`

### 📁 Structure

```
frontend/
  ├── api/
  │   ├── _helpers/
  │   │   └── supabase.js       ← Helpers Supabase
  │   └── auth/
  │       └── login.js          ← Serverless Function
  ├── src/
  │   └── components/
  │       └── Login.js          ← Composant qui appelle /api/auth/login
```

### 1. Helper Supabase (`api/_helpers/supabase.js`)

```javascript
const { createClient } = require('@supabase/supabase-js');

// Cache des clients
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

### 2. Serverless Function Login (`api/auth/login.js`)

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
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email et mot de passe requis'
      });
    }

    // Récupérer le client Supabase
    const supabase = getSupabaseClient();

    // Authentification avec Supabase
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

    // Succès
    return res.status(200).json({
      success: true,
      message: 'Authentification réussie',
      data: {
        token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
        user: authData.user
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
```

### 3. Composant Login qui appelle l'API (`src/components/Login.js`)

```javascript
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post('/api/auth/login', {
        email,
        password
      });

      if (response.data.success) {
        // Sauvegarder le token
        localStorage.setItem('token', response.data.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.data.user));
        
        navigate('/');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Erreur de connexion';
      setError(errorMessage);
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        placeholder="Email"
        autoComplete="email"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        placeholder="Mot de passe"
        autoComplete="current-password"
      />
      {error && <div className="error">{error}</div>}
      <button type="submit" disabled={loading}>
        {loading ? 'Connexion...' : 'Se Connecter'}
      </button>
    </form>
  );
};

export default Login;
```

### ✅ Variables d'Environnement Vercel

```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (optionnel)
```

### ✅ Configuration `vercel.json`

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

---

## 📋 APPROCHE 3 : Backend Express Custom (JWT)

### ✅ Avantages
- Contrôle total
- Peut utiliser une base de données MySQL/PostgreSQL
- Système JWT custom

### Code du Backend (`backend/routes/auth.js`)

```javascript
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'votre-secret-jwt';

router.post('/login', async (req, res) => {
  try {
    const { email, username, password } = req.body;

    // Validation
    if ((!username && !email) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Identifiants requis'
      });
    }

    // TODO: Vérifier l'utilisateur dans votre base de données
    // const user = await Database.getUserByEmail(email);
    
    // TODO: Vérifier le mot de passe
    // const isValid = await bcrypt.compare(password, user.password);
    
    // Exemple de réponse
    const user = {
      id: 1,
      email: email,
      username: username
    };

    // Générer le token JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Authentification réussie',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
});

module.exports = router;
```

---

## 🔧 Résolution de l'Erreur 500 sur `/api/auth/login`

### Problème
Vous obtenez `POST /api/auth/login 500 (Internal Server Error)`

### Solutions

#### 1. Vérifier que la fonction existe

Votre structure doit être :
```
api/
  ├── _helpers/
  │   └── supabase.js
  └── auth/
      └── login.js
```

#### 2. Vérifier les variables d'environnement

Dans Vercel Dashboard → Settings → Environment Variables, ajoutez :
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

**IMPORTANT** : Pas de préfixe `REACT_APP_` pour les Serverless Functions !

#### 3. Vérifier les logs

```bash
vercel logs
```

Ou dans Vercel Dashboard → Functions → logs

#### 4. Test local

```bash
cd frontend
vercel dev
```

Testez : `http://localhost:3000/api/auth/login`

#### 5. Code de la fonction minimale (pour tester)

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

    // Test simple
    return res.status(200).json({
      success: true,
      message: 'Test réussi',
      data: { email }
    });
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
```

---

## 📝 Recommandation

Pour votre projet `syngtc-rdc.vercel.app` qui a l'erreur 500, utilisez **l'Approche 2 (Serverless Function)** :

1. Créez `api/_helpers/supabase.js` (copier le code ci-dessus)
2. Créez `api/auth/login.js` (copier le code ci-dessus)
3. Installez les dépendances : `npm install @supabase/supabase-js`
4. Configurez les variables dans Vercel
5. Redéployez

Cela résoudra votre erreur 500 !

