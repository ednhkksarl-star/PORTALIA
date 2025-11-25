import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const EntitiesList = ({ profile }) => {
    const [entities, setEntities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingEntity, setEditingEntity] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        type: 'service',
        parent_id: '',
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [parentEntities, setParentEntities] = useState([]);

    useEffect(() => {
        fetchEntities();
    }, []);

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
            setError('Erreur lors du chargement des services : ' + (err.message || err));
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
            const typeOrder = { 'national': 1, 'province': 2, 'commune': 3, 'service': 4 };
            if (typeOrder[a.type] !== typeOrder[b.type]) {
                return typeOrder[a.type] - typeOrder[b.type];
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

            setSuccess('Service mis à jour avec succès');
            setShowForm(false);
            setEditingEntity(null);
            resetForm();
            fetchEntities();
        } catch (err) {
            setError('Erreur lors de la mise à jour : ' + err.message);
        }
    };

    const handleDeleteEntity = async (entityId) => {
        // Vérifier si le service a des enfants
        const hasChildren = entities.some(e => e.parent_id === entityId);
        
        let confirmMessage = 'Êtes-vous sûr de vouloir supprimer ce service ? Cette action est irréversible.';
        if (hasChildren) {
            confirmMessage += '\n\n⚠️ ATTENTION : Ce service a des services enfants. Ils deviendront orphelins (sans parent) après la suppression.';
        }

        if (!window.confirm(confirmMessage)) {
            return;
        }

        try {
            // D'abord, mettre à jour les services enfants pour enlever leur parent_id
            if (hasChildren) {
                const { error: updateError } = await supabase
                    .from('entities')
                    .update({ parent_id: null })
                    .eq('parent_id', entityId);

                if (updateError) {
                    console.warn('Erreur lors de la mise à jour des services enfants:', updateError);
                }
            }

            // Ensuite, supprimer le service
            const { error } = await supabase
                .from('entities')
                .delete()
                .eq('id', entityId);

            if (error) throw error;

            setSuccess(hasChildren 
                ? 'Service supprimé avec succès. Les services enfants sont maintenant orphelins.'
                : 'Service supprimé avec succès');
            fetchEntities();
        } catch (err) {
            setError('Erreur lors de la suppression : ' + err.message);
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            type: 'service',
            parent_id: '',
        });
    };

    const openEditForm = (entity) => {
        setEditingEntity(entity);
        setFormData({
            name: entity.name || '',
            type: entity.type || 'service',
            parent_id: entity.parent_id || '',
        });
        setShowForm(true);
    };

    const openCreateForm = () => {
        setEditingEntity(null);
        resetForm();
        setShowForm(true);
    };

    const getTypeLabel = (type) => {
        const labels = {
            'national': 'National',
            'province': 'Province',
            'commune': 'Commune',
            'service': 'Service'
        };
        return labels[type] || type;
    };

    const getTypeColor = (type) => {
        switch (type) {
            case 'national':
                return 'bg-purple-100 text-purple-800';
            case 'province':
                return 'bg-blue-100 text-blue-800';
            case 'commune':
                return 'bg-green-100 text-green-800';
            case 'service':
                return 'bg-orange-100 text-orange-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const typeOptions = [
        { value: 'national', label: 'National' },
        { value: 'province', label: 'Province' },
        { value: 'commune', label: 'Commune' },
        { value: 'service', label: 'Service' }
    ];

    // Vérifier si l'utilisateur est admin
    const isAdmin = profile?.role === 'admin_national' || profile?.role === 'admin_provincial';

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
                <h1 className="text-2xl font-bold text-gray-800">Gestion des Services</h1>
                <button
                    onClick={openCreateForm}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouveau Service
                </button>
            </div>

            {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                    {error}
                </div>
            )}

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
                                    {editingEntity ? 'Modifier le service' : 'Nouveau Service'}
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
                                            Nom du service *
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

            {/* Liste des services */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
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
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getTypeColor(entity.type)}`}>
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

