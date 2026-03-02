/**
 * Crée le bucket Storage "identity-documents" dans le projet Supabase.
 * À exécuter une seule fois depuis la racine du repo :
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node backend/scripts/create-identity-documents-bucket.js
 * Ou depuis backend/ : node scripts/create-identity-documents-bucket.js
 * (avec .env contenant SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY si dotenv est installé)
 */
const path = require('path');
try {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
  require('dotenv').config({ path: path.resolve(__dirname, '../../.env.local') });
} catch (_) {
  // dotenv optionnel
}

const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Définir SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (fichier .env ou .env.local).');
  process.exit(1);
}

const supabase = createClient(url, key);

async function main() {
  const { data, error } = await supabase.storage.createBucket('identity-documents', {
    public: false,
    fileSizeLimit: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp']
  });

  if (error) {
    if (error.message && error.message.includes('already exists')) {
      console.log('Le bucket "identity-documents" existe déjà.');
      return;
    }
    console.error('Erreur:', error.message);
    process.exit(1);
  }
  console.log('Bucket "identity-documents" créé avec succès.');
}

main();
