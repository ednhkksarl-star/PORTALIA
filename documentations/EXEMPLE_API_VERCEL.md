# 📝 Exemples Concrets : Conversion Routes → Serverless Functions

## 🔐 Exemple 1 : Route d'Authentification

### Avant (Express) : `backend/routes/auth.js`
```javascript
router.post('/login', async (req, res) => {
  // ... logique ...
});
```

### Après (Vercel) : `api/auth/login.js`

```javascript
const { createClient } = require('@supabase/supabase-js');

// Initialisation Supabase (cached par Vercel)
let supabase = null;
let supabaseAdmin = null;

function getSupabaseClients() {
  if (!supabase) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;
    supabase = createClient(supabaseUrl, supabaseKey);
  }

  if (!supabaseAdmin && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabaseUrl = process.env.SUPABASE_URL;
    supabaseAdmin = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY);
  }

  return { supabase, supabaseAdmin };
}

// Helper pour CORS
function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );
}

module.exports = async (req, res) => {
  // CORS
  setCorsHeaders(res);

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Seulement POST
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    });
  }

  try {
    const { username, email, password } = req.body;

    // Validation
    if ((!username && !email) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username/email et mot de passe requis'
      });
    }

    // Récupérer clients Supabase
    const { supabase, supabaseAdmin } = getSupabaseClients();

    // Logique d'authentification
    // Exemple avec Supabase Auth
    let authResponse;
    if (email) {
      authResponse = await supabase.auth.signInWithPassword({
        email,
        password
      });
    } else {
      // Si vous utilisez un custom auth avec username
      // Vous devrez chercher l'email correspondant au username
      // puis utiliser signInWithPassword
    }

    if (authResponse.error) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants incorrects'
      });
    }

    // Retourner token et user
    res.status(200).json({
      success: true,
      message: 'Authentification réussie',
      data: {
        token: authResponse.data.session.access_token,
        user: authResponse.data.user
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

## 📋 Exemple 2 : Route avec Paramètres Dynamiques

### Route : `GET /api/agents/:id`

Créer : `api/agents/[id].js`

```javascript
const { createClient } = require('@supabase/supabase-js');

function getSupabaseClients() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  const supabaseAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY)
    : null;

  return { supabase, supabaseAdmin };
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
}

module.exports = async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    // Récupérer l'ID depuis l'URL
    const { id } = req.query;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID requis'
      });
    }

    const { supabase } = getSupabaseClients();

    // Requête Supabase
    const { data, error } = await supabase
      .from('agents')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      return res.status(404).json({
        success: false,
        message: 'Agent non trouvé'
      });
    }

    res.status(200).json({
      success: true,
      data
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};
```

## 📤 Exemple 3 : Route avec Upload de Fichier

### Route : `POST /api/agents` (avec photo)

Créer : `api/agents/create.js`

```javascript
const { createClient } = require('@supabase/supabase-js');
const multiparty = require('multiparty');

function getSupabaseClients() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAdmin = createClient(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  return { supabaseAdmin };
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
}

module.exports = async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const { supabaseAdmin } = getSupabaseClients();

    // Parser le multipart form data
    const form = new multiparty.Form();
    
    const { fields, files } = await new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        else resolve({ fields, files });
      });
    });

    // Récupérer les champs
    const agentData = {
      nom: fields.nom[0],
      prenom: fields.prenom[0],
      // ... autres champs
    };

    // Upload de la photo vers Supabase Storage
    if (files.photo && files.photo[0]) {
      const photoFile = files.photo[0];
      const filename = `photos/${Date.now()}-${photoFile.originalFilename}`;
      
      const fs = require('fs');
      const fileBuffer = fs.readFileSync(photoFile.path);

      const { data: uploadData, error: uploadError } = await supabaseAdmin
        .storage
        .from('uploads')
        .upload(filename, fileBuffer, {
          contentType: photoFile.headers['content-type'],
          upsert: false
        });

      if (!uploadError) {
        // Obtenir l'URL publique
        const { data: urlData } = supabaseAdmin
          .storage
          .from('uploads')
          .getPublicUrl(filename);

        agentData.photo_url = urlData.publicUrl;
      }
    }

    // Insérer dans la base de données
    const { data, error } = await supabaseAdmin
      .from('agents')
      .insert(agentData)
      .select()
      .single();

    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Erreur lors de la création',
        error: error.message
      });
    }

    res.status(201).json({
      success: true,
      message: 'Agent créé avec succès',
      data
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};
```

## 🔄 Helper Réutilisable

Créer : `api/_helpers/supabase.js`

```javascript
const { createClient } = require('@supabase/supabase-js');

let supabase = null;
let supabaseAdmin = null;

function getSupabaseClient() {
  if (!supabase) {
    supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY
    );
  }
  return supabase;
}

function getSupabaseAdmin() {
  if (!supabaseAdmin && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    supabaseAdmin = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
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

Utilisation dans vos routes :

```javascript
const { getSupabaseAdmin, handleCors } = require('../_helpers/supabase');

module.exports = async (req, res) => {
  if (handleCors(req, res)) return;

  const supabaseAdmin = getSupabaseAdmin();
  // ... votre logique ...
};
```

