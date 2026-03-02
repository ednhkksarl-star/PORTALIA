import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';
import ConfirmModal from '../Common/ConfirmModal';
import AlertModal from '../Common/AlertModal';
import { useModal } from '../../hooks/useModal';
import { isAdminRoleSync, fetchRoles } from '../../services/roleService';

/**
 * Composant pour gérer les types d'entités (CRUD)
 * Permet de créer, modifier, supprimer les types : National, Province, Commune, Service, etc.
 */
const EntityTypesList = ({ profile }) => {
    const [types, setTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingType, setEditingType] = useState(null);
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        description: '',
        icon: 'fas fa-building',
        color: 'gray',
        display_order: 0,
        is_active: true,
        can_have_parent: true,
        allowed_parent_types: []
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [typeToDelete, setTypeToDelete] = useState(null);
    const { confirmModal, alertModal, showConfirm, showAlert } = useModal();
    const [rolesCache, setRolesCache] = useState([]);

    useEffect(() => {
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, []);

    // Vérifier si l'utilisateur est admin (dynamique)
    const isAdmin = isAdminRoleSync(profile?.role, rolesCache);

    useEffect(() => {
        if (isAdmin) {
            fetchTypes();
        }
    }, [isAdmin]);

    const fetchTypes = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('entity_types')
                .select('*')
                .order('display_order', { ascending: true })
                .order('name', { ascending: true });

            if (error) throw error;
            setTypes(data || []);
        } catch (err) {
            console.error('Error fetching entity types:', err);
            setError('Erreur lors du chargement des types : ' + (err.message || err));
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData({
            ...formData,
            [name]: type === 'checkbox' ? checked : value
        });
    };

    const handleArrayChange = (e) => {
        const { value, checked } = e.target;
        const currentArray = formData.allowed_parent_types || [];

        if (checked) {
            setFormData({
                ...formData,
                allowed_parent_types: [...currentArray, value]
            });
        } else {
            setFormData({
                ...formData,
                allowed_parent_types: currentArray.filter(t => t !== value)
            });
        }
    };

    const handleCreateType = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            // Convertir allowed_parent_types en array si vide
            const allowedParents = formData.allowed_parent_types.length > 0
                ? formData.allowed_parent_types
                : null;

            const { data, error } = await supabase
                .from('entity_types')
                .insert([{
                    code: formData.code.toLowerCase().trim(),
                    name: formData.name,
                    description: formData.description || null,
                    icon: formData.icon || null,
                    color: formData.color || null,
                    display_order: formData.display_order || 0,
                    is_active: formData.is_active,
                    can_have_parent: formData.can_have_parent,
                    allowed_parent_types: allowedParents
                }]);

            if (error) throw error;

            showAlert({
                title: 'Succès',
                message: 'Type d\'entité créé avec succès',
                type: 'success'
            });
            setShowForm(false);
            resetForm();
            fetchTypes();
        } catch (err) {
            setError('Erreur lors de la création : ' + err.message);
        }
    };

    const handleUpdateType = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const allowedParents = formData.allowed_parent_types.length > 0
                ? formData.allowed_parent_types
                : null;

            const { error } = await supabase
                .from('entity_types')
                .update({
                    name: formData.name,
                    description: formData.description || null,
                    icon: formData.icon || null,
                    color: formData.color || null,
                    display_order: formData.display_order || 0,
                    is_active: formData.is_active,
                    can_have_parent: formData.can_have_parent,
                    allowed_parent_types: allowedParents,
                    updated_at: new Date().toISOString()
                })
                .eq('id', editingType.id);

            if (error) throw error;

            showAlert({
                title: 'Succès',
                message: 'Type d\'entité mis à jour avec succès',
                type: 'success'
            });
            setShowForm(false);
            setEditingType(null);
            resetForm();
            fetchTypes();
        } catch (err) {
            setError('Erreur lors de la mise à jour : ' + err.message);
        }
    };

    const handleDeleteType = (type) => {
        setTypeToDelete(type);
        setShowDeleteConfirm(true);
    };

    const confirmDeleteType = async () => {
        if (!typeToDelete) return;

        // Vérifier si des entités utilisent ce type
        const { data: entities, error: checkError } = await supabase
            .from('entities')
            .select('id')
            .eq('type', typeToDelete.code)
            .limit(1);

        if (checkError) {
            setError('Erreur lors de la vérification : ' + checkError.message);
            setShowDeleteConfirm(false);
            setTypeToDelete(null);
            return;
        }

        if (entities && entities.length > 0) {
            setError(`Impossible de supprimer ce type : ${entities.length} entité(s) l'utilise(nt). Vous devez d'abord modifier ou supprimer ces entités.`);
            setShowDeleteConfirm(false);
            setTypeToDelete(null);
            return;
        }

        try {
            const { error } = await supabase
                .from('entity_types')
                .delete()
                .eq('id', typeToDelete.id);

            if (error) throw error;

            showAlert({
                title: 'Succès',
                message: 'Type d\'entité supprimé avec succès',
                type: 'success'
            });
            setShowDeleteConfirm(false);
            setTypeToDelete(null);
            fetchTypes();
        } catch (err) {
            setError('Erreur lors de la suppression : ' + err.message);
            setShowDeleteConfirm(false);
            setTypeToDelete(null);
        }
    };

    const resetForm = () => {
        setFormData({
            code: '',
            name: '',
            description: '',
            icon: 'fas fa-building',
            color: 'gray',
            display_order: 0,
            is_active: true,
            can_have_parent: true,
            allowed_parent_types: []
        });
    };

    const openEditForm = (type) => {
        setEditingType(type);
        setFormData({
            code: type.code,
            name: type.name,
            description: type.description || '',
            icon: type.icon || 'fas fa-building',
            color: type.color || 'gray',
            display_order: type.display_order || 0,
            is_active: type.is_active !== false,
            can_have_parent: type.can_have_parent !== false,
            allowed_parent_types: type.allowed_parent_types || []
        });
        setShowForm(true);
    };

    const openCreateForm = () => {
        setEditingType(null);
        resetForm();
        setShowForm(true);
    };

    const getColorClass = (color) => {
        const colors = {
            'purple': 'bg-purple-100 text-purple-800',
            'blue': 'bg-blue-100 text-blue-800',
            'green': 'bg-green-100 text-green-800',
            'orange': 'bg-orange-100 text-orange-800',
            'red': 'bg-red-100 text-red-800',
            'yellow': 'bg-yellow-100 text-yellow-800',
            'gray': 'bg-gray-100 text-gray-800'
        };
        return colors[color] || colors.gray;
    };

    if (!isAdmin) {
        return (
            <div className="p-6">
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                    Vous n'avez pas les permissions nécessaires pour accéder à cette section.
                </div>
            </div>
        );
    }

    const availableTypes = types.filter(t => t.is_active).map(t => t.code);

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Gestion des Types d'Entités</h1>
                    <p className="text-sm text-gray-600 mt-1">
                        Créez et gérez les types d'entités : National, Province, Commune, Service, etc.
                    </p>
                </div>
                <button
                    onClick={openCreateForm}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouveau Type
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

            {/* Formulaire de création/édition */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6 border-b pb-4">
                                <h2 className="text-xl font-bold text-gray-800">
                                    {editingType ? 'Modifier le type' : 'Nouveau Type d\'Entité'}
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditingType(null);
                                        resetForm();
                                    }}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    <i className="fas fa-times text-xl"></i>
                                </button>
                            </div>

                            <form onSubmit={editingType ? handleUpdateType : handleCreateType}>
                                <div className="space-y-4">
                                    {/* Code */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Code * (unique, en minuscules)
                                        </label>
                                        <input
                                            type="text"
                                            name="code"
                                            required
                                            value={formData.code}
                                            onChange={handleInputChange}
                                            disabled={!!editingType}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary disabled:bg-gray-100"
                                            placeholder="ex: national, province, commune"
                                        />
                                        {editingType && (
                                            <p className="text-xs text-gray-500 mt-1">Le code ne peut pas être modifié</p>
                                        )}
                                    </div>

                                    {/* Nom */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Nom * (affiché)
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            required
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            placeholder="ex: National, Province, Commune"
                                        />
                                    </div>

                                    {/* Description */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Description
                                        </label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            rows={3}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            placeholder="Description du type d'entité..."
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        {/* Icône */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Icône FontAwesome
                                            </label>
                                            <input
                                                type="text"
                                                name="icon"
                                                value={formData.icon}
                                                onChange={handleInputChange}
                                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                                placeholder="fas fa-building"
                                            />
                                        </div>

                                        {/* Couleur */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Couleur
                                            </label>
                                            <select
                                                name="color"
                                                value={formData.color}
                                                onChange={handleInputChange}
                                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            >
                                                <option value="gray">Gris</option>
                                                <option value="purple">Violet</option>
                                                <option value="blue">Bleu</option>
                                                <option value="green">Vert</option>
                                                <option value="orange">Orange</option>
                                                <option value="red">Rouge</option>
                                                <option value="yellow">Jaune</option>
                                            </select>
                                        </div>
                                    </div>

                                    {/* Ordre d'affichage */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Ordre d'affichage
                                        </label>
                                        <input
                                            type="number"
                                            name="display_order"
                                            value={formData.display_order}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            min="0"
                                        />
                                    </div>

                                    {/* Peut avoir un parent */}
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            name="can_have_parent"
                                            checked={formData.can_have_parent}
                                            onChange={handleInputChange}
                                            className="mr-2"
                                        />
                                        <label className="text-sm font-medium text-gray-700">
                                            Peut avoir un parent (ex: Province peut avoir National comme parent)
                                        </label>
                                    </div>

                                    {/* Types de parents autorisés */}
                                    {formData.can_have_parent && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Types de parents autorisés (laisser vide = tous)
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {availableTypes.map((typeCode) => (
                                                    <label key={typeCode} className="flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            value={typeCode}
                                                            checked={formData.allowed_parent_types.includes(typeCode)}
                                                            onChange={handleArrayChange}
                                                            className="mr-2"
                                                        />
                                                        <span className="text-sm">{types.find(t => t.code === typeCode)?.name || typeCode}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Actif */}
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            className="mr-2"
                                        />
                                        <label className="text-sm font-medium text-gray-700">
                                            Actif (visible dans les listes)
                                        </label>
                                    </div>
                                </div>

                                <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowForm(false);
                                            setEditingType(null);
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
                                        {editingType ? 'Modifier' : 'Créer'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Liste des types */}
            {loading ? (
                <div className="text-center py-8 text-gray-500">Chargement...</div>
            ) : (
                <div className="bg-white rounded-xl shadow-md overflow-hidden overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600">Code</th>
                                <th className="p-4 font-semibold text-gray-600">Nom</th>
                                <th className="p-4 font-semibold text-gray-600">Description</th>
                                <th className="p-4 font-semibold text-gray-600">Icône</th>
                                <th className="p-4 font-semibold text-gray-600">Couleur</th>
                                <th className="p-4 font-semibold text-gray-600">Parent</th>
                                <th className="p-4 font-semibold text-gray-600">Statut</th>
                                <th className="p-4 font-semibold text-gray-600">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {types.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="p-8 text-center text-gray-500">
                                        Aucun type d'entité trouvé.
                                    </td>
                                </tr>
                            ) : (
                                types.map((type) => (
                                    <tr key={type.id} className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="p-4 font-mono text-sm">{type.code}</td>
                                        <td className="p-4 font-medium">{type.name}</td>
                                        <td className="p-4 text-gray-600 text-sm">{type.description || '-'}</td>
                                        <td className="p-4">
                                            {type.icon && <i className={type.icon}></i>}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded text-xs ${getColorClass(type.color)}`}>
                                                {type.color}
                                            </span>
                                        </td>
                                        <td className="p-4 text-sm">
                                            {type.can_have_parent ? (
                                                type.allowed_parent_types && type.allowed_parent_types.length > 0
                                                    ? type.allowed_parent_types.join(', ')
                                                    : 'Tous'
                                            ) : (
                                                <span className="text-gray-400">Aucun</span>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded text-xs ${type.is_active
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-gray-100 text-gray-800'
                                                }`}>
                                                {type.is_active ? 'Actif' : 'Inactif'}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => openEditForm(type)}
                                                    className="text-blue-600 hover:text-blue-800"
                                                    title="Modifier"
                                                >
                                                    <i className="fas fa-edit"></i>
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteType(type)}
                                                    className="text-red-600 hover:text-red-800"
                                                    title="Supprimer"
                                                >
                                                    <i className="fas fa-trash"></i>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal de confirmation de suppression */}
            <ConfirmModal
                isOpen={showDeleteConfirm}
                title="Confirmer la suppression"
                type="danger"
                onConfirm={confirmDeleteType}
                onClose={() => {
                    setShowDeleteConfirm(false);
                    setTypeToDelete(null);
                }}
                confirmText="Supprimer"
                cancelText="Annuler"
                message={
                    typeToDelete ? (
                        <>
                            <p className="text-gray-700 mb-3">
                                Êtes-vous sûr de vouloir supprimer le type <strong>"{typeToDelete.name}"</strong> ?
                            </p>
                            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-sm text-red-800">
                                    <i className="fas fa-info-circle mr-2"></i>
                                    <strong>Cette action est irréversible.</strong> Le type sera définitivement supprimé.
                                </p>
                            </div>
                        </>
                    ) : ''
                }
            />

            <ConfirmModal {...confirmModal} />
            <AlertModal {...alertModal} />
        </div>
    );
};

export default EntityTypesList;

