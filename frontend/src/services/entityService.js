import { supabase } from './supabase';

/**
 * Service pour gérer les types d'entités de manière dynamique
 */

let entityTypesCache = null;
let entityTypesCacheTimestamp = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Récupère tous les types d'entités actifs depuis la base de données
 * @returns {Promise<Array>} Liste des types d'entités
 */
export const fetchEntityTypes = async () => {
  try {
    // Vérifier le cache
    const now = Date.now();
    if (entityTypesCache && entityTypesCacheTimestamp && (now - entityTypesCacheTimestamp) < CACHE_DURATION) {
      return entityTypesCache;
    }

    const { data, error } = await supabase
      .from('entity_types')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) throw error;

    // Mettre en cache
    entityTypesCache = data || [];
    entityTypesCacheTimestamp = now;

    return entityTypesCache;
  } catch (err) {
    console.error('Error fetching entity types:', err);
    // Retourner les types par défaut en cas d'erreur
    return getDefaultEntityTypes();
  }
};

/**
 * Récupère tous les types d'entités (actifs et inactifs) - pour les admins
 * @returns {Promise<Array>} Liste de tous les types d'entités
 */
export const fetchAllEntityTypes = async () => {
  try {
    const { data, error } = await supabase
      .from('entity_types')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) throw error;

    return data || [];
  } catch (err) {
    console.error('Error fetching all entity types:', err);
    return getDefaultEntityTypes();
  }
};

/**
 * Récupère un type d'entité par son code
 * @param {string} code - Code du type
 * @returns {Promise<Object|null>} Le type d'entité ou null
 */
export const getEntityTypeByCode = async (code) => {
  const types = await fetchEntityTypes();
  return types.find(t => t.code === code) || null;
};

/**
 * Récupère le label d'un type d'entité par son code
 * @param {string} code - Code du type
 * @returns {Promise<string>} Le nom du type
 */
export const getEntityTypeLabel = async (code) => {
  if (!code) return code;
  const type = await getEntityTypeByCode(code);
  return type ? type.name : code;
};

/**
 * Récupère les options de types d'entités pour les selects
 * @returns {Promise<Array>} Liste d'options {value, label}
 */
export const getEntityTypeOptions = async () => {
  const types = await fetchEntityTypes();
  return types.map(type => ({
    value: type.code,
    label: type.name
  }));
};

/**
 * Récupère la couleur d'un type d'entité
 * @param {string} code - Code du type
 * @returns {Promise<string>} Classes CSS pour la couleur
 */
export const getEntityTypeColor = async (code) => {
  if (!code) return 'bg-gray-100 text-gray-800';
  
  const type = await getEntityTypeByCode(code);
  
  // Si le type a une couleur définie, l'utiliser
  if (type && type.color) {
    const colorMap = {
      'purple': 'bg-purple-100 text-purple-800',
      'blue': 'bg-blue-100 text-blue-800',
      'green': 'bg-green-100 text-green-800',
      'orange': 'bg-orange-100 text-orange-800',
      'red': 'bg-red-100 text-red-800',
      'yellow': 'bg-yellow-100 text-yellow-800',
      'teal': 'bg-teal-100 text-teal-800',
      'indigo': 'bg-indigo-100 text-indigo-800',
      'pink': 'bg-pink-100 text-pink-800',
      'gray': 'bg-gray-100 text-gray-800',
    };
    return colorMap[type.color] || 'bg-gray-100 text-gray-800';
  }
  
  // Couleurs par défaut basées sur le code
  const defaultColors = {
    'national': 'bg-purple-100 text-purple-800',
    'province': 'bg-blue-100 text-blue-800',
    'commune': 'bg-green-100 text-green-800',
    'service': 'bg-orange-100 text-orange-800',
  };
  
  return defaultColors[code] || 'bg-gray-100 text-gray-800';
};

/**
 * Récupère l'ordre d'affichage d'un type d'entité
 * @param {string} code - Code du type
 * @returns {Promise<number>} Ordre d'affichage
 */
export const getEntityTypeOrder = async (code) => {
  const type = await getEntityTypeByCode(code);
  return type ? (type.display_order || 0) : 999;
};

/**
 * Récupère un objet de tri pour les types d'entités
 * @returns {Promise<Object>} Objet avec les codes comme clés et les ordres comme valeurs
 */
export const getEntityTypeOrderMap = async () => {
  const types = await fetchEntityTypes();
  const orderMap = {};
  types.forEach(type => {
    orderMap[type.code] = type.display_order || 0;
  });
  return orderMap;
};

/**
 * Récupère les types d'entités par défaut (fallback si la table n'existe pas)
 * @returns {Array} Liste des types d'entités par défaut
 */
const getDefaultEntityTypes = () => {
  return [
    { code: 'national', name: 'National', display_order: 1, color: 'purple', is_active: true },
    { code: 'province', name: 'Province', display_order: 2, color: 'blue', is_active: true },
    { code: 'commune', name: 'Commune', display_order: 3, color: 'green', is_active: true },
    { code: 'service', name: 'Service', display_order: 4, color: 'orange', is_active: true }
  ];
};

/**
 * Invalide le cache des types d'entités
 */
export const invalidateEntityTypesCache = () => {
  entityTypesCache = null;
  entityTypesCacheTimestamp = null;
};

/**
 * Vérifie si un type d'entité peut avoir un parent
 * @param {string} code - Code du type
 * @returns {Promise<boolean>}
 */
export const canEntityTypeHaveParent = async (code) => {
  const type = await getEntityTypeByCode(code);
  return type ? (type.can_have_parent || false) : true;
};

/**
 * Récupère les types de parents autorisés pour un type d'entité
 * @param {string} code - Code du type
 * @returns {Promise<Array<string>|null>} Liste des codes de parents autorisés ou null si tous
 */
export const getAllowedParentTypes = async (code) => {
  const type = await getEntityTypeByCode(code);
  return type ? (type.allowed_parent_types || null) : null;
};

