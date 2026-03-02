import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';

/**
 * Hook personnalisé pour gérer l'authentification
 * @returns {Object} { session, user, profile, loading, logout }
 */
export const useAuth = () => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const createProfile = async (userId) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .insert([
            {
              id: userId,
              email: userData.user.email,
              full_name:
                userData.user.user_metadata?.full_name ||
                userData.user.email?.split('@')[0] ||
                'Utilisateur',
              role: userData.user.user_metadata?.role || null,
            },
          ])
          .select()
          .single();

        if (!createError && newProfile) {
          if (newProfile.role) {
            try {
              const { data: roleData } = await supabase
                .from('roles')
                .select('name')
                .eq('code', newProfile.role)
                .single();
              if (roleData) {
                newProfile.role_label = roleData.name;
              }
            } catch (err) {
              console.warn('Could not fetch role label:', err);
            }
          }
          setProfile(newProfile);
          return newProfile;
        }
      }
      return null;
    } catch (createErr) {
      console.error('Error creating profile:', createErr);
      return null;
    }
  };

  const getMinimalProfile = (userData) => {
    if (!userData?.user) return null;
    return {
      id: userData.user.id,
      email: userData.user.email,
      full_name: userData.user.user_metadata?.full_name || userData.user.email?.split('@')[0] || 'Utilisateur',
      role: userData.user.user_metadata?.role || null,
    };
  };

  const fetchProfile = async (userId, retryCount = 0) => {
    try {
      // Requête simple sans timeout complexe pour éviter les problèmes
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.warn(`Profile fetch error (attempt ${retryCount + 1}):`, error);

        // Retry logic for network errors (up to 3 times)
        if (retryCount < 3 && (error.message?.includes('fetch') || error.status === 500 || error.status === 503)) {
          const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
          console.log(`Retrying fetchProfile in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return fetchProfile(userId, retryCount + 1);
        }

        if (error.code === 'PGRST116' || error.message?.includes('No rows')) {
          try {
            const newProfile = await createProfile(userId);
            if (!newProfile) {
              const { data: userData } = await supabase.auth.getUser();
              setProfile(getMinimalProfile(userData));
            }
          } catch (createErr) {
            console.error('Error creating profile:', createErr);
            const { data: userData } = await supabase.auth.getUser();
            setProfile(getMinimalProfile(userData));
          }
        } else {
          console.error('Error fetching profile:', error);
          const { data: userData } = await supabase.auth.getUser();
          setProfile(getMinimalProfile(userData));
        }
      } else if (data) {
        // Définir le profil immédiatement
        setProfile(data);
        
        // Enrichir avec le label du rôle en arrière-plan
        if (data.role) {
          supabase
            .from('roles')
            .select('name')
            .eq('code', data.role)
            .eq('is_active', true)
            .single()
            .then(({ data: roleData }) => {
              if (roleData) {
                setProfile(prev => prev ? { ...prev, role_label: roleData.name } : prev);
              }
            })
            .catch((err) => {
              console.warn('Could not fetch role label:', err);
            });
        }
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Unexpected error fetching profile:', error);
      const { data: userData } = await supabase.auth.getUser();
      setProfile(getMinimalProfile(userData));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    let timeoutId = null;
    
    // Charger la session au montage
    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (!mounted) return;
        
        if (error) {
          console.error('Error getting session:', error);
          setLoading(false);
          return;
        }
        
        setSession(session);
        setUser(session?.user || null);
        
        if (session?.user) {
          await fetchProfile(session.user.id);
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error('Error in initAuth:', error);
        if (mounted) setLoading(false);
      }
    };

    initAuth();
    
    // Timeout de sécurité réduit à 8 secondes
    timeoutId = setTimeout(() => {
      if (mounted) {
        setLoading((prevLoading) => {
          if (prevLoading) {
            console.warn('Auth loading timeout (8s) - forcing loading to false');
            return false;
          }
          return prevLoading;
        });
      }
    }, 8000);

    // Écouter les changements d'authentification
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      
      setSession(session);
      setUser(session?.user || null);
      
      if (session?.user) {
        // Ne pas remettre loading à true ici pour éviter le clignotement
        // mais s'assurer que le profil est mis à jour
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    try {
      // Réinitialiser les états IMMÉDIATEMENT pour éviter la reconnexion
      setSession(null);
      setUser(null);
      setProfile(null);
      setLoading(false);

      // Déconnexion Supabase (avec scope global pour supprimer toutes les sessions)
      await supabase.auth.signOut({ scope: 'global' });

      // Nettoyer les caches du service worker (en arrière-plan)
      if ('caches' in window) {
        try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
        } catch (e) {
          console.warn('Error clearing caches:', e);
        }
      }
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      // Forcer la déconnexion locale même en cas d'erreur
      setSession(null);
      setUser(null);
      setProfile(null);
      setLoading(false);
    }
  };

  return {
    session,
    user,
    profile,
    loading,
    logout,
  };
};

