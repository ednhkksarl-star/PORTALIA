/**
 * Service Admin pour Supabase
 * Gère les opérations nécessitant l'API Admin de Supabase
 * Note: Pour la création d'utilisateurs, on utilise une Edge Function ou un endpoint backend
 */

import { supabase } from './supabase';

/**
 * Crée un utilisateur dans Supabase Auth via une Edge Function
 * Note: Cette fonction nécessite une Edge Function Supabase configurée
 * ou un endpoint backend qui utilise la clé service_role
 * 
 * @param {Object} userData - Données de l'utilisateur
 * @param {string} userData.email - Email de l'utilisateur
 * @param {string} userData.password - Mot de passe
 * @param {string} userData.full_name - Nom complet
 * @param {string} userData.role - Rôle de l'utilisateur
 * @param {string} userData.entity_id - ID de l'entité (optionnel)
 * @returns {Promise<Object>} - Utilisateur créé
 */
export const createUserWithAuth = async (userData) => {
    try {
        // Option 1: Utiliser une Edge Function Supabase (recommandé)
        // Décommenter et configurer si vous avez créé une Edge Function
        /*
        const { data, error } = await supabase.functions.invoke('create-user', {
            body: {
                email: userData.email,
                password: userData.password,
                full_name: userData.full_name,
                role: userData.role,
                entity_id: userData.entity_id,
                auto_confirm: true
            }
        });

        if (error) throw error;
        return data;
        */

        // Option 2: Créer directement via auth.signUp (créera un utilisateur non confirmé)
        // Cette méthode nécessite que l'utilisateur confirme son email
        const { data, error } = await supabase.auth.signUp({
            email: userData.email,
            password: userData.password || generateRandomPassword(),
            options: {
                data: {
                    full_name: userData.full_name,
                    role: userData.role
                },
                emailRedirectTo: window.location.origin
            }
        });

        if (error) throw error;

        // Si l'utilisateur est créé, créer le profil
        if (data.user) {
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .insert([{
                    id: data.user.id, // Utiliser l'ID de l'utilisateur auth
                    email: userData.email,
                    full_name: userData.full_name,
                    role: userData.role,
                    entity_id: userData.entity_id || null,
                }])
                .select()
                .single();

            if (profileError) {
                console.error('Error creating profile:', profileError);
                // Note: L'utilisateur est créé dans auth mais le profil échoue
                // Vous pourriez vouloir nettoyer l'utilisateur auth ici
                throw profileError;
            }

            return {
                user: data.user,
                profile: profileData,
                session: data.session
            };
        }

        return data;
    } catch (error) {
        console.error('Error creating user:', error);
        throw error;
    }
};

/**
 * Génère un mot de passe aléatoire sécurisé
 * @returns {string} - Mot de passe généré
 */
const generateRandomPassword = () => {
    const length = 12;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
};

/**
 * Crée un utilisateur et son profil en une seule opération
 * Utilise auth.signUp puis crée le profil
 * 
 * @param {Object} userData - Données de l'utilisateur
 * @returns {Promise<Object>} - Résultat de la création
 */
export const createUserComplete = async (userData) => {
    try {
        // Générer un mot de passe si non fourni
        const password = userData.password || generateRandomPassword();

        // Créer l'utilisateur dans Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: userData.email,
            password: password,
            options: {
                data: {
                    full_name: userData.full_name,
                    role: userData.role
                },
                emailRedirectTo: window.location.origin
            }
        });

        if (authError) {
            // Si l'utilisateur existe déjà, essayer de créer juste le profil
            if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
                // Vérifier si le profil existe déjà
                const { data: existingProfile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('email', userData.email)
                    .single();

                if (existingProfile) {
                    throw new Error('Un utilisateur avec cet email existe déjà.');
                }

                // Essayer de récupérer l'utilisateur depuis auth
                // Note: On ne peut pas utiliser admin.getUserByEmail côté client
                // Dans ce cas, on indique à l'admin de créer manuellement
                throw new Error('Un utilisateur avec cet email existe déjà dans Supabase Auth. Veuillez créer le profil manuellement dans Supabase Dashboard.');
            }
            throw authError;
        }

        // Si l'utilisateur est créé, créer le profil
        if (authData.user) {
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .insert([{
                    id: authData.user.id,
                    email: userData.email,
                    full_name: userData.full_name,
                    role: userData.role,
                    entity_id: userData.entity_id || null,
                }]);

            if (profileError) {
                console.error('Error creating profile:', profileError);
                // Note: L'utilisateur est créé dans auth mais le profil échoue
                // L'utilisateur devra être supprimé manuellement ou via une fonction de nettoyage
                throw new Error('Utilisateur créé dans Auth mais échec de création du profil: ' + profileError.message);
            }

            return {
                user: authData.user,
                profile: profileData,
                password: password, // Retourner le mot de passe généré pour l'envoyer à l'utilisateur
                session: authData.session
            };
        }

        throw new Error('Utilisateur non créé');
    } catch (error) {
        console.error('Error in createUserComplete:', error);
        throw error;
    }
};

