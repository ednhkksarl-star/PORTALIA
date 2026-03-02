const { getSupabaseAdmin, handleCors, isMethodAllowed } = require('../_helpers/supabase');

/**
 * POST /api/users/create
 * Crée un nouvel utilisateur avec confirmation automatique de l'email
 * 
 * Body: {
 *   email: string,
 *   password?: string (optionnel, généré si absent),
 *   full_name: string,
 *   role: string,
 *   entity_id?: string (optionnel)
 * }
 */
module.exports = async (req, res) => {
  if (handleCors(req, res)) return;

  if (!isMethodAllowed(req, ['POST'])) {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.'
    });
  }

  try {
    const { email, password, full_name, role, entity_id } = req.body;

    // Validation
    if (!email || !full_name || !role) {
      return res.status(400).json({
        success: false,
        message: 'Email, nom complet et rôle sont requis'
      });
    }

    // Valider le format de l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Format d\'email invalide'
      });
    }

    const supabaseAdmin = getSupabaseAdmin();
    
    if (!supabaseAdmin) {
      return res.status(500).json({
        success: false,
        message: 'Supabase Admin client non configuré. Vérifiez SUPABASE_SERVICE_ROLE_KEY.'
      });
    }

    // Valider le rôle dynamiquement depuis la table roles
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('roles')
      .select('code, name, is_active')
      .eq('code', role)
      .eq('is_active', true)
      .single();

    if (roleError || !roleData) {
      // Si le rôle n'existe pas, récupérer la liste des rôles valides pour le message d'erreur
      const { data: allRoles } = await supabaseAdmin
        .from('roles')
        .select('code, name')
        .eq('is_active', true)
        .order('name');

      const validRolesList = allRoles?.map(r => r.code).join(', ') || 'Aucun rôle disponible';
      
      return res.status(400).json({
        success: false,
        message: `Rôle invalide. Le rôle "${role}" n'existe pas ou n'est pas actif. Rôles valides: ${validRolesList}`
      });
    }

    // Générer un mot de passe si non fourni
    const userPassword = password || generateRandomPassword();

    // Vérifier si l'utilisateur existe déjà
    const { data: { users: existingUsers }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    
    if (listError) {
      console.warn('Erreur lors de la vérification des utilisateurs existants:', listError);
    }

    const existingUser = existingUsers?.find(u => u.email === email);

    if (existingUser) {
      // L'utilisateur existe déjà dans auth.users
      // Vérifier si le profil existe
      const { data: existingProfile, error: profileCheckError } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', existingUser.id)
        .single();

      if (existingProfile) {
        return res.status(409).json({
          success: false,
          message: 'Un utilisateur avec cet email existe déjà.',
          data: {
            email: existingUser.email,
            id: existingUser.id,
            email_confirmed: !!existingUser.email_confirmed_at
          }
        });
      }

      // L'utilisateur existe dans auth mais pas de profil - créer le profil
      const { data: newProfile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert([{
          id: existingUser.id,
          email: email,
          full_name: full_name,
          role: role,
          entity_id: entity_id || null,
        }])
        .select()
        .single();

      if (profileError) {
        // Si le profil existe déjà (conflit), utiliser UPSERT
        if (profileError.code === '23505' || profileError.message.includes('duplicate key')) {
          const { data: updatedProfile, error: updateError } = await supabaseAdmin
            .from('profiles')
            .update({
              email: email,
              full_name: full_name,
              role: role,
              entity_id: entity_id || null,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingUser.id)
            .select()
            .single();

          if (updateError) {
            throw new Error('Erreur lors de la mise à jour du profil: ' + updateError.message);
          }

          return res.status(200).json({
            success: true,
            message: 'Profil créé/mis à jour avec succès pour l\'utilisateur existant',
            data: {
              user: existingUser,
              profile: updatedProfile,
              password_info: {
                generated: false,
                message: 'L\'utilisateur existe déjà. Le mot de passe n\'a pas été modifié.'
              }
            }
          });
        }

        throw new Error('Erreur lors de la création du profil: ' + profileError.message);
      }

      return res.status(200).json({
        success: true,
        message: 'Profil créé avec succès pour l\'utilisateur existant',
        data: {
          user: existingUser,
          profile: newProfile,
          password_info: {
            generated: false,
            message: 'L\'utilisateur existe déjà. Le mot de passe n\'a pas été modifié.'
          }
        }
      });
    }

    // Créer un nouvel utilisateur avec l'API Admin (évite le rate limiting)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email,
      password: userPassword,
      email_confirm: true, // Auto-confirmer l'email
      user_metadata: {
        full_name: full_name,
        role: role
      }
    });

    if (authError) {
      // Gérer les erreurs spécifiques
      if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
        return res.status(409).json({
          success: false,
          message: 'Un utilisateur avec cet email existe déjà.'
        });
      }

      throw new Error('Erreur lors de la création de l\'utilisateur: ' + authError.message);
    }

    if (!authData.user) {
      throw new Error('Utilisateur non créé');
    }

    // Le profil devrait être créé automatiquement par le trigger
    // Mais vérifions et créons-le si nécessaire
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    let finalProfile = profileData;

    // Si le profil n'existe pas, le créer
    if (profileError || !profileData) {
      const { data: newProfile, error: createProfileError } = await supabaseAdmin
        .from('profiles')
        .insert([{
          id: authData.user.id,
          email: email,
          full_name: full_name,
          role: role,
          entity_id: entity_id || null,
        }])
        .select()
        .single();

      if (createProfileError) {
        // Si le profil existe déjà (conflit), le récupérer
        if (createProfileError.code === '23505' || createProfileError.message.includes('duplicate key')) {
          const { data: existingProfile } = await supabaseAdmin
            .from('profiles')
            .select('*')
            .eq('id', authData.user.id)
            .single();

          finalProfile = existingProfile;
        } else {
          console.warn('Erreur lors de la création du profil:', createProfileError);
          // L'utilisateur est créé mais le profil échoue - continuer quand même
        }
      } else {
        finalProfile = newProfile;
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Utilisateur créé avec succès',
      data: {
        user: authData.user,
        profile: finalProfile,
        password: password ? undefined : userPassword, // Retourner le mot de passe seulement s'il a été généré
        password_info: password ? {
          provided: true,
          message: 'Le mot de passe fourni a été utilisé.'
        } : {
          generated: true,
          password: userPassword,
          message: 'Un mot de passe sécurisé a été généré automatiquement. Assurez-vous de le communiquer à l\'utilisateur.'
        }
      }
    });

  } catch (error) {
    console.error('Error in /api/users/create:', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur serveur: ' + error.message
    });
  }
};

/**
 * Génère un mot de passe aléatoire sécurisé
 */
function generateRandomPassword() {
  const length = 12;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

