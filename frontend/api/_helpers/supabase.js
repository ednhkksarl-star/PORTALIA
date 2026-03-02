const { createClient } = require('@supabase/supabase-js');

// Cache des clients Supabase (récupérés une seule fois par déploiement)
let supabase = null;
let supabaseAdmin = null;

/**
 * Récupère le client Supabase public (anon key)
 */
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

/**
 * Récupère le client Supabase Admin (service_role key)
 * ⚠️ À utiliser uniquement pour les opérations admin
 */
function getSupabaseAdmin() {
  if (!supabaseAdmin) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.warn('⚠️  SUPABASE_SERVICE_ROLE_KEY non configuré. Fonctionnalités admin désactivées.');
      return null;
    }

    supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
  }
  return supabaseAdmin;
}

/**
 * Configure les headers CORS pour les réponses
 */
function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );
}

/**
 * Gère la requête OPTIONS (preflight CORS)
 * Retourne true si la requête a été gérée, false sinon
 */
function handleCors(req, res) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

/**
 * Extrait le token Bearer depuis les headers
 */
function getAuthToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

/**
 * Vérifie si une méthode HTTP est autorisée
 */
function isMethodAllowed(req, allowedMethods) {
  const method = req.method.toUpperCase();
  return allowedMethods.map(m => m.toUpperCase()).includes(method);
}

module.exports = {
  getSupabaseClient,
  getSupabaseAdmin,
  setCorsHeaders,
  handleCors,
  getAuthToken,
  isMethodAllowed
};

