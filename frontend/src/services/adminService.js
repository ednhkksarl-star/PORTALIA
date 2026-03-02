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
 * Utilise l'API backend pour éviter les problèmes de rate limiting et gérer les conflits
 * 
 * @param {Object} userData - Données de l'utilisateur
 * @returns {Promise<Object>} - Résultat de la création
 */
export const createUserComplete = async (userData) => {
    try {
        // Utiliser l'API backend qui utilise l'API Admin
        // Cela évite les problèmes de rate limiting et gère mieux les conflits
        const response = await fetch('/api/users/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: userData.email,
                password: userData.password || undefined, // Ne pas envoyer si vide
                full_name: userData.full_name,
                role: userData.role,
                entity_id: userData.entity_id || null,
            })
        });

        const result = await response.json();

        if (!response.ok) {
            // Gérer les erreurs spécifiques
            if (response.status === 409) {
                throw new Error(result.message || 'Un utilisateur avec cet email existe déjà.');
            }
            throw new Error(result.message || 'Erreur lors de la création de l\'utilisateur');
        }

        if (!result.success) {
            throw new Error(result.message || 'Erreur lors de la création de l\'utilisateur');
        }

        // Retourner les données dans le format attendu
        return {
            user: result.data.user,
            profile: result.data.profile,
            password: result.data.password || result.data.password_info?.password, // Mot de passe généré si disponible
            session: null // L'API admin ne retourne pas de session
        };

    } catch (error) {
        console.error('Error in createUserComplete:', error);
        
        // Gérer les erreurs de réseau
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            throw new Error('Erreur de connexion. Vérifiez votre connexion internet.');
        }

        // Gérer les erreurs de rate limiting
        if (error.message.includes('429') || error.message.includes('rate limit') || error.message.includes('after')) {
            throw new Error('Trop de tentatives. Veuillez patienter quelques secondes avant de réessayer.');
        }

        throw error;
    }
};

