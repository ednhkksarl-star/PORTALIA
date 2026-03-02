const { getSupabaseAdmin, handleCors, isMethodAllowed } = require('../_helpers/supabase');

/**
 * GET /api/users - Liste des utilisateurs
 * POST /api/users - Actions sur les utilisateurs (reset-password)
 * 
 * POST body options:
 * - action: 'reset-password'
 *   - email + newPassword (réinitialiser un user)
 *   - resetAll: true + newPassword (réinitialiser tous les non-admin)
 */
module.exports = async (req, res) => {
  if (handleCors(req, res)) return;

  // GET - Liste des utilisateurs
  if (req.method === 'GET') {
    if (!isMethodAllowed(req, ['GET'])) {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed. Use GET.'
      });
    }

    try {
      const supabaseAdmin = getSupabaseAdmin();
      
      if (!supabaseAdmin) {
        return res.status(500).json({
          success: false,
          message: 'Supabase Admin client non configuré. Vérifiez SUPABASE_SERVICE_ROLE_KEY dans les variables d\'environnement.'
        });
      }

      // Récupérer tous les utilisateurs depuis auth.users (nécessite admin)
      const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers();

      if (authError) {
        return res.status(500).json({
          success: false,
          message: 'Erreur lors de la récupération des utilisateurs: ' + authError.message
        });
      }

      // Récupérer les profils depuis la table profiles
      const { data: profiles, error: profilesError } = await supabaseAdmin
        .from('profiles')
        .select('*');

      if (profilesError) {
        console.warn('Erreur lors de la récupération des profils:', profilesError);
      }

      // Combiner les données
      const usersWithProfiles = (authUsers?.users || []).map(authUser => {
        const profile = (profiles || []).find(p => p.id === authUser.id);
        return {
          id: authUser.id,
          email: authUser.email,
          email_confirmed: authUser.email_confirmed_at ? true : false,
          created_at: authUser.created_at,
          last_sign_in: authUser.last_sign_in_at,
          // Les informations du profil
          full_name: profile?.full_name || null,
          role: profile?.role || null,
          entity_id: profile?.entity_id || null,
          // ⚠️ IMPORTANT: Le mot de passe est hashé et ne peut pas être récupéré
          password_info: {
            hashed: true,
            recoverable: false,
            message: 'Les mots de passe sont hashés avec bcrypt et ne peuvent pas être récupérés en clair. Utilisez la réinitialisation de mot de passe.'
          }
        };
      });

      return res.status(200).json({
        success: true,
        message: `Liste des utilisateurs (${usersWithProfiles.length} trouvé(s))`,
        data: usersWithProfiles,
        info: {
          total: usersWithProfiles.length,
          note: '⚠️ Les mots de passe sont hashés et ne peuvent PAS être récupérés en clair. Pour réinitialiser un mot de passe, utilisez Supabase Dashboard ou créez un endpoint de réinitialisation.'
        }
      });

    } catch (error) {
      console.error('Error in /api/users:', error);
      return res.status(500).json({
        success: false,
        message: 'Erreur serveur: ' + error.message
      });
    }
  }

  // POST - Actions sur les utilisateurs
  if (req.method === 'POST') {
    if (!isMethodAllowed(req, ['POST'])) {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed. Use POST.'
      });
    }

    try {
      const { action, email, newPassword, resetAll } = req.body;

      // Action: reset-password
      if (action === 'reset-password') {
        // Mode: Réinitialiser tous les non-admin
        if (resetAll === true) {
          const password = newPassword || 'Misdac@2025';

          if (password.length < 6) {
            return res.status(400).json({
              success: false,
              message: 'Le mot de passe doit contenir au moins 6 caractères'
            });
          }

          const supabaseAdmin = getSupabaseAdmin();
          
          if (!supabaseAdmin) {
            return res.status(500).json({
              success: false,
              message: 'Supabase Admin client non configuré'
            });
          }

          // Récupérer tous les utilisateurs
          const { data: { users }, error: usersError } = await supabaseAdmin.auth.admin.listUsers();

          if (usersError) {
            return res.status(500).json({
              success: false,
              message: 'Erreur lors de la récupération des utilisateurs: ' + usersError.message
            });
          }

          // Récupérer les profils pour vérifier les rôles
          const { data: profiles, error: profilesError } = await supabaseAdmin
            .from('profiles')
            .select('id, role');

          if (profilesError) {
            console.warn('Erreur lors de la récupération des profils:', profilesError);
          }

          // Créer un map des rôles par ID utilisateur
          const roleMap = new Map();
          (profiles || []).forEach(profile => {
            roleMap.set(profile.id, profile.role);
          });

          // Filtrer les utilisateurs non-admin
          const nonAdminUsers = users.filter(user => {
            const role = roleMap.get(user.id);
            // Exclure admin_national et admin_provincial
            return role !== 'admin_national' && role !== 'admin_provincial';
          });

          if (nonAdminUsers.length === 0) {
            return res.status(200).json({
              success: true,
              message: 'Aucun utilisateur non-admin trouvé',
              data: {
                total_users: users.length,
                non_admin_count: 0,
                updated: []
              }
            });
          }

          // Réinitialiser les mots de passe
          const results = {
            success: [],
            errors: []
          };

          for (const user of nonAdminUsers) {
            try {
              const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
                user.id,
                { password: password }
              );

              if (error) {
                results.errors.push({
                  email: user.email,
                  error: error.message
                });
              } else {
                const role = roleMap.get(user.id) || 'N/A';
                results.success.push({
                  email: user.email,
                  role: role,
                  updated_at: data.user.updated_at
                });
              }
            } catch (error) {
              results.errors.push({
                email: user.email,
                error: error.message
              });
            }
          }

          return res.status(200).json({
            success: true,
            message: `${results.success.length} mot(s) de passe réinitialisé(s) avec succès`,
            data: {
              total_users: users.length,
              non_admin_count: nonAdminUsers.length,
              updated_count: results.success.length,
              error_count: results.errors.length,
              updated: results.success,
              errors: results.errors.length > 0 ? results.errors : undefined
            }
          });
        }

        // Mode: Réinitialiser un seul utilisateur
        if (!email || !newPassword) {
          return res.status(400).json({
            success: false,
            message: 'Email et nouveau mot de passe requis (ou utilisez resetAll: true pour réinitialiser tous les non-admin)'
          });
        }

        if (newPassword.length < 6) {
          return res.status(400).json({
            success: false,
            message: 'Le mot de passe doit contenir au moins 6 caractères'
          });
        }

        const supabaseAdmin = getSupabaseAdmin();
        
        if (!supabaseAdmin) {
          return res.status(500).json({
            success: false,
            message: 'Supabase Admin client non configuré'
          });
        }

        // Trouver l'utilisateur par email
        const { data: { users }, error: findError } = await supabaseAdmin.auth.admin.listUsers();

        if (findError) {
          return res.status(500).json({
            success: false,
            message: 'Erreur lors de la recherche de l\'utilisateur: ' + findError.message
          });
        }

        const user = users.find(u => u.email === email);

        if (!user) {
          return res.status(404).json({
            success: false,
            message: 'Utilisateur non trouvé'
          });
        }

        // Mettre à jour le mot de passe
        const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
          user.id,
          { password: newPassword }
        );

        if (error) {
          return res.status(500).json({
            success: false,
            message: 'Erreur lors de la réinitialisation du mot de passe: ' + error.message
          });
        }

        return res.status(200).json({
          success: true,
          message: 'Mot de passe réinitialisé avec succès',
          data: {
            email: data.user.email,
            updated_at: data.user.updated_at
          }
        });
      }

      // Action non reconnue
      return res.status(400).json({
        success: false,
        message: 'Action non reconnue. Utilisez action: "reset-password".'
      });

    } catch (error) {
      console.error('Error in /api/users POST:', error);
      return res.status(500).json({
        success: false,
        message: 'Erreur serveur: ' + error.message
      });
    }
  }

  // Méthode non supportée
  return res.status(405).json({
    success: false,
    message: 'Method not allowed. Use GET or POST.'
  });
};

