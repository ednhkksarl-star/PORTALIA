import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

/**
 * Hook pour rediriger automatiquement l'utilisateur selon son rôle après login
 * @param {Object} profile - Le profil de l'utilisateur
 * @param {Boolean} isAuthenticated - Si l'utilisateur est authentifié
 */
export const useRoleRedirect = (profile, isAuthenticated) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Ne rediriger que si on est authentifié et sur la page de login
    if (!isAuthenticated || !profile || location.pathname !== '/login') {
      return;
    }

    // Récupérer la redirection demandée (depuis le state ou query params)
    const from = location.state?.from?.pathname || '/';
    
    // Si une redirection spécifique est demandée, l'utiliser
    if (from !== '/login' && from !== '/') {
      navigate(from, { replace: true });
      return;
    }

    // Sinon, rediriger selon le rôle
    const roleCode = (profile.role || '').toLowerCase();

    // VPM ou Administrateur → Dashboard complet
    if (
      roleCode.includes('admin') ||
      roleCode.includes('vpm') ||
      roleCode.includes('vice')
    ) {
      navigate('/', { replace: true });
      return;
    }

    // Assistant VPM → Dashboard avec accès aux audiences et agenda
    if (
      roleCode.includes('assistant') ||
      roleCode.includes('parsec') ||
      roleCode.includes('directeur') ||
      roleCode.includes('dircab')
    ) {
      navigate('/', { replace: true, state: { activeSection: 'audiences' } });
      return;
    }

    // Chef de Protocole → Module Visiteurs
    if (roleCode.includes('chef') && roleCode.includes('protocole')) {
      navigate('/', { replace: true, state: { activeSection: 'visiteurs' } });
      return;
    }

    // Agent de Protocole → Module Visiteurs (vue simplifiée)
    if (roleCode.includes('protocole') || roleCode.includes('agent')) {
      navigate('/', { replace: true, state: { activeSection: 'visiteurs' } });
      return;
    }

    // Par défaut → Dashboard
    navigate('/', { replace: true });
  }, [profile, isAuthenticated, navigate, location]);
};

/**
 * Fonction utilitaire pour obtenir la route par défaut d'un rôle
 * @param {String} roleCode - Le code du rôle
 * @returns {String} - La route par défaut
 */
export const getDefaultRouteForRole = (roleCode) => {
  if (!roleCode) return '/';

  const role = roleCode.toLowerCase();

  // VPM ou Administrateur
  if (role.includes('admin') || role.includes('vpm') || role.includes('vice')) {
    return '/';
  }

  // Assistant VPM, DirCab, ParSec
  if (
    role.includes('assistant') ||
    role.includes('parsec') ||
    role.includes('directeur') ||
    role.includes('dircab')
  ) {
    return '/';
  }

  // Protocole
  if (role.includes('protocole') || role.includes('agent')) {
    return '/';
  }

  return '/';
};

/**
 * Fonction utilitaire pour obtenir la section par défaut d'un rôle
 * @param {String} roleCode - Le code du rôle
 * @returns {String} - La section par défaut du dashboard
 */
export const getDefaultSectionForRole = (roleCode) => {
  if (!roleCode) return 'dashboard';

  const role = roleCode.toLowerCase();

  // VPM ou Administrateur → Dashboard
  if (role.includes('admin') || role.includes('vpm') || role.includes('vice')) {
    return 'dashboard';
  }

  // Assistant VPM, DirCab, ParSec → Audiences
  if (
    role.includes('assistant') ||
    role.includes('parsec') ||
    role.includes('directeur') ||
    role.includes('dircab')
  ) {
    return 'audiences';
  }

  // Protocole → Visiteurs
  if (role.includes('protocole') || role.includes('agent')) {
    return 'visiteurs';
  }

  return 'dashboard';
};

