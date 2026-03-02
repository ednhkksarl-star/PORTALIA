import { supabase } from './supabase';

/**
 * Service pour gérer les rôles de manière dynamique
 */

let rolesCache = null;
let rolesCacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Initialise le cache des rôles au démarrage
 */
export const initializeRolesCache = async () => {
  try {
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (!error && data) {
      rolesCache = data;
      rolesCacheTimestamp = Date.now();
      console.log('Roles cache initialized:', data.length, 'roles');
    }
  } catch (err) {
    console.warn('Failed to initialize roles cache:', err);
  }
};

/**
 * Récupère tous les rôles actifs depuis la base de données
 * @returns {Promise<Array>} Liste des rôles
 */
export const fetchRoles = async () => {
  try {
    // Vérifier le cache
    const now = Date.now();
    if (rolesCache && rolesCacheTimestamp && (now - rolesCacheTimestamp) < CACHE_DURATION) {
      return rolesCache;
    }

    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw error;

    // Mettre en cache
    rolesCache = data || [];
    rolesCacheTimestamp = now;

    return rolesCache;
  } catch (err) {
    console.error('Error fetching roles:', err);
    // Retourner les rôles par défaut en cas d'erreur
    return getDefaultRoles();
  }
};

/**
 * Récupère tous les rôles (actifs et inactifs) - pour les admins
 * @returns {Promise<Array>} Liste de tous les rôles
 */
export const fetchAllRoles = async () => {
  try {
    const { data, error } = await supabase
      .from('roles')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;

    return data || [];
  } catch (err) {
    console.error('Error fetching all roles:', err);
    return getDefaultRoles();
  }
};

/**
 * Récupère un rôle par son code
 * @param {string} code - Code du rôle
 * @returns {Promise<Object|null>} Le rôle ou null
 */
export const getRoleByCode = async (code) => {
  const roles = await fetchRoles();
  return roles.find(r => r.code === code) || null;
};

/**
 * Récupère le label d'un rôle par son code
 * @param {string} code - Code du rôle
 * @returns {Promise<string>} Le nom du rôle
 */
export const getRoleLabel = async (code) => {
  if (!code) return code;
  const role = await getRoleByCode(code);
  return role ? role.name : code;
};

/**
 * Récupère les options de rôles pour les selects
 * @returns {Promise<Array>} Liste d'options {value, label}
 */
export const getRoleOptions = async () => {
  const roles = await fetchRoles();
  return roles.map(role => ({
    value: role.code,
    label: role.name
  }));
};

/**
 * Récupère les rôles par défaut (fallback si la table n'existe pas)
 * @returns {Array} Liste des rôles par défaut
 */
const getDefaultRoles = () => {
  return [
    { code: 'admin_national', name: 'Administrateur National', is_active: true },
    { code: 'admin_provincial', name: 'Administrateur Provincial', is_active: true },
    { code: 'chef_service', name: 'Chef de Service', is_active: true },
    { code: 'agent_accueil', name: 'Agent d\'Accueil', is_active: true },
    { code: 'agent_courrier', name: 'Agent Courrier', is_active: true },
    { code: 'securite', name: 'Sécurité', is_active: true },
    { code: 'dpo', name: 'Délégué à la Protection des Données', is_active: true },
    { code: 'auditeur', name: 'Auditeur', is_active: true }
  ];
};

/**
 * Invalide le cache des rôles
 */
export const invalidateRolesCache = () => {
  rolesCache = null;
  rolesCacheTimestamp = null;
};

/**
 * Vérifie si un rôle est un rôle admin (dynamique depuis la base de données)
 * @param {string} roleCode - Code du rôle
 * @returns {Promise<boolean>}
 */
export const isAdminRole = async (roleCode) => {
  if (!roleCode) return false;
  const roles = await fetchRoles();
  const role = roles.find(r => r.code === roleCode);
  if (!role) return false;
  // Vérifier si le code contient "admin" ou si le rôle a une permission spéciale
  return role.code.includes('admin') || (role.permissions && role.permissions.is_admin === true);
};

