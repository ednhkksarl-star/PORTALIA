import React, { useState, useEffect } from 'react';
import { isAdminRoleSync, fetchRoles } from '../../services/roleService';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';
import ConfirmModal from '../Common/ConfirmModal';

const RolesList = ({ profile }) => {
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        description: '',
        is_active: true,
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [usersCount, setUsersCount] = useState({}); // Compteur d'utilisateurs par rôle
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [roleToDelete, setRoleToDelete] = useState(null);
    const [rolesCache, setRolesCache] = useState([]);

    useEffect(() => {
        fetchRolesData();
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, []);

    const fetchRolesData = async () => {
        try {
            setLoading(true);

            // Récupérer tous les rôles (admins voient tout, autres voient seulement actifs)
            const { data, error } = await supabase
                .from('roles')
                .select('*')
                .order('name', { ascending: true });

            if (error) throw error;

            setRoles(data || []);

            // Compter les utilisateurs par rôle
            const counts = {};
            for (const role of data || []) {
                const { count } = await supabase
                    .from('profiles')
                    .select('*', { count: 'exact', head: true })
                    .eq('role', role.code);

                counts[role.code] = count || 0;
            }
            setUsersCount(counts);

        } catch (err) {
            console.error('Error fetching roles:', err);
            setError('Erreur lors du chargement des rôles : ' + (err.message || err));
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

    const handleCreateRole = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        // Validation
        if (!formData.code || !formData.name) {
            setError('Le code et le nom sont requis');
            return;
        }

        // Valider le format du code (minuscules, underscores uniquement)
        const codeRegex = /^[a-z][a-z0-9_]*$/;
        if (!codeRegex.test(formData.code)) {
            setError('Le code doit commencer par une lettre et ne contenir que des lettres minuscules, chiffres et underscores');
            return;
        }

        try {
            const { data, error } = await supabase
                .from('roles')
                .insert([{
                    code: formData.code.toLowerCase().trim(),
                    name: formData.name.trim(),
                    description: formData.description.trim() || null,
                    is_active: formData.is_active,
                }])
                .select()
                .single();

            if (error) throw error;

            setSuccess('Rôle créé avec succès');
            setShowForm(false);
            resetForm();
            fetchRolesData();
        } catch (err) {
            if (err.code === '23505') {
                setError('Un rôle avec ce code existe déjà');
            } else {
                setError('Erreur lors de la création : ' + err.message);
            }
        }
    };

    const handleUpdateRole = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!formData.code || !formData.name) {
            setError('Le code et le nom sont requis');
            return;
        }

        try {
            const { error } = await supabase
                .from('roles')
                .update({
                    name: formData.name.trim(),
                    description: formData.description.trim() || null,
                    is_active: formData.is_active,
                    updated_at: new Date().toISOString()
                })
                .eq('id', editingRole.id);

            if (error) throw error;

            setSuccess('Rôle mis à jour avec succès');
            setShowForm(false);
            setEditingRole(null);
            resetForm();
            fetchRolesData();
        } catch (err) {
            setError('Erreur lors de la mise à jour : ' + err.message);
        }
    };

    const handleDeleteRole = (roleId) => {
        const role = roles.find(r => r.id === roleId);
        setRoleToDelete(role);
        setShowDeleteConfirm(true);
    };

    const confirmDeleteRole = async () => {
        if (!roleToDelete) return;

        const userCount = usersCount[roleToDelete.code] || 0;

        try {
            // Vérifier s'il y a des utilisateurs avec ce rôle
            if (userCount > 0) {
                setError(`Impossible de supprimer ce rôle : ${userCount} utilisateur(s) l'utilisent encore. Désactivez-le plutôt.`);
                setShowDeleteConfirm(false);
                setRoleToDelete(null);
                return;
            }

            const { error } = await supabase
                .from('roles')
                .delete()
                .eq('id', roleToDelete.id);

            if (error) throw error;

            setSuccess('Rôle supprimé avec succès');
            setShowDeleteConfirm(false);
            setRoleToDelete(null);
            fetchRolesData();
        } catch (err) {
            console.error('Delete role error:', err);
            // Check for foreign key violation (Postgres code 23503) or 409 Conflict
            if (err.code === '23503' || err.status === 409 || (err.message && err.message.includes('foreign key constraint'))) {
                setError(`Impossible de supprimer ce rôle : il est encore attribué à des utilisateurs ou utilisé dans d'autres enregistrements (contrainte de base de données). Veuillez vérifier les profils utilisateurs.`);
            } else {
                setError('Erreur lors de la suppression : ' + (err.message || 'Une erreur est survenue'));
            }
            setShowDeleteConfirm(false);
            setRoleToDelete(null);
        }
    };

    const handleToggleActive = async (roleId, currentStatus) => {
        try {
            const { error } = await supabase
                .from('roles')
                .update({
                    is_active: !currentStatus,
                    updated_at: new Date().toISOString()
                })
                .eq('id', roleId);

            if (error) throw error;

            setSuccess(`Rôle ${!currentStatus ? 'activé' : 'désactivé'} avec succès`);
            fetchRolesData();
        } catch (err) {
            setError('Erreur lors de la modification : ' + err.message);
        }
    };

    const resetForm = () => {
        setFormData({
            code: '',
            name: '',
            description: '',
            is_active: true,
        });
    };

    const openEditForm = (role) => {
        setEditingRole(role);
        setFormData({
            code: role.code || '',
            name: role.name || '',
            description: role.description || '',
            is_active: role.is_active !== undefined ? role.is_active : true,
        });
        setShowForm(true);
    };

    const openCreateForm = () => {
        setEditingRole(null);
        resetForm();
        setShowForm(true);
    };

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
                <h1 className="text-2xl font-bold text-gray-800">Gestion des Rôles</h1>
                <button
                    onClick={openCreateForm}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouveau Rôle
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
                                    {editingRole ? 'Modifier le rôle' : 'Nouveau Rôle'}
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditingRole(null);
                                        resetForm();
                                    }}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    <i className="fas fa-times text-xl"></i>
                                </button>
                            </div>

                            <form onSubmit={editingRole ? handleUpdateRole : handleCreateRole}>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Code du rôle * {editingRole && <span className="text-gray-400 text-xs">(non modifiable)</span>}
                                        </label>
                                        <input
                                            type="text"
                                            name="code"
                                            required
                                            disabled={!!editingRole}
                                            value={formData.code}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary disabled:bg-gray-100 disabled:cursor-not-allowed"
                                            placeholder="Ex: agent_secretariat"
                                            pattern="[a-z][a-z0-9_]*"
                                            title="Commencez par une lettre, utilisez uniquement des lettres minuscules, chiffres et underscores"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">
                                            <i className="fas fa-info-circle mr-1"></i>
                                            Code unique en minuscules (ex: admin_national, agent_accueil)
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Nom du rôle *
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            required
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            placeholder="Ex: Agent de Secrétariat"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Description
                                        </label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            rows="3"
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            placeholder="Description du rôle et de ses responsabilités..."
                                        />
                                    </div>

                                    <div>
                                        <label className="flex items-center">
                                            <input
                                                type="checkbox"
                                                name="is_active"
                                                checked={formData.is_active}
                                                onChange={handleInputChange}
                                                className="mr-2"
                                            />
                                            <span className="text-sm font-medium text-gray-700">
                                                Rôle actif
                                            </span>
                                        </label>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Les rôles inactifs ne seront pas disponibles lors de la création d'utilisateurs
                                        </p>
                                    </div>
                                </div>

                                <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowForm(false);
                                            setEditingRole(null);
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
                                        {editingRole ? 'Mettre à jour' : 'Créer'}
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
                onConfirm={confirmDeleteRole}
                onClose={() => {
                    setShowDeleteConfirm(false);
                    setRoleToDelete(null);
                }}
                confirmText="Supprimer"
                cancelText="Annuler"
                message={
                    roleToDelete ? (
                        <>
                            <p className="text-gray-700 mb-3">
                                Êtes-vous sûr de vouloir supprimer le rôle <strong>"{roleToDelete.name}"</strong> ?
                            </p>
                            {(usersCount[roleToDelete.code] || 0) > 0 ? (
                                <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                                    <p className="text-sm text-orange-800">
                                        <i className="fas fa-exclamation-triangle mr-2"></i>
                                        <strong>⚠️ ATTENTION :</strong> {usersCount[roleToDelete.code]} utilisateur(s) utilisent actuellement ce rôle.
                                        Ils devront être réassignés avant la suppression.
                                    </p>
                                </div>
                            ) : (
                                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <p className="text-sm text-red-800">
                                        <i className="fas fa-info-circle mr-2"></i>
                                        <strong>Cette action est irréversible.</strong> Le rôle sera définitivement supprimé.
                                    </p>
                                </div>
                            )}
                        </>
                    ) : ''
                }
            />

            {/* Liste des rôles */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden overflow-x-auto">
                {loading ? (
                    <div className="p-8 text-center text-gray-500">Chargement...</div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600">Code</th>
                                <th className="p-4 font-semibold text-gray-600">Nom</th>
                                <th className="p-4 font-semibold text-gray-600">Description</th>
                                <th className="p-4 font-semibold text-gray-600">Utilisateurs</th>
                                <th className="p-4 font-semibold text-gray-600">Statut</th>
                                <th className="p-4 font-semibold text-gray-600">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {roles.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-gray-500">
                                        Aucun rôle trouvé.
                                    </td>
                                </tr>
                            ) : (
                                roles.map((role) => (
                                    <tr key={role.id} className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="p-4 text-gray-800 font-mono text-sm">
                                            {role.code}
                                        </td>
                                        <td className="p-4 text-gray-800 font-medium">
                                            {role.name}
                                        </td>
                                        <td className="p-4 text-gray-600 text-sm">
                                            {role.description || <span className="text-gray-400 italic">Aucune description</span>}
                                        </td>
                                        <td className="p-4 text-gray-600">
                                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                                                {usersCount[role.code] || 0} utilisateur(s)
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${role.is_active
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-red-100 text-red-800'
                                                }`}>
                                                {role.is_active ? 'Actif' : 'Inactif'}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center space-x-2">
                                                <button
                                                    onClick={() => handleToggleActive(role.id, role.is_active)}
                                                    className={`${role.is_active
                                                        ? 'text-orange-500 hover:text-orange-700'
                                                        : 'text-green-500 hover:text-green-700'
                                                        }`}
                                                    title={role.is_active ? 'Désactiver' : 'Activer'}
                                                >
                                                    <i className={`fas fa-${role.is_active ? 'toggle-on' : 'toggle-off'} text-lg`}></i>
                                                </button>
                                                <button
                                                    onClick={() => openEditForm(role)}
                                                    className="text-blue-500 hover:text-blue-700"
                                                    title="Modifier"
                                                >
                                                    <i className="fas fa-edit"></i>
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteRole(role.id)}
                                                    className="text-red-500 hover:text-red-700"
                                                    title="Supprimer"
                                                    disabled={(usersCount[role.code] || 0) > 0}
                                                >
                                                    <i className={`fas fa-trash ${(usersCount[role.code] || 0) > 0 ? 'opacity-50 cursor-not-allowed' : ''}`}></i>
                                                </button>
                                            </div>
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

export default RolesList;

