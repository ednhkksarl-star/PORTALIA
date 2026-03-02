import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { 
    isAdminRoleSync, 
    fetchRoles, 
    canSeeAllData,
    belongsToUser,
    audienceBelongsToUser
} from '../../services/roleService';

const DashboardHome = ({ profile }) => {
    const [stats, setStats] = useState({
        visitorsToday: 0,
        visitorsPresent: 0,
        totalAudiences: 0,
        audiencesPending: 0,
        audiencesConfirmed: 0,
        audiencesCheckedIn: 0,
        audiencesDeclined: 0,
        audiencesCompleted: 0,
    });
    const [recentActivities, setRecentActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activitiesLoading, setActivitiesLoading] = useState(true);
    const [rolesCache, setRolesCache] = useState([]);

    useEffect(() => {
        // Initialiser le cache des rôles s'il n'est pas déjà chargé
        fetchRoles().then(data => {
            if (data && data.length > 0) {
                setRolesCache(data);
            }
        }).catch(console.error);
    }, []);

    useEffect(() => {
        if (profile) {
            fetchStats();
            fetchRecentActivities();
        } else {
            setLoading(false);
            setActivitiesLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile, rolesCache]);

    const fetchStats = async () => {
        if (!profile) return;
        try {
            setLoading(true);
            const today = new Date().toISOString().split('T')[0];

            // Visitors Today - Inclure les visiteurs créés aujourd'hui, programmés aujourd'hui, ou présents
            const todayStart = `${today}T00:00:00`;
            const todayEnd = `${today}T23:59:59`;

            // Vérifier si l'utilisateur peut voir toutes les données (statistiques globales)
            const canSeeAll = canSeeAllData(profile, rolesCache);

            // Récupérer tous les visiteurs pour filtrer en JavaScript
            const { data: allVisitors } = await supabase
                .from('visitors')
                .select('id, created_at, scheduled_date, status, check_in_time, host_id, host_name');

            // Filtrer en JavaScript pour inclure :
            // 1. Visiteurs créés aujourd'hui
            // 2. Visiteurs programmés aujourd'hui
            // 3. Visiteurs présents (peu importe quand créés, s'ils sont présents aujourd'hui)
            // 4. Filtrer par hôte si ce n'est pas un admin
            const visitorsToday = allVisitors?.filter(v => {
                // Filtrage par hôte
                if (!canSeeAll && profile) {
                    if (!belongsToUser(v, profile, rolesCache)) return false;
                }

                // Filtrage par date
                const createdToday = v.created_at && v.created_at >= todayStart && v.created_at <= todayEnd;
                const scheduledToday = v.scheduled_date === today;
                // Inclure tous les visiteurs présents (même créés hier)
                const presentToday = v.status === 'present';
                return createdToday || scheduledToday || presentToday;
            }).length || 0;

            // Visitors Present - Filtrer par hôte si nécessaire
            let visitorsPresent = 0;
            if (!canSeeAll && profile) {
                // Récupérer tous les visiteurs présents et filtrer en JavaScript
                const { data: allPresentVisitors } = await supabase
                    .from('visitors')
                    .select('id, host_id, host_name')
                    .eq('status', 'present');

                visitorsPresent = allPresentVisitors?.filter(v => belongsToUser(v, profile, rolesCache)).length || 0;
            } else {
                const { count } = await supabase
                    .from('visitors')
                    .select('*', { count: 'exact', head: true })
                    .eq('status', 'present');
                visitorsPresent = count || 0;
            }

            // Audiences Statistics (remplace Missions) - Filtrer par hôte si nécessaire
            // Pour les non-admins, filtrer par host_id OU service_id (si l'utilisateur est lié à un service)
            if (!canSeeAll && profile?.id) {
                // Récupérer toutes les audiences et filtrer en JavaScript
                const { data: allAudiences } = await supabase
                    .from('audience_requests')
                    .select('id, host_id, service_id, service_name, status');

                const filterAudiencesByHost = (audiences, statusFilter = null) => {
                    let filtered = audiences || [];

                    if (statusFilter) {
                        filtered = filtered.filter(a => a.status === statusFilter);
                    }

                    return filtered.filter(a => audienceBelongsToUser(a, profile, rolesCache));
                };

                const totalAudiences = filterAudiencesByHost(allAudiences).length;
                const audiencesPending = filterAudiencesByHost(allAudiences, 'pending').length;
                const audiencesConfirmed = filterAudiencesByHost(allAudiences, 'confirmed').length;
                const audiencesCheckedIn = filterAudiencesByHost(allAudiences, 'checked_in').length;
                const audiencesDeclined = filterAudiencesByHost(allAudiences, 'declined').length;
                const audiencesCompleted = filterAudiencesByHost(allAudiences, 'completed').length;

                // Mettre à jour toutes les stats ensemble
                setStats({
                    visitorsToday,
                    visitorsPresent,
                    totalAudiences,
                    audiencesPending,
                    audiencesConfirmed,
                    audiencesCheckedIn,
                    audiencesDeclined,
                    audiencesCompleted
                });
            } else {
                // Admins : compter toutes les audiences
                const { count: totalAudiences } = await supabase
                    .from('audience_requests')
                    .select('*', { count: 'exact', head: true });

                const { count: audiencesPending } = await supabase
                    .from('audience_requests')
                    .select('*', { count: 'exact', head: true })
                    .eq('status', 'pending');

                const { count: audiencesConfirmed } = await supabase
                    .from('audience_requests')
                    .select('*', { count: 'exact', head: true })
                    .eq('status', 'confirmed');

                const { count: audiencesCheckedIn } = await supabase
                    .from('audience_requests')
                    .select('*', { count: 'exact', head: true })
                    .eq('status', 'checked_in');

                const { count: audiencesDeclined } = await supabase
                    .from('audience_requests')
                    .select('*', { count: 'exact', head: true })
                    .eq('status', 'declined');

                const { count: audiencesCompleted } = await supabase
                    .from('audience_requests')
                    .select('*', { count: 'exact', head: true })
                    .eq('status', 'completed');

                // Mettre à jour toutes les stats ensemble
                setStats({
                    visitorsToday,
                    visitorsPresent,
                    totalAudiences: totalAudiences || 0,
                    audiencesPending: audiencesPending || 0,
                    audiencesConfirmed: audiencesConfirmed || 0,
                    audiencesCheckedIn: audiencesCheckedIn || 0,
                    audiencesDeclined: audiencesDeclined || 0,
                    audiencesCompleted: audiencesCompleted || 0
                });
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
            // Ne pas bloquer l'interface en cas d'erreur
        } finally {
            setLoading(false);
        }
    };

    const fetchRecentActivities = async () => {
        if (!profile) return;
        try {
            setActivitiesLoading(true);

            // Vérifier si l'utilisateur peut voir toutes les données (statistiques globales)
            const canSeeAll = canSeeAllData(profile, rolesCache);

            // Préparer les requêtes
            const { data: recentVisitors } = await supabase
                .from('visitors')
                .select('id, full_name, status, created_at, host_id, host_name')
                .order('created_at', { ascending: false })
                .limit(20);

            // Récupérer toutes les audiences pour filtrer côté client avec la même logique que les statistiques
            // Cela permet de gérer les cas où les audiences sont liées via service_id ou service_name
            let audiencesQuery = supabase
                .from('audience_requests')
                .select('id, requester_name, status, created_at, service_name, host_id, service_id')
                .order('created_at', { ascending: false })
                .limit(50); // Récupérer plus pour filtrer après

            // Ne pas filtrer dans SQL pour les non-admins, on filtrera côté client avec audienceBelongsToUser
            // qui gère correctement host_id, service_id, et service_name
            const [audiencesData] = await Promise.all([
                audiencesQuery,
            ]);

            const activities = [];

            // Traiter les visiteurs
            if (recentVisitors) {
                let filteredVisitors = recentVisitors;

                // Filtrer par hôte si ce n'est pas un admin
                if (!canSeeAll && profile) {
                    filteredVisitors = filteredVisitors.filter(visitor => belongsToUser(visitor, profile, rolesCache));
                }

                filteredVisitors.slice(0, 5).forEach(visitor => {
                    activities.push({
                        id: visitor.id,
                        type: 'visitor',
                        title: `Visiteur: ${visitor.full_name}`,
                        description: `Visite de ${visitor.host_name || 'N/A'}`,
                        status: visitor.status,
                        date: visitor.created_at,
                        icon: 'fa-user',
                        color: visitor.status === 'present' ? 'text-green-600' : visitor.status === 'departed' ? 'text-orange-600' : 'text-blue-600',
                    });
                });
            }

            // Traiter les audiences
            if (audiencesData.data) {
                let filteredAudiences = audiencesData.data;

                // Le filtrage par host_id a déjà été fait dans la requête, mais on s'assure avec la logique complète
                if (!canSeeAll && profile) {
                    filteredAudiences = filteredAudiences.filter(audience => audienceBelongsToUser(audience, profile, rolesCache));
                }

                filteredAudiences.slice(0, 5).forEach(audience => {
                    activities.push({
                        id: audience.id,
                        type: 'audience',
                        title: `Demande d'audience: ${audience.requester_name}`,
                        description: `Service: ${audience.service_name || 'N/A'}`,
                        status: audience.status,
                        date: audience.created_at,
                        icon: 'fa-handshake',
                        color: audience.status === 'confirmed' ? 'text-green-600' : audience.status === 'pending' ? 'text-yellow-600' : audience.status === 'checked_in' ? 'text-blue-600' : 'text-gray-600',
                    });
                });
            }

            // Trier par date (plus récent en premier) et prendre les 10 premiers
            activities.sort((a, b) => new Date(b.date) - new Date(a.date));
            setRecentActivities(activities.slice(0, 10));
        } catch (error) {
            console.error('Error fetching recent activities:', error);
        } finally {
            setActivitiesLoading(false);
        }
    };

    const formatTimeAgo = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);

        if (diffInSeconds < 60) {
            return 'Il y a moins d\'une minute';
        } else if (diffInSeconds < 3600) {
            const minutes = Math.floor(diffInSeconds / 60);
            return `Il y a ${minutes} minute${minutes > 1 ? 's' : ''}`;
        } else if (diffInSeconds < 86400) {
            const hours = Math.floor(diffInSeconds / 3600);
            return `Il y a ${hours} heure${hours > 1 ? 's' : ''}`;
        } else if (diffInSeconds < 604800) {
            const days = Math.floor(diffInSeconds / 86400);
            return `Il y a ${days} jour${days > 1 ? 's' : ''}`;
        } else {
            return date.toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
            });
        }
    };

    const getStatusLabel = (status, type) => {
        if (type === 'visitor') {
            const statusLabels = {
                present: 'Présent',
                departed: 'Départi',
                expected: 'Attendu',
            };
            return statusLabels[status] || status;
        } else if (type === 'audience') {
            const statusLabels = {
                pending: 'En attente',
                declined: 'Refusée',
                confirmed: 'Confirmée',
                checked_in: 'Reçue',
                completed: 'Terminée',
                cancelled: 'Annulée',
            };
            return statusLabels[status] || status;
        } else if (type === 'mission') {
            const statusLabels = {
                draft: 'Brouillon',
                submitted: 'Soumis',
                approved: 'Approuvé',
                rejected: 'Rejeté',
                closed: 'Fermé',
            };
            return statusLabels[status] || status;
        } else if (type === 'project') {
            const statusLabels = {
                active: 'Actif',
                on_hold: 'En attente',
                completed: 'Terminé',
                cancelled: 'Annulé',
            };
            return statusLabels[status] || status;
        }
        return status;
    };

    const StatCard = ({ title, value, icon, color, bgColor }) => (
        <div className="bg-white rounded-xl shadow-md p-6 flex items-center transition-transform hover:scale-105">
            <div className={`rounded-full p-4 ${bgColor} mr-4`}>
                <i className={`fas ${icon} text-2xl ${color}`}></i>
            </div>
            <div>
                <p className="text-gray-500 text-sm font-medium">{title}</p>
                <h3 className="text-3xl font-bold text-gray-800">{loading ? '...' : value}</h3>
            </div>
        </div>
    );

    const handleRefresh = () => {
        setLoading(true);
        setActivitiesLoading(true);
        fetchStats();
        fetchRecentActivities();
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Tableau de bord</h1>
                <button
                    onClick={handleRefresh}
                    className="bg-white text-primary px-4 py-2 rounded-lg shadow-sm hover:bg-gray-50 transition-colors flex items-center border border-gray-200"
                    title="Actualiser les données"
                >
                    <i className={`fas fa-sync-alt mr-2 ${loading || activitiesLoading ? 'fa-spin' : ''}`}></i>
                    Actualiser
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                    title="Visiteurs Aujourd'hui"
                    value={stats.visitorsToday}
                    icon="fa-users"
                    color="text-blue-600"
                    bgColor="bg-blue-100"
                />
                <StatCard
                    title="Visiteurs Présents"
                    value={stats.visitorsPresent}
                    icon="fa-user-check"
                    color="text-green-600"
                    bgColor="bg-green-100"
                />
                <StatCard
                    title="Total Audiences"
                    value={stats.totalAudiences}
                    icon="fa-handshake"
                    color="text-purple-600"
                    bgColor="bg-purple-100"
                />
                <StatCard
                    title="Audiences Confirmées"
                    value={stats.audiencesConfirmed}
                    icon="fa-check-circle"
                    color="text-green-600"
                    bgColor="bg-green-100"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                <StatCard
                    title="Audiences En Attente"
                    value={stats.audiencesPending}
                    icon="fa-clock"
                    color="text-yellow-600"
                    bgColor="bg-yellow-100"
                />
                <StatCard
                    title="Audiences Reçues"
                    value={stats.audiencesCheckedIn}
                    icon="fa-user-check"
                    color="text-blue-600"
                    bgColor="bg-blue-100"
                />
                <StatCard
                    title="Audiences Refusées"
                    value={stats.audiencesDeclined}
                    icon="fa-times-circle"
                    color="text-red-600"
                    bgColor="bg-red-100"
                />
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Activité Récente */}
                <div className="bg-white rounded-xl shadow-md p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-800 flex items-center">
                            <i className="fas fa-clock mr-2 text-primary"></i>
                            Activité Récente
                        </h3>
                        <button
                            onClick={fetchRecentActivities}
                            className="text-sm text-primary hover:text-primary-dark transition-colors"
                            title="Actualiser"
                        >
                            <i className="fas fa-sync-alt"></i>
                        </button>
                    </div>
                    {activitiesLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <i className="fas fa-spinner fa-spin text-2xl text-primary"></i>
                        </div>
                    ) : recentActivities.length === 0 ? (
                        <div className="text-center py-8">
                            <i className="fas fa-inbox text-4xl text-gray-300 mb-3"></i>
                            <p className="text-gray-500">Aucune activité récente.</p>
                        </div>
                    ) : (
                        <div className="space-y-4 max-h-96 overflow-y-auto">
                            {recentActivities.map((activity) => {
                                const getBgColor = (color) => {
                                    if (color === 'text-green-600') return 'bg-green-100';
                                    if (color === 'text-orange-600') return 'bg-orange-100';
                                    if (color === 'text-blue-600') return 'bg-blue-100';
                                    if (color === 'text-purple-600') return 'bg-purple-100';
                                    if (color === 'text-teal-600') return 'bg-teal-100';
                                    if (color === 'text-indigo-600') return 'bg-indigo-100';
                                    return 'bg-gray-100';
                                };
                                return (
                                    <div
                                        key={`${activity.type}-${activity.id}`}
                                        className="flex items-start p-3 rounded-lg hover:bg-gray-50 transition-colors border-l-4 border-primary"
                                    >
                                        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${getBgColor(activity.color)} mr-3`}>
                                            <i className={`fas ${activity.icon} ${activity.color} text-sm`}></i>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-gray-800 truncate">
                                                {activity.title}
                                            </p>
                                            <p className="text-xs text-gray-500 truncate">
                                                {activity.description}
                                            </p>
                                            <div className="flex items-center mt-1">
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${activity.status === 'present' || activity.status === 'processed' || activity.status === 'approved' || activity.status === 'completed' || activity.status === 'confirmed' || activity.status === 'checked_in'
                                                    ? 'bg-green-100 text-green-700'
                                                    : activity.status === 'departed' || activity.status === 'rejected' || activity.status === 'cancelled' || activity.status === 'declined'
                                                        ? 'bg-red-100 text-red-700'
                                                        : activity.status === 'active'
                                                            ? 'bg-blue-100 text-blue-700'
                                                            : activity.status === 'on_hold' || activity.status === 'pending'
                                                                ? 'bg-yellow-100 text-yellow-700'
                                                                : 'bg-gray-100 text-gray-700'
                                                    }`}>
                                                    {getStatusLabel(activity.status, activity.type)}
                                                </span>
                                                <span className="text-xs text-gray-400 ml-2">
                                                    {formatTimeAgo(activity.date)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Aperçu Rapide */}
                <div className="bg-white rounded-xl shadow-md p-6">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                        <i className="fas fa-chart-pie mr-2 text-primary"></i>
                        Aperçu Rapide
                    </h3>
                    <div className="space-y-6">
                        {/* Graphique des visiteurs */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-gray-700">Visiteurs</span>
                                <span className="text-sm font-bold text-gray-800">{stats.visitorsToday}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                                <div
                                    className="bg-blue-600 h-3 rounded-full transition-all"
                                    style={{
                                        width: `${stats.visitorsToday > 0 ? Math.min((stats.visitorsToday / 10) * 100, 100) : 0}%`,
                                    }}
                                ></div>
                            </div>
                            <div className="flex justify-between mt-1">
                                <span className="text-xs text-gray-500">Aujourd'hui</span>
                                <span className="text-xs text-gray-500">Présents: {stats.visitorsPresent}</span>
                            </div>
                        </div>

                        {/* Graphique des audiences */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-gray-700">Audiences</span>
                                <span className="text-sm font-bold text-gray-800">{stats.totalAudiences}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                                <div
                                    className="bg-purple-600 h-3 rounded-full transition-all"
                                    style={{
                                        width: `${stats.totalAudiences > 0 ? Math.min((stats.audiencesConfirmed / stats.totalAudiences) * 100, 100) : 0}%`,
                                    }}
                                ></div>
                            </div>
                            <div className="flex justify-between mt-1">
                                <span className="text-xs text-gray-500">Total</span>
                                <span className="text-xs text-gray-500">Confirmées: {stats.audiencesConfirmed}</span>
                            </div>
                        </div>

                        {/* Statistiques rapides */}
                        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-200">
                            <div className="text-center">
                                <div className="text-2xl font-bold text-blue-600">{stats.visitorsPresent}</div>
                                <div className="text-xs text-gray-500 mt-1">Visiteurs Présents</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-purple-600">{stats.audiencesConfirmed}</div>
                                <div className="text-xs text-gray-500 mt-1">Audiences Confirmées</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-blue-600">{stats.audiencesCheckedIn}</div>
                                <div className="text-xs text-gray-500 mt-1">Audiences Reçues</div>
                            </div>
                        </div>

                        {/* Légende */}
                        <div className="pt-4 border-t border-gray-200">
                            <p className="text-xs text-gray-500 text-center">
                                <i className="fas fa-info-circle mr-1"></i>
                                Données mises à jour en temps réel
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardHome;