/**
 * Vérifie si un rôle est un rôle admin (version synchrone avec cache)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const isAdminRoleSync = (roleCode, rolesCache = null) => {
  if (!roleCode) return false;
  // Utiliser le cache si fourni et non vide
  if (rolesCache && Array.isArray(rolesCache) && rolesCache.length > 0) {
    const role = rolesCache.find(r => r.code === roleCode);
    if (!role) return false;
    return role.code.includes('admin') || (role.permissions && role.permissions.is_admin === true);
  }
  // Fallback pour compatibilité - vérifier directement le roleCode
  return roleCode === 'admin_national' || roleCode === 'admin_provincial' || roleCode.includes('admin');
};

/**
 * Vérifie si un rôle est un chef de service (dynamique)
 * @param {string} roleCode - Code du rôle
 * @returns {Promise<boolean>}
 */
export const isChefServiceRole = async (roleCode) => {
  if (!roleCode) return false;
  const roles = await fetchRoles();
  const role = roles.find(r => r.code === roleCode);
  if (!role) return false;
  return role.code.includes('chef') || role.code === 'chef_service';
};

/**
 * Vérifie si un rôle est un agent d'accueil (dynamique)
 * @param {string} roleCode - Code du rôle
 * @returns {Promise<boolean>}
 */
export const isAgentAccueilRole = async (roleCode) => {
  if (!roleCode) return false;
  const roles = await fetchRoles();
  const role = roles.find(r => r.code === roleCode);
  if (!role) return false;
  return role.code.includes('accueil') || role.code === 'agent_accueil';
};

/**
 * Vérifie si un rôle est un agent de protocole (dynamique)
 * @param {string} roleCode - Code du rôle
 * @returns {Promise<boolean>}
 */
export const isProtocolRole = async (roleCode) => {
  if (!roleCode) return false;
  const roles = await fetchRoles();
  const role = roles.find(r => r.code === roleCode);
  if (!role) return false;
  return role.code.includes('protocole') || role.code.includes('accueil');
};

/**
 * Vérifie si un rôle est un chef de protocole (dynamique)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const isChefProtocoleRole = (roleCode, rolesCache = null) => {
  if (!roleCode) return false;
  // Vérifier si rolesCache est un tableau non vide
  if (rolesCache && Array.isArray(rolesCache) && rolesCache.length > 0) {
    const role = rolesCache.find(r => r.code === roleCode);
    return role ? (role.code === 'chef_protocole' || role.code.includes('chef_protocole')) : false;
  }
  // Fallback pour compatibilité
  return roleCode === 'chef_protocole' || roleCode.includes('chef_protocole');
};

/**
 * Vérifie si un rôle est réception centrale (dynamique)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const isReceptionCentraleRole = (roleCode, rolesCache = null) => {
  if (!roleCode) return false;
  // Vérifier si rolesCache est un tableau non vide
  if (rolesCache && Array.isArray(rolesCache) && rolesCache.length > 0) {
    const role = rolesCache.find(r => r.code === roleCode);
    return role ? (role.code === 'reception_centrale' || role.code.includes('reception_centrale')) : false;
  }
  // Fallback pour compatibilité
  return roleCode === 'reception_centrale' || roleCode.includes('reception_centrale');
};

/**
 * Vérifie si un rôle est protocole orientation (dynamique)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const isProtocoleOrientationRole = (roleCode, rolesCache = null) => {
  if (!roleCode) return false;
  // Vérifier si rolesCache est un tableau non vide
  if (rolesCache && Array.isArray(rolesCache) && rolesCache.length > 0) {
    const role = rolesCache.find(r => r.code === roleCode);
    return role ? (role.code === 'protocole_orientation' || role.code.includes('protocole_orientation')) : false;
  }
  // Fallback pour compatibilité
  return roleCode === 'protocole_orientation' || roleCode.includes('protocole_orientation');
};

/**
 * Vérifie si un rôle est un rôle protocole (chef_protocole, protocole_orientation, reception_centrale)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const isAnyProtocolRole = (roleCode, rolesCache = null) => {
  if (!roleCode) return false;
  return isChefProtocoleRole(roleCode, rolesCache) || 
         isProtocoleOrientationRole(roleCode, rolesCache) || 
         isReceptionCentraleRole(roleCode, rolesCache);
};

/**
 * Vérifie si un rôle est un assistant VPM (synchrone, avec cache)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @param {Object} profile - Profil utilisateur (optionnel, pour vérifier l'email)
 * @returns {boolean}
 */
