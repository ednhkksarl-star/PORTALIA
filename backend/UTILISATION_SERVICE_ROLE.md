# 🔐 Utilisation de la Service Role Key dans le Backend

## ⚠️ IMPORTANT : Sécurité

La **Service Role Key** est une clé secrète qui :
- ✅ Bypasse toutes les politiques RLS (Row Level Security)
- ✅ Donne un accès complet à votre base de données
- ⚠️ **NE JAMAIS** exposer dans le code frontend
- ⚠️ **NE JAMAIS** commiter dans Git
- ⚠️ **UTILISER UNIQUEMENT** dans le backend Node.js

## 📋 Configuration

### 1. Ajouter la clé dans `.env`

Créez ou modifiez le fichier `backend/.env` :

```env
# Clé publique (déjà utilisée)
SUPABASE_URL=https://votre-projet.supabase.co
SUPABASE_ANON_KEY=eyJhbGc... (clé anon)

# Clé secrète (pour opérations admin)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (clé service_role)
```

### 2. Récupérer la Service Role Key

1. Allez dans **Supabase Dashboard** → **Settings** → **API**
2. Copiez la clé **service_role** (pas la clé anon)
3. Collez-la dans `backend/.env` comme `SUPABASE_SERVICE_ROLE_KEY`

## 🔧 Utilisation dans le Code

### Créer deux clients Supabase

Dans `backend/server.js` ou vos routes :

```javascript
const { createClient } = require('@supabase/supabase-js');

// Client public (pour les opérations normales)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Client admin (pour les opérations nécessitant service_role)
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
```

### Exemples d'utilisation

#### 1. Créer un utilisateur avec confirmation automatique

```javascript
// Route POST /api/admin/create-user
app.post('/api/admin/create-user', async (req, res) => {
  try {
    const { email, password, full_name, role, entity_id } = req.body;

    // Utiliser supabaseAdmin pour créer l'utilisateur
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirmer l'email
      user_metadata: {
        full_name,
        role
      }
    });

    if (authError) throw authError;

    // Créer le profil
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert([{
        id: authData.user.id,
        email,
        full_name,
        role,
        entity_id
      }])
      .select()
      .single();

    if (profileError) throw profileError;

    res.json({ 
      success: true, 
      user: authData.user, 
      profile: profileData 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});
```

#### 2. Supprimer un utilisateur

```javascript
// Route DELETE /api/admin/delete-user/:id
app.delete('/api/admin/delete-user/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Supprimer le profil
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('id', id);

    if (profileError) throw profileError;

    // Supprimer l'utilisateur Auth
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(id);

    if (authError) throw authError;

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});
```

#### 3. Mettre à jour un utilisateur

```javascript
// Route PUT /api/admin/update-user/:id
app.put('/api/admin/update-user/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, full_name, role, entity_id } = req.body;

    // Mettre à jour le profil
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({
        email,
        full_name,
        role,
        entity_id
      })
      .eq('id', id)
      .select()
      .single();

    if (profileError) throw profileError;

    // Optionnel : Mettre à jour l'email dans Auth
    if (email) {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, {
        email
      });
      if (authError) throw authError;
    }

    res.json({ success: true, profile: profileData });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});
```

## 🎯 Quand utiliser service_role vs anon_key

### Utiliser `SUPABASE_ANON_KEY` (client public) :
- ✅ Opérations normales des utilisateurs
- ✅ Respecte les politiques RLS
- ✅ Sécurisé côté client
- ✅ Utilisé dans le frontend

### Utiliser `SUPABASE_SERVICE_ROLE_KEY` (client admin) :
- ✅ Création/suppression d'utilisateurs
- ✅ Opérations admin nécessitant de bypasser RLS
- ✅ Scripts de migration
- ✅ Opérations batch
- ⚠️ **UNIQUEMENT dans le backend**

## 📝 Mise à jour de server.js

Exemple de configuration dans `backend/server.js` :

```javascript
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 5003;

// Client Supabase public (pour opérations normales)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Client Supabase admin (pour opérations admin)
const supabaseAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )
  : null;

// Middleware
app.use(cors());
app.use(express.json());

// Routes admin (utilisent supabaseAdmin)
app.post('/api/admin/create-user', async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(500).json({ 
      error: 'Service Role Key not configured' 
    });
  }
  // ... code de création d'utilisateur
});

// Routes publiques (utilisent supabase)
app.get('/api/users', async (req, res) => {
  // ... code utilisant supabase (respecte RLS)
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  if (!supabaseAdmin) {
    console.warn('⚠️  Service Role Key not configured. Admin features disabled.');
  }
});
```

## ✅ Checklist de Sécurité

- [ ] La clé `SUPABASE_SERVICE_ROLE_KEY` est dans `backend/.env`
- [ ] Le fichier `.env` est dans `.gitignore`
- [ ] La clé n'est jamais utilisée dans le frontend
- [ ] Les routes admin sont protégées par authentification
- [ ] Les logs n'exposent pas la clé
- [ ] La clé est différente en production et développement

## 🔗 Ressources

- [Documentation Supabase Admin API](https://supabase.com/docs/reference/javascript/auth-admin-api)
- [Guide de sécurité Supabase](https://supabase.com/docs/guides/auth/row-level-security)

