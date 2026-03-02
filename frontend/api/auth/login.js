const { getSupabaseClient, getSupabaseAdmin, handleCors, isMethodAllowed } = require('../_helpers/supabase');

/**
 * POST /api/auth/login
 * Authentification utilisateur avec email/username et mot de passe
 * 
 * Body: {
 *   "username"?: string,
 *   "email"?: string,
 *   "password": string
 * }
 */
module.exports = async (req, res) => {
  // Gérer CORS
  if (handleCors(req, res)) return;

  // Vérifier méthode
  if (!isMethodAllowed(req, ['POST'])) {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.'
    });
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

    const supabase = getSupabaseClient();
    const supabaseAdmin = getSupabaseAdmin();

    // Option 1: Si vous utilisez Supabase Auth directement avec email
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

    // Option 2: Si vous utilisez un système custom avec username
    // Chercher l'utilisateur par username dans votre table users
    if (username && supabaseAdmin) {
      const { data: user, error: userError } = await supabaseAdmin
        .from('utilisateurs')
        .select('*')
        .eq('username', username)
        .single();

      if (userError || !user) {
        return res.status(401).json({
          success: false,
          message: 'Identifiants incorrects'
        });
      }

      // Vérifier le mot de passe (vous devez implémenter la vérification selon votre système)
      // Exemple avec bcrypt ou votre méthode de hashage
      // const isValid = await bcrypt.compare(password, user.password_hash);
      // if (!isValid) { ... }

      // Pour l'exemple, on assume que la vérification est faite
      // Dans votre cas, vous devrez adapter selon votre système d'authentification

      return res.status(200).json({
        success: true,
        message: 'Authentification réussie',
        data: {
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
            // Ne pas retourner le mot de passe !
          }
        }
      });
    }

    return res.status(400).json({
      success: false,
      message: 'Méthode d\'authentification non supportée'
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