export const isAssistantVPMRole = (roleCode, rolesCache = null, profile = null) => {
  // Détection uniquement par rôle (aucun email en dur) pour accepter tous les domaines
  if (!roleCode) {
    return false;
  }

  // Vérifier le code du rôle
  const roleCodeLower = roleCode.toLowerCase();
  if (roleCodeLower.includes('assistant') && roleCodeLower.includes('vpm')) {
    return true;
  }
  if (roleCodeLower === 'assistant_vpm' || roleCodeLower === 'assvpm' || roleCodeLower === 'ass_vpm') {
    return true;
  }

  // Vérifier dans le cache des rôles (seulement si non vide)
  if (rolesCache && Array.isArray(rolesCache) && rolesCache.length > 0) {
    const role = rolesCache.find(r => r.code === roleCode);
    if (role) {
      const roleNameLower = (role.name || '').toLowerCase();
      const roleCodeLower = (role.code || '').toLowerCase();
      return (roleNameLower.includes('assistant') && roleNameLower.includes('vpm')) ||
        (roleCodeLower.includes('assistant') && roleCodeLower.includes('vpm'));
    }
  }

  return false;
};

/**
 * Vérifie si un rôle est secrétaire de cabinet / secab / parsec (synchrone, avec cache)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const isSecabRole = (roleCode, rolesCache = null) => {
  if (!roleCode) return false;
  const roleCodeLower = roleCode.toLowerCase();
  return (
    roleCodeLower.includes('secretaire') ||
    roleCodeLower.includes('secab') ||
    roleCodeLower.includes('parsec') ||
    roleCodeLower.includes('sec_particulier')
  );
};

/**
 * Vérifie si un rôle est directeur de cabinet / dircab (synchrone, avec cache)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const isDircabRole = (roleCode, rolesCache = null) => {
  if (!roleCode) return false;
  const roleCodeLower = roleCode.toLowerCase();
  return (
    roleCodeLower.includes('directeur') ||
    roleCodeLower.includes('dircab')
  );
};

/**
 * Vérifie si un rôle est un agent courrier (dynamique)
 * @param {string} roleCode - Code du rôle
 * @returns {Promise<boolean>}
 */
export const isAgentCourrierRole = async (roleCode) => {
  if (!roleCode) return false;
  const roles = await fetchRoles();
  const role = roles.find(r => r.code === roleCode);
  if (!role) return false;
  return role.code.includes('courrier') || role.code === 'agent_courrier';
};

/**
 * Vérifie si un rôle a une permission spécifique
 * @param {string} roleCode - Code du rôle
 * @param {string} permission - Nom de la permission
 * @returns {Promise<boolean>}
 */
export const hasPermission = async (roleCode, permission) => {
  if (!roleCode || !permission) return false;
  const roles = await fetchRoles();
  const role = roles.find(r => r.code === roleCode);
  if (!role || !role.permissions) return false;
  return role.permissions[permission] === true;
};

/**
 * Vérifie si un rôle est dans une liste de codes de rôles autorisés (dynamique)
 * @param {string} roleCode - Code du rôle à vérifier
 * @param {Array<string>} allowedRoleCodes - Liste des codes de rôles autorisés
 * @returns {Promise<boolean>}
 */
export const isRoleAllowed = async (roleCode, allowedRoleCodes) => {
  if (!roleCode || !allowedRoleCodes || allowedRoleCodes.length === 0) return false;
  const roles = await fetchRoles();
  // Vérifier si le rôle existe et est actif
  const role = roles.find(r => r.code === roleCode && r.is_active);
  if (!role) return false;
  // Vérifier si le code est dans la liste autorisée
  return allowedRoleCodes.includes(roleCode);
};

/**
 * Récupère le premier rôle actif disponible (pour valeurs par défaut)
 * @returns {Promise<string>} Code du premier rôle actif
 */
export const getDefaultRole = async () => {
  const roles = await fetchRoles();
  if (roles.length === 0) return 'agent_accueil'; // Fallback
  // Préférer agent_accueil s'il existe, sinon le premier rôle actif
  const agentAccueil = roles.find(r => r.code === 'agent_accueil' && r.is_active);
  return agentAccueil ? agentAccueil.code : roles[0].code;
};

