import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';
import {
    fetchEntityTypes,
    getEntityTypeOptions,
    getEntityTypeLabel as getEntityTypeLabelService,
    getEntityTypeColor as getEntityTypeColorService,
    getEntityTypeOrderMap
} from '../../services/entityService';
import { isAdminRoleSync, fetchRoles } from '../../services/roleService';
import ConfirmModal from '../Common/ConfirmModal';

const EntitiesList = ({ profile }) => {
    const [entities, setEntities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingEntity, setEditingEntity] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        type: '', // Sera défini après le chargement des types
        parent_id: '',
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [parentEntities, setParentEntities] = useState([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [entityToDelete, setEntityToDelete] = useState(null);
    const [typeOptions, setTypeOptions] = useState([]);
    const [entityTypes, setEntityTypes] = useState([]);
    const [typeOrderMap, setTypeOrderMap] = useState({});
    const [rolesCache, setRolesCache] = useState([]);

    useEffect(() => {
        // Charger d'abord les types, puis les entités
        fetchEntityTypesData().then(() => {
            fetchEntities();
        });
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, []);

    const fetchEntityTypesData = async () => {
        try {
            const types = await fetchEntityTypes();
            setEntityTypes(types);
            const options = await getEntityTypeOptions();
            setTypeOptions(options);
            const orderMap = await getEntityTypeOrderMap();
            setTypeOrderMap(orderMap);
            // Définir le premier type comme défaut si disponible
            if (options.length > 0) {
                // Préférer 'service' s'il existe, sinon utiliser le premier type
                const serviceType = options.find(opt => opt.value === 'service');
                const defaultType = serviceType ? 'service' : options[0].value;
                const currentTypeExists = formData.type && options.some(opt => opt.value === formData.type);
                if (!formData.type || !currentTypeExists) {
                    setFormData(prev => ({ ...prev, type: defaultType }));
                }
            }
        } catch (err) {
            console.error('Error fetching entity types:', err);
        }
    };

    const fetchEntities = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('entities')
                .select(`
                    *,
                    parent:parent_id (
                        id,
                        name,
                        type
                    )
                `)
                .order('type', { ascending: true })
                .order('name', { ascending: true });

            if (error) throw error;

            // Fetch parent entities separately for form dropdown
            const { data: parents } = await supabase
                .from('entities')
                .select('*')
                .order('name');

            setParentEntities(parents || []);

            // Organiser les entités par hiérarchie (parents d'abord, puis enfants)
            const organizedEntities = organizeEntitiesByHierarchy(data || []);
            setEntities(organizedEntities);
        } catch (err) {
            console.error('Error fetching entities:', err);
            setError('Erreur lors du chargement des entités : ' + (err.message || err));
        } finally {
            setLoading(false);
        }
    };

    // Fonction pour organiser les entités par hiérarchie
    const organizeEntitiesByHierarchy = (entities) => {
        // Séparer les entités avec et sans parent
        const withParent = entities.filter(e => e.parent_id);
        const withoutParent = entities.filter(e => !e.parent_id);

        // Trier les entités sans parent par type puis nom
        withoutParent.sort((a, b) => {
            // Utiliser typeOrderMap si disponible, sinon utiliser un ordre par défaut
            const defaultOrder = { 'national': 1, 'province': 2, 'commune': 3, 'service': 4 };
            const orderA = typeOrderMap[a.type] !== undefined ? typeOrderMap[a.type] : (defaultOrder[a.type] || 999);
            const orderB = typeOrderMap[b.type] !== undefined ? typeOrderMap[b.type] : (defaultOrder[b.type] || 999);
            if (orderA !== orderB) {
                return orderA - orderB;
            }
            return a.name.localeCompare(b.name);
        });

        // Trier les entités avec parent par nom du parent puis nom
        withParent.sort((a, b) => {
            const parentA = a.parent?.name || '';
            const parentB = b.parent?.name || '';
            if (parentA !== parentB) {
                return parentA.localeCompare(parentB);
            }
            return a.name.localeCompare(b.name);
        });

        // Retourner d'abord les entités sans parent, puis celles avec parent
        return [...withoutParent, ...withParent];
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleCreateEntity = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const { data, error } = await supabase
                .from('entities')
                .insert([{
                    name: formData.name,
                    type: formData.type,
                    parent_id: formData.parent_id || null,
                }]);

            if (error) throw error;

            setSuccess('Service créé avec succès');
            setShowForm(false);
            resetForm();
            fetchEntities();
        } catch (err) {
            setError('Erreur lors de la création : ' + err.message);
        }
    };

    const handleUpdateEntity = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const { error } = await supabase
                .from('entities')
                .update({
                    name: formData.name,
                    type: formData.type,
                    parent_id: formData.parent_id || null,
                })
                .eq('id', editingEntity.id);

            if (error) throw error;

            setSuccess('Entité mise à jour avec succès');
            setShowForm(false);
            setEditingEntity(null);
            resetForm();
            fetchEntities();
        } catch (err) {
            setError('Erreur lors de la mise à jour : ' + err.message);
        }
    };

    const handleDeleteEntity = (entityId) => {
        const entity = entities.find(e => e.id === entityId);
        setEntityToDelete({ id: entityId, entity });
        setShowDeleteConfirm(true);
    };

    const confirmDeleteEntity = async () => {
        if (!entityToDelete) return;

        const hasChildren = entities.some(e => e.parent_id === entityToDelete.id);

        try {
            // Vérifier s'il y a des audiences liées à ce service
            const { data: audiences, error: audienceCheckError } = await supabase
                .from('audience_requests')
                .select('id')
                .eq('service_id', entityToDelete.id)
                .limit(1);

            if (audienceCheckError) {
                console.warn('Erreur lors de la vérification des audiences:', audienceCheckError);
            }

            if (audiences && audiences.length > 0) {
                setError(`Impossible de supprimer cette entité : ${audiences.length} demande(s) d'audience y sont liée(s). Vous devez d'abord supprimer ou réassigner ces audiences.`);
                setShowDeleteConfirm(false);
                setEntityToDelete(null);
                return;
            }

            // Vérifier s'il y a des profils liés à cette entité
            const { data: profiles, error: profileCheckError } = await supabase
                .from('profiles')
                .select('id')
                .eq('entity_id', entityToDelete.id)
                .limit(1);

            if (profileCheckError) {
                console.warn('Erreur lors de la vérification des profils:', profileCheckError);
            }

            if (profiles && profiles.length > 0) {
                setError(`Impossible de supprimer cette entité : ${profiles.length} utilisateur(s) y sont assigné(s). Vous devez d'abord réassigner ces utilisateurs.`);
                setShowDeleteConfirm(false);
                setEntityToDelete(null);
                return;
            }

            // D'abord, mettre à jour les services enfants pour enlever leur parent_id
            if (hasChildren) {
                const { error: updateError } = await supabase
                    .from('entities')
                    .update({ parent_id: null })
                    .eq('parent_id', entityToDelete.id);

                if (updateError) {
                    console.warn('Erreur lors de la mise à jour des services enfants:', updateError);
                }
            }

            // Ensuite, supprimer le service
            const { error } = await supabase
                .from('entities')
                .delete()
                .eq('id', entityToDelete.id);

            if (error) throw error;

            setSuccess(hasChildren
                ? 'Entité supprimée avec succès. Les entités enfants sont maintenant orphelines.'
                : 'Entité supprimée avec succès');
            setShowDeleteConfirm(false);
            setEntityToDelete(null);
            fetchEntities();
        } catch (err) {
            // Message d'erreur plus explicite
            let errorMessage = 'Erreur lors de la suppression : ' + err.message;

            if (err.message.includes('foreign key constraint')) {
                if (err.message.includes('audience_requests')) {
                    errorMessage = 'Impossible de supprimer cette entité : des demandes d\'audience y sont liées. Vous devez d\'abord supprimer ou réassigner ces audiences.';
                } else if (err.message.includes('profiles')) {
                    errorMessage = 'Impossible de supprimer cette entité : des utilisateurs y sont assignés. Vous devez d\'abord réassigner ces utilisateurs.';
                } else {
                    errorMessage = 'Impossible de supprimer cette entité : elle est utilisée ailleurs dans le système.';
                }
            }

            setError(errorMessage);
            setShowDeleteConfirm(false);
            setEntityToDelete(null);
        }
    };

    const resetForm = () => {
        // Utiliser le premier type disponible ou 'service' par défaut
        let defaultType = 'service';
        if (typeOptions.length > 0) {
            const serviceType = typeOptions.find(opt => opt.value === 'service');
            defaultType = serviceType ? 'service' : typeOptions[0].value;
        }
        setFormData({
            name: '',
            type: defaultType,
            parent_id: '',
        });
    };

    const openEditForm = (entity) => {
        setEditingEntity(entity);
        setFormData({
            name: entity.name || '',
            type: entity.type || (typeOptions.length > 0 ? typeOptions[0].value : 'service'),
            parent_id: entity.parent_id || '',
        });
        setShowForm(true);
    };

    const openCreateForm = () => {
        setEditingEntity(null);
        resetForm();
        setShowForm(true);
    };

    const getTypeLabel = (typeCode) => {
        if (!typeCode) return typeCode;
        const type = entityTypes.find(t => t.code === typeCode);
        return type ? type.name : typeCode;
    };

    const getTypeColor = async (typeCode) => {
        if (!typeCode) return 'bg-gray-100 text-gray-800';
        return await getEntityTypeColorService(typeCode);
    };

    // Fonction synchrone pour getTypeColor (utilisée dans le rendu)
    const getTypeColorSync = (typeCode) => {
        if (!typeCode) return 'bg-gray-100 text-gray-800';
        const type = entityTypes.find(t => t.code === typeCode);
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
        // Couleurs par défaut
        const defaultColors = {
            'national': 'bg-purple-100 text-purple-800',
            'province': 'bg-blue-100 text-blue-800',
            'commune': 'bg-green-100 text-green-800',
            'service': 'bg-orange-100 text-orange-800',
        };
        return defaultColors[typeCode] || 'bg-gray-100 text-gray-800';
    };

    // Vérifier si l'utilisateur est admin (dynamique)
    const isAdmin = isAdminRoleSync(profile?.role, rolesCache);

    if (!isAdmin) {
        return (
            <div className="p-6">
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                    Vous n'avez pas les permissions nécessaires pour accéder à cette section.
                </div>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Gestion des Entités</h1>
                    <p className="text-sm text-gray-600 mt-1">
                        Créez et gérez les entités : National, Province, Commune, Service
                    </p>
                </div>
                <button
                    onClick={openCreateForm}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouvelle Entité
                </button>
            </div>

            <ErrorModal
                isOpen={!!error}
                title="Erreur"
                message={error}
                type="error"
                onClose={() => setError('')}
                buttonText="Fermer"
            />

            {success && (
                <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                    {success}
                </div>
            )}

            {/* Formulaire de création/édition */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6 border-b pb-4">
                                <h2 className="text-xl font-bold text-gray-800">
                                    {editingEntity ? 'Modifier l\'entité' : 'Nouvelle Entité'}
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditingEntity(null);
                                        resetForm();
                                    }}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    <i className="fas fa-times text-xl"></i>
                                </button>
                            </div>

                            <form onSubmit={editingEntity ? handleUpdateEntity : handleCreateEntity}>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Nom de l'entité *
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            required
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            placeholder="Ex: Service des Ressources Humaines"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Type *
                                        </label>
                                        <select
                                            name="type"
                                            required
                                            value={formData.type}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        >
                                            {typeOptions.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Service parent (optionnel)
                                        </label>
                                        <select
                                            name="parent_id"
                                            value={formData.parent_id}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        >
                                            <option value="">Aucun service parent</option>
                                            {parentEntities
                                                .filter(e => e.id !== editingEntity?.id) // Éviter les références circulaires
                                                .map((entity) => (
                                                    <option key={entity.id} value={entity.id}>
                                                        {entity.name} ({getTypeLabel(entity.type)})
                                                    </option>
                                                ))}
                                        </select>
                                        <p className="text-xs text-gray-500 mt-1">
                                            <i className="fas fa-info-circle mr-1"></i>
                                            Sélectionnez un service parent pour créer une hiérarchie.
                                            {parentEntities.length === 0 && (
                                                <span className="text-orange-600 font-medium">
                                                    {' '}Créez d'abord un service pour qu'il apparaisse comme parent possible.
                                                </span>
                                            )}
                                        </p>
                                        {parentEntities.length > 0 && (
                                            <div className="mt-2 p-2 bg-blue-50 rounded text-xs text-blue-700">
                                                <i className="fas fa-lightbulb mr-1"></i>
                                                <strong>Astuce :</strong> Les services sont organisés par hiérarchie dans le tableau.
                                                Créez d'abord les services de niveau supérieur, puis leurs sous-services.
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowForm(false);
                                            setEditingEntity(null);
                                            resetForm();
                                        }}
                                        className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                                    >
                                        Annuler
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark"
                                    >
                                        {editingEntity ? 'Mettre à jour' : 'Créer'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de confirmation de suppression */}
            <ConfirmModal
                isOpen={showDeleteConfirm}
                title="Confirmer la suppression"
                type="danger"
                onConfirm={confirmDeleteEntity}
                onClose={() => {
                    setShowDeleteConfirm(false);
                    setEntityToDelete(null);
                }}
                confirmText="Supprimer"
                cancelText="Annuler"
                message={
                    entityToDelete ? (
                        <>
                            <p className="text-gray-700 mb-3">
                                Êtes-vous sûr de vouloir supprimer le service <strong>"{entityToDelete.entity?.name}"</strong> ?
                            </p>
                            {entities.some(e => e.parent_id === entityToDelete.id) ? (
                                <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg mb-3">
                                    <p className="text-sm text-orange-800">
                                        <i className="fas fa-exclamation-triangle mr-2"></i>
                                        <strong>⚠️ ATTENTION :</strong> Ce service a des services enfants.
                                        Ils deviendront orphelins (sans parent) après la suppression.
                                    </p>
                                </div>
                            ) : null}
                            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-sm text-red-800">
                                    <i className="fas fa-info-circle mr-2"></i>
                                    <strong>Cette action est irréversible.</strong> Le service sera définitivement supprimé.
                                </p>
                            </div>
                        </>
                    ) : ''
                }
            />

            {/* Liste des services */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden overflow-x-auto">
                {loading ? (
                    <div className="p-8 text-center text-gray-500">Chargement...</div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600">Nom</th>
                                <th className="p-4 font-semibold text-gray-600">Type</th>
                                <th className="p-4 font-semibold text-gray-600">Service parent</th>
                                <th className="p-4 font-semibold text-gray-600">Date création</th>
                                <th className="p-4 font-semibold text-gray-600">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {entities.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-500">
                                        Aucun service trouvé.
                                    </td>
                                </tr>
                            ) : (
                                entities.map((entity) => (
                                    <tr key={entity.id} className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="p-4 text-gray-800 font-medium">
                                            {entity.parent_id && (
                                                <span className="text-gray-400 mr-2">
                                                    <i className="fas fa-level-up-alt transform rotate-90"></i>
                                                </span>
                                            )}
                                            {entity.name}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getTypeColorSync(entity.type)}`}>
                                                {getTypeLabel(entity.type)}
                                            </span>
                                        </td>
                                        <td className="p-4 text-gray-600">
                                            {entity.parent ? (
                                                <span className="flex items-center">
                                                    <i className="fas fa-sitemap text-primary mr-2"></i>
                                                    <span className="font-medium">{entity.parent.name}</span>
                                                    <span className="ml-2 text-xs text-gray-400">
                                                        ({getTypeLabel(entity.parent.type)})
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className="text-gray-400 italic">Aucun (niveau supérieur)</span>
                                            )}
                                        </td>
                                        <td className="p-4 text-gray-600">
                                            {entity.created_at
                                                ? new Date(entity.created_at).toLocaleDateString('fr-FR')
                                                : '-'}
                                        </td>
                                        <td className="p-4">
                                            <button
                                                onClick={() => openEditForm(entity)}
                                                className="text-blue-500 hover:text-blue-700 mr-3"
                                                title="Modifier"
                                            >
                                                <i className="fas fa-edit"></i>
                                            </button>
                                            <button
                                                onClick={() => handleDeleteEntity(entity.id)}
                                                className="text-red-500 hover:text-red-700"
                                                title="Supprimer"
                                            >
                                                <i className="fas fa-trash"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default EntitiesList;

