require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

// Routes imports - will need to be refactored to use Supabase
// const authRoutes = require('./routes/auth');
// const agentsRoutes = require('./routes/agents');
// const exportRoutes = require('./routes/export');
// const bureauxRoutes = require('./routes/bureaux');
// const cellulesRoutes = require('./routes/cellules');
// const utilisateursRoutes = require('./routes/utilisateurs');

const app = express();
const PORT = process.env.PORT || 5003;

// Supabase initialization
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Supabase Admin client (pour opérations admin nécessitant service_role)
// ⚠️ NE JAMAIS utiliser cette clé dans le frontend !
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey)
  : null;

if (!supabaseAdmin) {
  console.warn('⚠️  SUPABASE_SERVICE_ROLE_KEY not configured. Admin features will be disabled.');
} else {
  console.log('✅ Supabase Admin client initialized (for admin operations)');
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Créer les dossiers nécessaires
const dirs = [
  './exports',
  './exports/cartes',
  './exports/csv',
  './exports/backup',
  './uploads',
  './uploads/photos',
  './uploads/documents'
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Servir les fichiers statiques depuis le dossier uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes placeholders
// app.use('/api/auth', authRoutes);
// app.use('/api/agents', agentsRoutes);
// app.use('/api/export', exportRoutes);
// app.use('/api/bureaux', bureauxRoutes);
// app.use('/api/cellules', cellulesRoutes);
// app.use('/api/utilisateurs', utilisateursRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Ministry App API is running with Supabase' });
});

// Exporter les clients Supabase pour utilisation dans les routes
// Utilisez require('./server') dans vos routes pour accéder à supabaseAdmin
global.supabase = supabase;
global.supabaseAdmin = supabaseAdmin;

// Démarrer le serveur
app.listen(PORT, () => {
  console.log(`✓ Serveur backend démarré sur le port ${PORT}`);
  console.log(`✓ API disponible sur http://localhost:${PORT}/api`);
});

module.exports = { app, supabase, supabaseAdmin };