/**
 * Récupère la couleur d'un rôle (version synchrone avec cache)
 * @param {string} roleCode - Code du rôle
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {string} Classes CSS pour la couleur
 */
export const getRoleColor = (roleCode, rolesCache = null) => {
  if (!roleCode) return 'bg-gray-100 text-gray-800';

  // Utiliser le cache si fourni
  if (rolesCache) {
    const role = rolesCache.find(r => r.code === roleCode);
    if (role && role.color) {
      const colorMap = {
        'purple': 'bg-purple-100 text-purple-800',
        'indigo': 'bg-indigo-100 text-indigo-800',
        'blue': 'bg-blue-100 text-blue-800',
        'green': 'bg-green-100 text-green-800',
        'yellow': 'bg-yellow-100 text-yellow-800',
        'red': 'bg-red-100 text-red-800',
        'teal': 'bg-teal-100 text-teal-800',
        'orange': 'bg-orange-100 text-orange-800',
        'gray': 'bg-gray-100 text-gray-800',
      };
      return colorMap[role.color] || 'bg-gray-100 text-gray-800';
    }
  }

  // Couleurs par défaut basées sur le code (fallback)
  const defaultColors = {
    'admin_national': 'bg-purple-100 text-purple-800',
    'admin_provincial': 'bg-indigo-100 text-indigo-800',
    'chef_service': 'bg-blue-100 text-blue-800',
    'agent_accueil': 'bg-green-100 text-green-800',
    'agent_courrier': 'bg-yellow-100 text-yellow-800',
    'securite': 'bg-red-100 text-red-800',
    'dpo': 'bg-teal-100 text-teal-800',
    'auditeur': 'bg-orange-100 text-orange-800',
  };

  return defaultColors[roleCode] || 'bg-gray-100 text-gray-800';
};

/**
 * Vérifie si un utilisateur peut voir toutes les données (statistiques globales)
 * Rôles avec vue globale : Admin National, Admin Provincial, Chef de Protocole,
 * Réception Centrale, Protocole Orientation, Assistant VPM, Directeur de Cabinet (DirCab)
 * Le DirCab voit les audiences/visiteurs du VPM ; il peut filtrer sur "Mes audiences" pour les siennes.
 * @param {Object} profile - Profil utilisateur
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const canSeeAllData = (profile, rolesCache = null) => {
  if (!profile) return false;
  
  const isAdmin = isAdminRoleSync(profile.role, rolesCache);
  const isAdminProvincial = profile?.role === 'admin_provincial';
  const isAssistantVPM = isAssistantVPMRole(profile.role, rolesCache, profile);
  const isChefProtocole = isChefProtocoleRole(profile.role, rolesCache);
  const isReceptionCentrale = isReceptionCentraleRole(profile.role, rolesCache);
  const isProtocoleOrientation = isProtocoleOrientationRole(profile.role, rolesCache);
  const isDirCab = isDircabRole(profile.role, rolesCache);
  
  return isAdmin || isAdminProvincial || isAssistantVPM || 
         isChefProtocole || isReceptionCentrale || isProtocoleOrientation || isDirCab;
};

/**
 * Vérifie si un visiteur appartient à un utilisateur (via host_id ou host_name)
 * @param {Object} visitor - Visiteur à vérifier
 * @param {Object} profile - Profil utilisateur
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const belongsToUser = (visitor, profile, rolesCache = null) => {
  if (!visitor || !profile) return false;

  // Priorité 1: Vérifier par host_id (correspondance exacte)
  if (visitor.host_id && visitor.host_id === profile.id) return true;

  // Priorité 2: Vérifier par host_name avec full_name (correspondance stricte)
  if (visitor.host_name && profile.full_name) {
    const hostNameLower = visitor.host_name.toLowerCase().trim();
    const profileNameLower = profile.full_name.toLowerCase().trim();
    if (hostNameLower === profileNameLower || hostNameLower.includes(profileNameLower)) {
      return true;
    }
  }

  // Priorité 3: Vérifier par host_name avec le nom du rôle/service
  if (visitor.host_name && profile.role) {
    // D'abord essayer avec le cache des rôles
    if (rolesCache && Array.isArray(rolesCache) && rolesCache.length > 0) {
      const role = rolesCache.find(r => r.code === profile.role);
      if (role && role.name) {
        const hostNameLower = visitor.host_name.toLowerCase().trim();
        const roleNameLower = role.name.toLowerCase().trim();
        // Matcher si le host_name contient le nom du rôle (ex: "Conseiller financier")
        if (hostNameLower.includes(roleNameLower) || roleNameLower.includes(hostNameLower)) {
          return true;
        }
      }
    }
    
    // Fallback: Si pas de cache, essayer de matcher directement avec le code du rôle
    // (ex: "chef_service" -> "Chef de Service", "conseiller_financier" -> "Conseiller financier")
    const hostNameLower = visitor.host_name.toLowerCase().trim();
    const roleCode = profile.role.toLowerCase();
    
    // Convertir le code de rôle en nom approximatif
    const roleNameFromCode = roleCode
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    
    if (hostNameLower.includes(roleNameFromCode.toLowerCase()) || 
        hostNameLower.includes(roleCode.replace('_', ' '))) {
      return true;
    }
  }

  return false;
};

/**
 * "Mine" strict pour le filtre "Mes audiences uniquement" : uniquement host_id = profile.id
 * (évite que le DirCab voie les audiences VPM quand il filtre sur "Mes audiences")
 */
