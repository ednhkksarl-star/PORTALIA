import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const DashboardHome = () => {
    const [stats, setStats] = useState({
        visitorsToday: 0,
        visitorsPresent: 0,
        mailIncoming: 0,
        mailOutgoing: 0,
    });
    const [recentActivities, setRecentActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activitiesLoading, setActivitiesLoading] = useState(true);

    useEffect(() => {
        fetchStats();
        fetchRecentActivities();
    }, []);

    const fetchStats = async () => {
        try {
            setLoading(true);
            const today = new Date().toISOString().split('T')[0];

            // Visitors Today
            const { count: visitorsToday } = await supabase
                .from('visitors')
                .select('*', { count: 'exact', head: true })
                .gte('created_at', `${today}T00:00:00`)
                .lte('created_at', `${today}T23:59:59`);

            // Visitors Present
            const { count: visitorsPresent } = await supabase
                .from('visitors')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'present');

            // Mail Incoming Today (or Total pending, depending on requirement. Let's do Today for now as per "KPIs visiteurs (jour...) et courriers")
            // Actually user said "KPIs visiteurs (jour, présents) et courriers (entrants/sortants)".
            // Let's fetch total pending or today's count. Let's do Today's count for activity.
            const { count: mailIncoming } = await supabase
                .from('mail_entries')
                .select('*', { count: 'exact', head: true })
                .eq('type', 'incoming')
                .gte('created_at', `${today}T00:00:00`);

            const { count: mailOutgoing } = await supabase
                .from('mail_entries')
                .select('*', { count: 'exact', head: true })
                .eq('type', 'outgoing')
                .gte('created_at', `${today}T00:00:00`);

            setStats({
                visitorsToday: visitorsToday || 0,
                visitorsPresent: visitorsPresent || 0,
                mailIncoming: mailIncoming || 0,
                mailOutgoing: mailOutgoing || 0,
            });
        } catch (error) {
            console.error('Error fetching stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchRecentActivities = async () => {
        try {
            setActivitiesLoading(true);
            
            // Récupérer les dernières activités (visiteurs, courriers, missions)
            const [visitorsData, mailData, missionsData] = await Promise.all([
                supabase
                    .from('visitors')
                    .select('id, full_name, status, created_at, host_name')
                    .order('created_at', { ascending: false })
                    .limit(5),
                supabase
                    .from('mail_entries')
                    .select('id, subject, type, status, reference_number, created_at')
                    .order('created_at', { ascending: false })
                    .limit(5),
                supabase
                    .from('missions')
                    .select('id, objective, status, created_at, agent:agent_id(full_name)')
                    .order('created_at', { ascending: false })
                    .limit(5),
            ]);

            const activities = [];

            // Traiter les visiteurs
            if (visitorsData.data) {
                visitorsData.data.forEach(visitor => {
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

            // Traiter les courriers
            if (mailData.data) {
                mailData.data.forEach(mail => {
                    activities.push({
                        id: mail.id,
                        type: 'mail',
                        title: `Courrier ${mail.type === 'incoming' ? 'Entrant' : 'Sortant'}: ${mail.reference_number}`,
                        description: mail.subject,
                        status: mail.status,
                        date: mail.created_at,
                        icon: mail.type === 'incoming' ? 'fa-inbox' : 'fa-paper-plane',
                        color: mail.type === 'incoming' ? 'text-orange-600' : 'text-purple-600',
                    });
                });
            }

            // Traiter les missions
            if (missionsData.data) {
                missionsData.data.forEach(mission => {
                    activities.push({
                        id: mission.id,
                        type: 'mission',
                        title: `Ordre de Mission: ${mission.objective.substring(0, 50)}${mission.objective.length > 50 ? '...' : ''}`,
                        description: `Agent: ${mission.agent?.full_name || 'N/A'}`,
                        status: mission.status,
                        date: mission.created_at,
                        icon: 'fa-briefcase',
                        color: 'text-teal-600',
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
        } else if (type === 'mail') {
            const statusLabels = {
                registered: 'Enregistré',
                assigned: 'Assigné',
                in_progress: 'En cours',
                processed: 'Traité',
                rejected: 'Rejeté',
                closed: 'Fermé',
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

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">Tableau de bord</h1>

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
                    title="Courriers Entrants (Jour)"
                    value={stats.mailIncoming}
                    icon="fa-inbox"
                    color="text-orange-600"
                    bgColor="bg-orange-100"
                />
                <StatCard
                    title="Courriers Sortants (Jour)"
                    value={stats.mailOutgoing}
                    icon="fa-paper-plane"
                    color="text-purple-600"
                    bgColor="bg-purple-100"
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
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                                                activity.status === 'present' || activity.status === 'processed' || activity.status === 'approved'
                                                    ? 'bg-green-100 text-green-700'
                                                    : activity.status === 'departed' || activity.status === 'rejected'
                                                    ? 'bg-red-100 text-red-700'
                                                    : 'bg-blue-100 text-blue-700'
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

                        {/* Graphique des courriers */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-gray-700">Courriers</span>
                                <span className="text-sm font-bold text-gray-800">
                                    {stats.mailIncoming + stats.mailOutgoing}
                                </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                                <div
                                    className="bg-gradient-to-r from-orange-500 to-purple-500 h-3 rounded-full transition-all"
                                    style={{
                                        width: `${(stats.mailIncoming + stats.mailOutgoing) > 0 ? Math.min(((stats.mailIncoming + stats.mailOutgoing) / 20) * 100, 100) : 0}%`,
                                    }}
                                ></div>
                            </div>
                            <div className="flex justify-between mt-1">
                                <span className="text-xs text-gray-500">
                                    Entrants: {stats.mailIncoming}
                                </span>
                                <span className="text-xs text-gray-500">
                                    Sortants: {stats.mailOutgoing}
                                </span>
                            </div>
                        </div>

                        {/* Statistiques rapides */}
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                            <div className="text-center">
                                <div className="text-2xl font-bold text-blue-600">{stats.visitorsPresent}</div>
                                <div className="text-xs text-gray-500 mt-1">Visiteurs Présents</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-green-600">
                                    {stats.mailIncoming + stats.mailOutgoing}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">Total Courriers</div>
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
