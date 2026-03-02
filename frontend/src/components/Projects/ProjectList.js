import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ProjectForm from './ProjectForm';
import ProjectDetail from './ProjectDetail';
import { formatCurrency } from '../../utils/currencyFormatter';
import { isAdminRoleSync, fetchRoles } from '../../services/roleService';

const ProjectList = ({ profile }) => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);
    const [rolesCache, setRolesCache] = useState([]);
    const [filter, setFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [lifecycleFilter, setLifecycleFilter] = useState('all');
    
    // Statistiques pour le tableau de bord
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        onHold: 0,
        completed: 0,
        cancelled: 0,
        totalBudget: 0,
        consumedBudget: 0,
        primaryCurrency: 'CDF', // Devise principale pour l'affichage des stats
        avgProgress: 0,
        activeRisks: 0
    });

    useEffect(() => {
        fetchProjects();
        fetchStats();
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, [statusFilter, lifecycleFilter]);

    const fetchProjects = async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('projects')
                .select(`
                    *,
                    project_manager:project_manager_id(id, full_name, email),
                    responsible_entity:responsible_entity_id(id, name, type)
                `)
                .order('created_at', { ascending: false });

            if (statusFilter !== 'all') {
                query = query.eq('status', statusFilter);
            }

            if (lifecycleFilter !== 'all') {
                query = query.eq('lifecycle_stage', lifecycleFilter);
            }

            if (profile?.entity_id && !isAdminRoleSync(profile?.role, rolesCache)) {
                query = query.eq('responsible_entity_id', profile.entity_id);
            }

            const { data, error } = await query;

            if (error) throw error;
            setProjects(data || []);
        } catch (error) {
            console.error('Error fetching projects:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            let query = supabase.from('projects').select('status, budget_allocated, budget_consumed, budget_currency, progress_percentage');
            
            if (profile?.entity_id && !isAdminRoleSync(profile?.role, rolesCache)) {
                query = query.eq('responsible_entity_id', profile.entity_id);
            }

            const { data, error } = await query;
            if (error) throw error;

            // Calculer les statistiques
            const total = data?.length || 0;
            const active = data?.filter(p => p.status === 'active').length || 0;
            const onHold = data?.filter(p => p.status === 'on_hold').length || 0;
            const completed = data?.filter(p => p.status === 'completed').length || 0;
            const cancelled = data?.filter(p => p.status === 'cancelled').length || 0;
            // Calculer les budgets par devise
            const budgetsByCurrency = data?.reduce((acc, p) => {
                const currency = p.budget_currency || 'CDF';
                if (!acc[currency]) {
                    acc[currency] = { allocated: 0, consumed: 0 };
                }
                acc[currency].allocated += parseFloat(p.budget_allocated) || 0;
                acc[currency].consumed += parseFloat(p.budget_consumed) || 0;
                return acc;
            }, {}) || {};
            
            // Déterminer la devise principale (la plus utilisée, ou CDF par défaut)
            const currencies = Object.keys(budgetsByCurrency);
            const primaryCurrency = currencies.length > 0 
                ? currencies.reduce((a, b) => budgetsByCurrency[a].allocated > budgetsByCurrency[b].allocated ? a : b)
                : 'CDF';
            
            const totalBudget = budgetsByCurrency[primaryCurrency]?.allocated || 0;
            const consumedBudget = budgetsByCurrency[primaryCurrency]?.consumed || 0;
            const primaryCurrencyCode = primaryCurrency;
            const avgProgress = data?.length > 0 
                ? data.reduce((sum, p) => sum + (parseFloat(p.progress_percentage) || 0), 0) / data.length 
                : 0;

            // Récupérer les risques actifs (seulement si on a des projets)
            let risksData = [];
            if (data && data.length > 0) {
                const projectIds = data.map(p => p.id).filter(id => id); // Filtrer les IDs undefined
                if (projectIds.length > 0) {
                    const { data: risks, error: risksError } = await supabase
                        .from('project_risks')
                        .select('id, project_id, mitigation_status')
                        .neq('mitigation_status', 'mitigated')
                        .in('project_id', projectIds);
                    
                    if (!risksError) {
                        risksData = risks || [];
                    }
                }
            }

            setStats({
                total,
                active,
                onHold,
                completed,
                cancelled,
                totalBudget,
                consumedBudget,
                primaryCurrency: primaryCurrencyCode,
                avgProgress: Math.round(avgProgress),
                activeRisks: risksData?.length || 0
            });
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const filteredProjects = projects.filter(p =>
        p.title?.toLowerCase().includes(filter.toLowerCase()) ||
        p.reference_number?.toLowerCase().includes(filter.toLowerCase()) ||
        p.description?.toLowerCase().includes(filter.toLowerCase())
    );

    const getStatusBadgeClass = (status) => {
        const classes = {
            'draft': 'bg-gray-100 text-gray-800',
            'active': 'bg-green-100 text-green-800',
            'on_hold': 'bg-yellow-100 text-yellow-800',
            'completed': 'bg-blue-100 text-blue-800',
            'cancelled': 'bg-red-100 text-red-800'
        };
        return classes[status] || classes['draft'];
    };

    const getLifecycleBadgeClass = (lifecycle) => {
        const classes = {
            'planification': 'bg-purple-100 text-purple-800',
            'execution': 'bg-blue-100 text-blue-800',
            'suivi': 'bg-orange-100 text-orange-800',
            'cloture': 'bg-green-100 text-green-800'
        };
        return classes[lifecycle] || classes['planification'];
    };

    const getStatusLabel = (status) => {
        const labels = {
            'draft': 'Brouillon',
            'active': 'Actif',
            'on_hold': 'En pause',
            'completed': 'Terminé',
            'cancelled': 'Annulé'
        };
        return labels[status] || status;
    };

    const getLifecycleLabel = (lifecycle) => {
        const labels = {
            'planification': 'Planification',
            'execution': 'Exécution',
            'suivi': 'Suivi',
            'cloture': 'Clôture'
        };
        return labels[lifecycle] || lifecycle;
    };

    return (
        <div className="p-6 bg-background min-h-screen">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-text mb-2">
                            <i className="fas fa-project-diagram mr-3 text-primary"></i>
                            Suivi de Projets
                        </h1>
                        <p className="text-text-light">Gestion complète du cycle de vie des projets</p>
                    </div>
                    <button
                        onClick={() => setShowForm(true)}
                        className="bg-primary text-white px-6 py-3 rounded-lg hover:bg-primary-dark transition-colors flex items-center shadow-lg"
                    >
                        <i className="fas fa-plus mr-2"></i>
                        Nouveau Projet
                    </button>
                </div>

                {/* Tableau de bord - Statistiques */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 mb-1">Total Projets</p>
                                <p className="text-3xl font-bold text-gray-800">{stats.total}</p>
                            </div>
                            <div className="bg-blue-100 rounded-full p-3">
                                <i className="fas fa-folder text-blue-600 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 mb-1">Projets Actifs</p>
                                <p className="text-3xl font-bold text-gray-800">{stats.active}</p>
                            </div>
                            <div className="bg-green-100 rounded-full p-3">
                                <i className="fas fa-play-circle text-green-600 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-orange-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 mb-1">Taux d'Exécution</p>
                                <p className="text-3xl font-bold text-gray-800">{stats.avgProgress}%</p>
                            </div>
                            <div className="bg-orange-100 rounded-full p-3">
                                <i className="fas fa-chart-line text-orange-600 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600 mb-1">Risques Actifs</p>
                                <p className="text-3xl font-bold text-gray-800">{stats.activeRisks}</p>
                            </div>
                            <div className="bg-red-100 rounded-full p-3">
                                <i className="fas fa-exclamation-triangle text-red-600 text-xl"></i>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Indicateurs supplémentaires */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-gray-600">Budget Alloué</span>
                            <i className="fas fa-coins text-yellow-500"></i>
                        </div>
                        <p className="text-2xl font-bold text-gray-800">
                            {formatCurrency(stats.totalBudget, stats.primaryCurrency || 'CDF', { maximumFractionDigits: 0 })}
                        </p>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-gray-600">Budget Consommé</span>
                            <i className="fas fa-wallet text-blue-500"></i>
                        </div>
                        <p className="text-2xl font-bold text-gray-800">
                            {formatCurrency(stats.consumedBudget, stats.primaryCurrency || 'CDF', { maximumFractionDigits: 0 })}
                        </p>
                        <div className="mt-2">
                            <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                    className="bg-blue-500 h-2 rounded-full" 
                                    style={{ width: `${stats.totalBudget > 0 ? (stats.consumedBudget / stats.totalBudget * 100) : 0}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-gray-600">Projets Terminés</span>
                            <i className="fas fa-check-circle text-green-500"></i>
                        </div>
                        <p className="text-2xl font-bold text-gray-800">{stats.completed}</p>
                        <p className="text-sm text-gray-500 mt-1">
                            {stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}% du total
                        </p>
                    </div>
                </div>

                {/* Filtres */}
                <div className="bg-white rounded-lg shadow-md p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="md:col-span-2">
                            <div className="relative">
                                <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
                                <input
                                    type="text"
                                    placeholder="Rechercher par titre, référence, description..."
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                                    value={filter}
                                    onChange={(e) => setFilter(e.target.value)}
                                />
                            </div>
                        </div>
                        <div>
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="all">Tous les statuts</option>
                                <option value="draft">Brouillon</option>
                                <option value="active">Actif</option>
                                <option value="on_hold">En pause</option>
                                <option value="completed">Terminé</option>
                                <option value="cancelled">Annulé</option>
                            </select>
                        </div>
                        <div>
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                                value={lifecycleFilter}
                                onChange={(e) => setLifecycleFilter(e.target.value)}
                            >
                                <option value="all">Toutes les phases</option>
                                <option value="planification">Planification</option>
                                <option value="execution">Exécution</option>
                                <option value="suivi">Suivi</option>
                                <option value="cloture">Clôture</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Table des projets */}
                <div className="bg-white rounded-lg shadow-md overflow-hidden">
                    {loading ? (
                        <div className="p-8 text-center text-gray-500">
                            <i className="fas fa-spinner fa-spin text-2xl mb-2"></i>
                            <p>Chargement des projets...</p>
                        </div>
                    ) : filteredProjects.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            <i className="fas fa-folder-open text-4xl mb-2"></i>
                            <p>Aucun projet trouvé.</p>
                            <button
                                onClick={() => setShowForm(true)}
                                className="mt-4 text-primary hover:underline"
                            >
                                Créer votre premier projet
                            </button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="p-4 font-semibold text-gray-600">Référence</th>
                                        <th className="p-4 font-semibold text-gray-600">Titre</th>
                                        <th className="p-4 font-semibold text-gray-600">Phase</th>
                                        <th className="p-4 font-semibold text-gray-600">Statut</th>
                                        <th className="p-4 font-semibold text-gray-600">Avancement</th>
                                        <th className="p-4 font-semibold text-gray-600">Budget</th>
                                        <th className="p-4 font-semibold text-gray-600">Manager</th>
                                        <th className="p-4 font-semibold text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredProjects.map((project) => (
                                        <tr key={project.id} className="border-t border-gray-100 hover:bg-gray-50">
                                            <td className="p-4 font-mono text-sm text-gray-600">{project.reference_number}</td>
                                            <td className="p-4">
                                                <div className="font-medium text-gray-800">{project.title}</div>
                                                {project.description && (
                                                    <div className="text-sm text-gray-500 truncate max-w-xs">
                                                        {project.description}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="p-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getLifecycleBadgeClass(project.lifecycle_stage)}`}>
                                                    {getLifecycleLabel(project.lifecycle_stage)}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(project.status)}`}>
                                                    {getStatusLabel(project.status)}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex items-center">
                                                    <div className="w-24 bg-gray-200 rounded-full h-2 mr-2">
                                                        <div 
                                                            className="bg-primary h-2 rounded-full transition-all" 
                                                            style={{ width: `${project.progress_percentage || 0}%` }}
                                                        ></div>
                                                    </div>
                                                    <span className="text-sm font-medium text-gray-700">{project.progress_percentage || 0}%</span>
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-sm text-gray-700">
                                                    <div className="font-medium">
                                                        {formatCurrency(project.budget_consumed || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        / {formatCurrency(project.budget_allocated || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm text-gray-600">
                                                {project.project_manager?.full_name || project.project_manager?.email || '-'}
                                            </td>
                                            <td className="p-4">
                                                <button
                                                    onClick={() => setSelectedProject(project)}
                                                    className="text-primary hover:text-primary-dark mr-3"
                                                    title="Voir détails"
                                                >
                                                    <i className="fas fa-eye"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Formulaire */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                        <ProjectForm
                            project={null}
                            onClose={() => {
                                setShowForm(false);
                                fetchProjects();
                                fetchStats();
                            }}
                            profile={profile}
                        />
                    </div>
                </div>
            )}

            {/* Modal Détails */}
            {selectedProject && (
                <ProjectDetail
                    project={selectedProject}
                    profile={profile}
                    onClose={() => setSelectedProject(null)}
                    onUpdate={() => {
                        fetchProjects();
                        fetchStats();
                        setSelectedProject(null);
                    }}
                />
            )}
        </div>
    );
};

export default ProjectList;