export const audienceBelongsToUserMineOnly = (audience, profile) => {
  if (!audience || !profile) return false;
  return !!(audience.host_id && audience.host_id === profile.id);
};

/**
 * "Mine" strict pour le filtre "Mes visiteurs uniquement" : uniquement host_id = profile.id
 */
export const belongsToUserMineOnly = (visitor, profile) => {
  if (!visitor || !profile) return false;
  return !!(visitor.host_id && visitor.host_id === profile.id);
};

/**
 * Vérifie si une audience appartient à un utilisateur (via host_id, service_id ou service_name)
 * @param {Object} audience - Audience à vérifier
 * @param {Object} profile - Profil utilisateur
 * @param {Array} rolesCache - Cache des rôles (optionnel)
 * @returns {boolean}
 */
export const audienceBelongsToUser = (audience, profile, rolesCache = null) => {
  if (!audience || !profile) return false;

  // Priorité 1: Vérifier par host_id (correspondance exacte)
  if (audience.host_id && audience.host_id === profile.id) return true;

  // Priorité 2: Vérifier par service_id si l'utilisateur a un entity_id (correspondance exacte)
  if (profile.entity_id && audience.service_id === profile.entity_id) return true;

  // Priorité 3: Vérifier par service_name avec full_name (correspondance stricte)
  if (!audience.host_id && audience.service_name && profile.full_name) {
    const serviceNameLower = audience.service_name.toLowerCase().trim();
    const profileNameLower = profile.full_name.toLowerCase().trim();
    if (serviceNameLower === profileNameLower || serviceNameLower.includes(profileNameLower)) {
      return true;
    }
  }

  // Priorité 4: Vérifier par service_name avec le nom du rôle/service
  if (!audience.host_id && audience.service_name && profile.role) {
    // D'abord essayer avec le cache des rôles
    if (rolesCache && Array.isArray(rolesCache) && rolesCache.length > 0) {
      const role = rolesCache.find(r => r.code === profile.role);
      if (role && role.name) {
        const serviceNameLower = audience.service_name.toLowerCase().trim();
        const roleNameLower = role.name.toLowerCase().trim();
        // Matcher si le service_name contient le nom du rôle (ex: "Conseiller financier")
        if (serviceNameLower.includes(roleNameLower) || roleNameLower.includes(serviceNameLower)) {
          return true;
        }
      }
    }
    
    // Fallback: Si pas de cache, essayer de matcher directement avec le code du rôle
    const serviceNameLower = audience.service_name.toLowerCase().trim();
    const roleCode = profile.role.toLowerCase();
    
    // Convertir le code de rôle en nom approximatif
    const roleNameFromCode = roleCode
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    
    if (serviceNameLower.includes(roleNameFromCode.toLowerCase()) || 
        serviceNameLower.includes(roleCode.replace(/_/g, ' '))) {
      return true;
    }
  }

  return false;
};

