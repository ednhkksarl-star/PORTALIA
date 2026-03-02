import React, { useState, useEffect } from 'react';
import { isAdminRoleSync, isChefServiceRole, fetchRoles } from '../../services/roleService';
import { supabase } from '../../services/supabase';

const ProjectForm = ({ project, onClose, profile }) => {
    const [loading, setLoading] = useState(false);
    const [entities, setEntities] = useState([]);
    const [users, setUsers] = useState([]);
    const [rolesCache, setRolesCache] = useState([]);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        reference_number: '',
        lifecycle_stage: 'planification',
        status: 'draft',
        start_date: '',
        planned_end_date: '',
        budget_allocated: '',
        budget_currency: 'CDF',
        classification: 'public',
        priority: 'medium',
        project_manager_id: '',
        responsible_entity_id: '',
        location_address: '',
        tags: []
    });

    useEffect(() => {
        if (project) {
            setFormData({
                title: project.title || '',
                description: project.description || '',
                reference_number: project.reference_number || '',
                lifecycle_stage: project.lifecycle_stage || 'planification',
                status: project.status || 'draft',
                start_date: project.start_date || '',
                planned_end_date: project.planned_end_date || '',
                budget_allocated: project.budget_allocated || '',
                budget_currency: project.budget_currency || 'CDF',
                classification: project.classification || 'public',
                priority: project.priority || 'medium',
                project_manager_id: project.project_manager_id || '',
                responsible_entity_id: project.responsible_entity_id || '',
                location_address: project.location_address || '',
                tags: project.tags || []
            });
        } else {
            // Générer une référence automatique pour un nouveau projet
            generateReferenceNumber();
        }
        fetchEntities();
        fetchUsers();
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, [project]);

    const generateReferenceNumber = async () => {
        try {
            const { data } = await supabase
                .from('projects')
                .select('reference_number')
                .order('created_at', { ascending: false })
                .limit(1)
                .single();

            let newRef = 'PROJ-2025-001';
            if (data?.reference_number) {
                const match = data.reference_number.match(/(\d+)$/);
                if (match) {
                    const num = parseInt(match[1]) + 1;
                    newRef = `PROJ-2025-${num.toString().padStart(3, '0')}`;
                }
            }
            setFormData(prev => ({ ...prev, reference_number: newRef }));
        } catch (error) {
            console.error('Error generating reference:', error);
            setFormData(prev => ({ ...prev, reference_number: 'PROJ-2025-001' }));
        }
    };

    const fetchEntities = async () => {
        try {
            const { data, error } = await supabase
                .from('entities')
                .select('id, name, type')
                .order('name');

            if (error) throw error;
            setEntities(data || []);
        } catch (error) {
            console.error('Error fetching entities:', error);
        }
    };

    const fetchUsers = async () => {
        try {
            // Charger d'abord les rôles pour identifier les rôles admin/chef
            const roles = await fetchRoles();
            const adminChefRoles = roles
                .filter(r => r.is_active && (r.code.includes('admin') || r.code.includes('chef')))
                .map(r => r.code);
            
            if (adminChefRoles.length === 0) {
                setUsers([]);
                return;
            }

            const { data, error } = await supabase
                .from('profiles')
                .select('id, full_name, email, role')
                .in('role', adminChefRoles);

            if (error) throw error;
            setUsers(data || []);
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const projectData = {
                ...formData,
                budget_allocated: parseFloat(formData.budget_allocated) || 0,
                budget_currency: formData.budget_currency || 'CDF',
                budget_consumed: project?.budget_consumed || 0,
                project_manager_id: formData.project_manager_id || null,
                responsible_entity_id: formData.responsible_entity_id || null,
                created_by: profile?.id || null
            };

            if (project) {
                // Mise à jour
                const { error } = await supabase
                    .from('projects')
                    .update(projectData)
                    .eq('id', project.id);

                if (error) throw error;
            } else {
                // Création
                const { error } = await supabase
                    .from('projects')
                    .insert([projectData]);

                if (error) throw error;

                // Enregistrer dans l'historique d'activité
                const { data: insertedData } = await supabase
                    .from('projects')
                    .select('id')
                    .eq('reference_number', formData.reference_number)
                    .single();

                if (insertedData) {
                    await supabase
                        .from('project_activity_log')
                        .insert([{
                            project_id: insertedData.id,
                            action_type: 'created',
                            action_description: `Projet créé: ${formData.title}`,
                            performed_by: profile?.id
                        }]);
                }
            }

            onClose();
        } catch (error) {
            console.error('Error saving project:', error);
            alert('Erreur lors de l\'enregistrement: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">
                    {project ? 'Modifier le Projet' : 'Nouveau Projet'}
                </h2>
                <button
                    onClick={onClose}
                    className="text-gray-500 hover:text-gray-700"
                >
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Informations de base */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Référence *
                        </label>
                        <input
                            type="text"
                            name="reference_number"
                            value={formData.reference_number}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Statut *
                        </label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="draft">Brouillon</option>
                            <option value="active">Actif</option>
                            <option value="on_hold">En pause</option>
                            <option value="completed">Terminé</option>
                            <option value="cancelled">Annulé</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Titre du Projet *
                    </label>
                    <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                    </label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        rows="4"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                {/* Cycle de vie et dates */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Phase du Cycle de Vie *
                        </label>
                        <select
                            name="lifecycle_stage"
                            value={formData.lifecycle_stage}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="planification">Planification</option>
                            <option value="execution">Exécution</option>
                            <option value="suivi">Suivi</option>
                            <option value="cloture">Clôture</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de Début
                        </label>
                        <input
                            type="date"
                            name="start_date"
                            value={formData.start_date}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de Fin Prévue
                        </label>
                        <input
                            type="date"
                            name="planned_end_date"
                            value={formData.planned_end_date}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                {/* Budget - Ligne séparée pour éviter le chevauchement */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Budget Alloué
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="number"
                            name="budget_allocated"
                            value={formData.budget_allocated}
                            onChange={handleChange}
                            min="0"
                            step="0.01"
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                        <select
                            name="budget_currency"
                            value={formData.budget_currency}
                            onChange={handleChange}
                            className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="CDF">CDF</option>
                            <option value="USD">USD</option>
                        </select>
                    </div>
                </div>

                {/* Classification et Priorité */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Classification
                        </label>
                        <select
                            name="classification"
                            value={formData.classification}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="public">Public</option>
                            <option value="confidentiel">Confidentiel</option>
                            <option value="secret">Secret</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Priorité
                        </label>
                        <select
                            name="priority"
                            value={formData.priority}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="low">Basse</option>
                            <option value="medium">Moyenne</option>
                            <option value="high">Haute</option>
                            <option value="critical">Critique</option>
                        </select>
                    </div>
                </div>

                {/* Responsables */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Chef de Projet
                        </label>
                        <select
                            name="project_manager_id"
                            value={formData.project_manager_id}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="">Sélectionner un chef de projet</option>
                            {users.map(user => (
                                <option key={user.id} value={user.id}>
                                    {user.full_name || user.email}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Entité Responsable
                        </label>
                        <select
                            name="responsible_entity_id"
                            value={formData.responsible_entity_id}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="">Sélectionner une entité</option>
                            {entities.map(entity => (
                                <option key={entity.id} value={entity.id}>
                                    {entity.name} ({entity.type})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Localisation */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Adresse / Localisation
                    </label>
                    <input
                        type="text"
                        name="location_address"
                        value={formData.location_address}
                        onChange={handleChange}
                        placeholder="Adresse du projet"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                {/* Boutons */}
                <div className="flex justify-end space-x-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                Enregistrement...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-save mr-2"></i>
                                {project ? 'Enregistrer' : 'Créer'}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ProjectForm;

