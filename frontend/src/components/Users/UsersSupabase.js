import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { createUserComplete } from '../../services/adminService';
import ErrorModal from '../Common/ErrorModal';
import { useModal } from '../../hooks/useModal';
import ConfirmModal from '../Common/ConfirmModal';
import { fetchRoles, getRoleOptions, getRoleLabel as getRoleLabelService, isAdminRoleSync, getDefaultRole, isChefProtocoleRole } from '../../services/roleService';
import { fetchEntityTypes, getEntityTypeLabel as getEntityTypeLabelService } from '../../services/entityService';

const UsersSupabase = ({ profile }) => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [entities, setEntities] = useState([]);
    const [roleOptions, setRoleOptions] = useState([]);
    const [roles, setRoles] = useState([]);
    const [entityTypes, setEntityTypes] = useState([]);
    const [formData, setFormData] = useState({
        email: '',
        full_name: '',
        role: 'agent_accueil',
        entity_id: '',
        password: '', // Mot de passe optionnel, généré automatiquement si vide
        sendPassword: false, // Envoyer le mot de passe à l'utilisateur
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const { confirmModal, showConfirm } = useModal();

    useEffect(() => {
        fetchUsers();
        fetchEntities();
        fetchRolesData();
        fetchEntityTypesData();
    }, []);

    const fetchRolesData = async () => {
        try {
            const rolesData = await fetchRoles();
            setRoles(rolesData);
            const options = await getRoleOptions();
            setRoleOptions(options);
            // Définir le premier rôle comme défaut si disponible
            if (options.length > 0 && !formData.role) {
                setFormData(prev => ({ ...prev, role: options[0].value }));
            }
        } catch (err) {
            console.error('Error fetching roles:', err);
        }
    };

    const fetchEntityTypesData = async () => {
        try {
            const types = await fetchEntityTypes();
            setEntityTypes(types);
        } catch (err) {
            console.error('Error fetching entity types:', err);
        }
    };

    const fetchUsers = async () => {
        try {
            setLoading(true);
            // Récupérer les utilisateurs
            const { data: usersData, error: usersError } = await supabase
                .from('profiles')
                .select('*')
                .order('created_at', { ascending: false });

            if (usersError) throw usersError;

            // Récupérer toutes les entités pour le mapping
            const { data: entitiesData } = await supabase
                .from('entities')
                .select('*');

            // Mapper les utilisateurs avec leurs entités
            const usersWithEntities = (usersData || []).map(user => ({
                ...user,
                entities: entitiesData?.find(entity => entity.id === user.entity_id) || null
            }));

            setUsers(usersWithEntities);
        } catch (err) {
            console.error('Error fetching users:', err);
            setError('Erreur lors du chargement des utilisateurs : ' + (err.message || err));
        } finally {
            setLoading(false);
        }
    };

    const fetchEntities = async () => {
        try {
            const { data, error } = await supabase
                .from('entities')
                .select('*')
                .order('name');

            if (error) throw error;
            setEntities(data || []);
        } catch (err) {
            console.error('Error fetching entities:', err);
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            // Créer l'utilisateur dans Supabase Auth et son profil
            const result = await createUserComplete({
                email: formData.email,
                password: formData.password || undefined, // Généré automatiquement si vide
                full_name: formData.full_name,
                role: formData.role,
                entity_id: formData.entity_id || null,
            });

            let successMessage = 'Utilisateur créé avec succès';

            // Si un mot de passe a été généré, l'afficher
            if (result.password) {
                successMessage += `. Mot de passe généré : ${result.password}. `;
                successMessage += 'Assurez-vous de le communiquer à l\'utilisateur.';
            } else if (result.user && !result.password) {
                successMessage += '. L\'utilisateur existe déjà dans Auth, profil créé.';
            }

            // L'email est automatiquement confirmé lors de la création par l'admin
            successMessage += ' L\'utilisateur peut maintenant se connecter.';

            setSuccess(successMessage);
            setShowForm(false);
            resetForm();
            fetchUsers();
        } catch (err) {
            console.error('Error creating user:', err);
            setError('Erreur lors de la création : ' + (err.message || err));
        }
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const { error } = await supabase
                .from('profiles')
                .update({
                    email: formData.email,
                    full_name: formData.full_name,
                    role: formData.role,
                    entity_id: formData.entity_id || null,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', editingUser.id);

            if (error) throw error;

            setSuccess('Utilisateur mis à jour avec succès');
            setShowForm(false);
            setEditingUser(null);
            resetForm();
            fetchUsers();
        } catch (err) {
            setError('Erreur lors de la mise à jour : ' + err.message);
        }
    };

    const handleDeleteUser = async (userId) => {
        const user = users.find(u => u.id === userId);
        const confirmed = await showConfirm({
            title: 'Confirmer la suppression',
            message: (
                <>
                    <p className="text-gray-700 mb-3">
                        Êtes-vous sûr de vouloir supprimer l'utilisateur <strong>{user?.email || user?.full_name || 'cet utilisateur'}</strong> ?
                    </p>
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-800">
                            <i className="fas fa-info-circle mr-2"></i>
                            <strong>Cette action est irréversible.</strong> L'utilisateur et toutes ses données seront définitivement supprimés.
                        </p>
                    </div>
                </>
            ),
            type: 'danger',
            confirmText: 'Supprimer',
            cancelText: 'Annuler'
        });

        if (!confirmed) return;

        try {
            // Note: La suppression du profil supprimera aussi l'utilisateur auth grâce à CASCADE
            const { error } = await supabase
                .from('profiles')
                .delete()
                .eq('id', userId);

            if (error) throw error;

            setSuccess('Utilisateur supprimé avec succès');
            fetchUsers();
        } catch (err) {
            setError('Erreur lors de la suppression : ' + err.message);
        }
    };

    const resetForm = async () => {
        const defaultRole = await getDefaultRole();
        setFormData({
            email: '',
            full_name: '',
            role: defaultRole,
            entity_id: '',
            password: '',
            sendPassword: false,
        });
    };

    const openEditForm = async (user) => {
        setEditingUser(user);
        const defaultRole = await getDefaultRole();
        setFormData({
            email: user.email || '',
            full_name: user.full_name || '',
            role: user.role || defaultRole,
            entity_id: user.entity_id || '',
            password: '', // Ne pas afficher le mot de passe lors de l'édition
            sendPassword: false,
        });
        setShowForm(true);
    };

    const openCreateForm = () => {
        setEditingUser(null);
        resetForm();
        setShowForm(true);
    };

    const getRoleLabel = (roleCode) => {
        if (!roleCode) return roleCode;
        const role = roles.find(r => r.code === roleCode);
        return role ? role.name : roleCode;
    };

    const getTypeLabel = (typeCode) => {
        if (!typeCode) return typeCode;
        const type = entityTypes.find(t => t.code === typeCode);
        return type ? type.name : typeCode;
    };


    // Vérifier si l'utilisateur est admin ou chef de protocole (dynamique)
    // Utiliser roles seulement s'il est chargé, sinon utiliser le fallback
    const isAdmin = isAdminRoleSync(profile?.role, roles.length > 0 ? roles : null);
    const isChefProtocole = isChefProtocoleRole(profile?.role, roles.length > 0 ? roles : null);

    // Le chef de protocole peut seulement gérer les utilisateurs avec des rôles protocole
    const canManageUsers = isAdmin || isChefProtocole;

    // Afficher un message de chargement si les rôles ne sont pas encore chargés
    if (roles.length === 0 && loading) {
        return (
            <div className="p-6">
                <div className="text-center text-gray-500">Chargement des permissions...</div>
            </div>
        );
    }

    if (!canManageUsers) {
        return (
            <div className="p-6">
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                    Vous n'avez pas les permissions nécessaires pour accéder à cette section.
                </div>
            </div>
        );
    }

    // Filtrer les utilisateurs selon les permissions
    // Le chef de protocole ne voit que les utilisateurs avec des rôles protocole
    const filteredUsers = isChefProtocole && !isAdmin && roles.length > 0
        ? users.filter(user => {
            const userRole = roles.find(r => r.code === user.role);
            return userRole && (userRole.code.includes('protocole') || userRole.code.includes('reception_centrale'));
        })
        : users;

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Gestion des Utilisateurs</h1>
                <button
                    onClick={openCreateForm}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors"
                >
                    <i className="fas fa-plus mr-2"></i> Nouvel Utilisateur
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
                                    {editingUser ? 'Modifier l\'utilisateur' : 'Nouvel Utilisateur'}
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditingUser(null);
                                        resetForm();
                                    }}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    <i className="fas fa-times text-xl"></i>
                                </button>
                            </div>

                            <form onSubmit={editingUser ? handleUpdateUser : handleCreateUser}>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Email *
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            required
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            placeholder="email@exemple.com"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Nom complet *
                                        </label>
                                        <input
                                            type="text"
                                            name="full_name"
                                            required
                                            value={formData.full_name}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                            placeholder="Jean Dupont"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Rôle *
                                        </label>
                                        <select
                                            name="role"
                                            required
                                            value={formData.role}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        >
                                            {(isChefProtocole && !isAdmin
                                                ? roleOptions.filter(option => {
                                                    const role = roles.find(r => r.code === option.value);
                                                    return role && (role.code.includes('protocole') || role.code.includes('reception_centrale'));
                                                })
                                                : roleOptions
                                            ).map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                        {isChefProtocole && !isAdmin && (
                                            <p className="text-xs text-gray-500 mt-1">
                                                Vous pouvez uniquement créer/modifier des utilisateurs avec des rôles protocole
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Entité/Service
                                        </label>
                                        <select
                                            name="entity_id"
                                            value={formData.entity_id}
                                            onChange={handleInputChange}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        >
                                            <option value="">Aucune entité</option>
                                            {entities.map((entity) => (
                                                <option key={entity.id} value={entity.id}>
                                                    {entity.name} ({getTypeLabel(entity.type)})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {!editingUser && (
                                        <>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                                    Mot de passe (optionnel)
                                                </label>
                                                <input
                                                    type="password"
                                                    name="password"
                                                    value={formData.password}
                                                    onChange={handleInputChange}
                                                    className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                                    placeholder="Laisser vide pour générer automatiquement"
                                                />
                                                <p className="text-xs text-gray-500 mt-1">
                                                    Si vide, un mot de passe sécurisé sera généré automatiquement
                                                </p>
                                            </div>
                                            <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded text-sm">
                                                <strong>Note :</strong> L'utilisateur sera créé automatiquement dans Supabase Auth.
                                                {formData.password
                                                    ? ' Le mot de passe fourni sera utilisé.'
                                                    : ' Un mot de passe sécurisé sera généré et affiché après la création.'}
                                                {!formData.password && <br />}
                                                {!formData.password && 'Assurez-vous de le communiquer à l\'utilisateur.'}
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowForm(false);
                                            setEditingUser(null);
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
                                        {editingUser ? 'Mettre à jour' : 'Créer'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Liste des utilisateurs */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden overflow-x-auto">
                {loading ? (
                    <div className="p-8 text-center text-gray-500">Chargement...</div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600">Email</th>
                                <th className="p-4 font-semibold text-gray-600">Nom complet</th>
                                <th className="p-4 font-semibold text-gray-600">Rôle</th>
                                <th className="p-4 font-semibold text-gray-600">Entité</th>
                                <th className="p-4 font-semibold text-gray-600">Date création</th>
                                <th className="p-4 font-semibold text-gray-600">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-gray-500">
                                        Aucun utilisateur trouvé.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id} className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="p-4 text-gray-800">{user.email || '-'}</td>
                                        <td className="p-4 text-gray-800 font-medium">{user.full_name || '-'}</td>
                                        <td className="p-4">
                                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                                {getRoleLabel(user.role)}
                                            </span>
                                        </td>
                                        <td className="p-4 text-gray-600">
                                            {user.entities?.name || '-'}
                                        </td>
                                        <td className="p-4 text-gray-600">
                                            {user.created_at
                                                ? new Date(user.created_at).toLocaleDateString('fr-FR')
                                                : '-'}
                                        </td>
                                        <td className="p-4">
                                            <button
                                                onClick={() => openEditForm(user)}
                                                className="text-blue-500 hover:text-blue-700 mr-3"
                                                title="Modifier"
                                            >
                                                <i className="fas fa-edit"></i>
                                            </button>
                                            <button
                                                onClick={() => handleDeleteUser(user.id)}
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

            {/* Modal de confirmation */}
            <ConfirmModal {...confirmModal} />
        </div>
    );
};

export default UsersSupabase;

