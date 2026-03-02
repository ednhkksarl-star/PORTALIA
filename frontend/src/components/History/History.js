import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { isAdminRoleSync, isChefProtocoleRole, isAssistantVPMRole, fetchRoles, canSeeAllData, belongsToUser, audienceBelongsToUser } from '../../services/roleService';
import VisitorDetail from '../Visitors/VisitorDetail';

const History = ({ profile }) => {
    const [activeTab, setActiveTab] = useState('visitors'); // 'visitors' ou 'audiences'
    const [visitors, setVisitors] = useState([]);
    const [audiences, setAudiences] = useState([]);
    const [loading, setLoading] = useState(false);
    const [rolesCache, setRolesCache] = useState([]);
    const [hasAccess, setHasAccess] = useState(false);

    // Filtres de date
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [maxYearsBack, setMaxYearsBack] = useState(5); // Maximum 5 ans en arrière

    // Filtres supplémentaires
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedVisitor, setSelectedVisitor] = useState(null);
    const [showVisitorDetail, setShowVisitorDetail] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(5);

    useEffect(() => {
        // Charger les rôles et vérifier les permissions
        const checkAccess = async () => {
            try {
                const roles = await fetchRoles();
                setRolesCache(roles);

                const isAdmin = isAdminRoleSync(profile?.role, roles);
                const isChefProtocole = isChefProtocoleRole(profile?.role, roles);
                const isAssistantVPM = isAssistantVPMRole(profile?.role, roles, profile);

                setHasAccess(isAdmin || isChefProtocole || isAssistantVPM);
            } catch (error) {
                console.error('Error checking access:', error);
                setHasAccess(false);
            }
        };

        checkAccess();
    }, [profile]);

    useEffect(() => {
        if (hasAccess) {
            // Initialiser les dates par défaut (5 ans en arrière jusqu'à aujourd'hui)
            const today = new Date();
            const fiveYearsAgo = new Date();
            fiveYearsAgo.setFullYear(today.getFullYear() - maxYearsBack);

            setDateTo(today.toISOString().split('T')[0]);
            setDateFrom(fiveYearsAgo.toISOString().split('T')[0]);
        }
    }, [hasAccess, maxYearsBack]);

    useEffect(() => {
        if (hasAccess && dateFrom && dateTo) {
            fetchData();
        }
    }, [activeTab, dateFrom, dateTo, statusFilter, hasAccess]);

    const fetchData = async () => {
        try {
            setLoading(true);

            if (activeTab === 'visitors') {
                await fetchVisitors();
            } else {
                await fetchAudiences();
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchVisitors = async () => {
        try {
            // Vérifier si l'utilisateur peut voir toutes les données
            const canSeeAll = canSeeAllData(profile, rolesCache);

            let query = supabase
                .from('visitors')
                .select(`
                    *,
                    audience_request:audience_requests(id, verification_code, status)
                `)
                .gte('created_at', `${dateFrom}T00:00:00`)
                .lte('created_at', `${dateTo}T23:59:59`)
                .order('created_at', { ascending: false });

            if (statusFilter !== 'all') {
                query = query.eq('status', statusFilter);
            }

            const { data, error } = await query;

            if (error) throw error;

            // Filtrer par hôte si ce n'est pas un admin
            let filteredData = data || [];
            if (!canSeeAll && profile) {
                filteredData = filteredData.filter(visitor => belongsToUser(visitor, profile, rolesCache));
            }

            setVisitors(filteredData);
        } catch (error) {
            console.error('Error fetching visitors:', error);
            setVisitors([]);
        }
    };

    const fetchAudiences = async () => {
        try {
            // Vérifier si l'utilisateur peut voir toutes les données
            const canSeeAll = canSeeAllData(profile, rolesCache);

            let query = supabase
                .from('audience_requests')
                .select('*')
                .gte('created_at', `${dateFrom}T00:00:00`)
                .lte('created_at', `${dateTo}T23:59:59`)
                .order('created_at', { ascending: false });

            // Filtrer par host_id si ce n'est pas un admin
            if (!canSeeAll && profile?.id) {
                query = query.eq('host_id', profile.id);
            }

            if (statusFilter !== 'all') {
                query = query.eq('status', statusFilter);
            }

            const { data, error } = await query;

            if (error) throw error;

            // Double vérification côté client (sécurité)
            let filteredData = data || [];
            if (!canSeeAll && profile) {
                filteredData = filteredData.filter(audience => audienceBelongsToUser(audience, profile, rolesCache));
            }

            setAudiences(filteredData);
        } catch (error) {
            console.error('Error fetching audiences:', error);
            setAudiences([]);
        }
    };

    const handleDateRangeChange = (years) => {
        const today = new Date();
        const pastDate = new Date();
        pastDate.setFullYear(today.getFullYear() - years);

        setDateFrom(pastDate.toISOString().split('T')[0]);
        setDateTo(today.toISOString().split('T')[0]);
        setMaxYearsBack(years);
    };

    // Filtrer les résultats par terme de recherche
    const filteredVisitors = visitors.filter(v =>
        v.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.host_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredAudiences = audiences.filter(a =>
        a.requester_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.service_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.subject?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentVisitors = filteredVisitors.slice(indexOfFirstItem, indexOfLastItem);
    const currentAudiences = filteredAudiences.slice(indexOfFirstItem, indexOfLastItem);
    const totalPagesVisitors = Math.ceil(filteredVisitors.length / itemsPerPage);
    const totalPagesAudiences = Math.ceil(filteredAudiences.length / itemsPerPage);

    if (!hasAccess) {
        return (
            <div className="p-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                    <i className="fas fa-lock text-4xl text-red-500 mb-4"></i>
                    <h2 className="text-xl font-bold text-red-800 mb-2">Accès Restreint</h2>
                    <p className="text-red-600">
                        Vous n'avez pas les permissions nécessaires pour accéder à l'historique.
                        Seuls les administrateurs nationaux, le chef de protocole et l'assistant VPM peuvent consulter l'historique.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-800 mb-2">Historique</h1>
                <p className="text-sm text-gray-600">
                    Consultation de l'historique des visiteurs et audiences (jusqu'à {maxYearsBack} ans en arrière)
                </p>
            </div>

            {/* Onglets */}
            <div className="bg-white rounded-xl shadow-md p-4 mb-6">
                <div className="flex space-x-4 border-b border-gray-200">
                    <button
                        onClick={() => {
                            setActiveTab('visitors');
                            setCurrentPage(1);
                        }}
                        className={`px-4 py-2 font-medium transition-colors ${activeTab === 'visitors'
                                ? 'border-b-2 border-primary text-primary'
                                : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        <i className="fas fa-user-clock mr-2"></i>
                        Visiteurs ({filteredVisitors.length})
                    </button>
                    <button
                        onClick={() => {
                            setActiveTab('audiences');
                            setCurrentPage(1);
                        }}
                        className={`px-4 py-2 font-medium transition-colors ${activeTab === 'audiences'
                                ? 'border-b-2 border-primary text-primary'
                                : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        <i className="fas fa-handshake mr-2"></i>
                        Audiences ({filteredAudiences.length})
                    </button>
                </div>
            </div>

            {/* Filtres */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    <i className="fas fa-filter mr-2 text-primary"></i>
                    Filtres
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    {/* Sélection rapide de période */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Période rapide
                        </label>
                        <select
                            value={maxYearsBack}
                            onChange={(e) => handleDateRangeChange(parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        >
                            <option value="1">1 an</option>
                            <option value="2">2 ans</option>
                            <option value="3">3 ans</option>
                            <option value="5">5 ans</option>
                        </select>
                    </div>

                    {/* Date de début */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de début
                        </label>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => {
                                setDateFrom(e.target.value);
                                setCurrentPage(1);
                            }}
                            max={dateTo}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                    </div>

                    {/* Date de fin */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de fin
                        </label>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => {
                                setDateTo(e.target.value);
                                setCurrentPage(1);
                            }}
                            min={dateFrom}
                            max={new Date().toISOString().split('T')[0]}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        />
                    </div>

                    {/* Filtre par statut */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Statut
                        </label>
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                        >
                            <option value="all">Tous</option>
                            {activeTab === 'visitors' ? (
                                <>
                                    <option value="expected">Attendu</option>
                                    <option value="present">Présent</option>
                                    <option value="departed">Parti</option>
                                </>
                            ) : (
                                <>
                                    <option value="pending">En attente</option>
                                    <option value="confirmed">Confirmée</option>
                                    <option value="checked_in">Reçue</option>
                                    <option value="completed">Terminée</option>
                                    <option value="declined">Refusée</option>
                                </>
                            )}
                        </select>
                    </div>
                </div>

                {/* Recherche */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Recherche
                    </label>
                    <input
                        type="text"
                        placeholder={
                            activeTab === 'visitors'
                                ? 'Rechercher par nom, société ou hôte...'
                                : 'Rechercher par nom, service ou objet...'
                        }
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
                    />
                </div>
            </div>

            {/* Résultats */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden overflow-x-auto">
                {loading ? (
                    <div className="p-12 text-center">
                        <i className="fas fa-spinner fa-spin text-4xl text-primary mb-4"></i>
                        <p className="text-gray-600">Chargement des données...</p>
                    </div>
                ) : activeTab === 'visitors' ? (
                    <>
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="p-4 font-semibold text-gray-600">Date</th>
                                    <th className="p-4 font-semibold text-gray-600">Nom Complet</th>
                                    <th className="p-4 font-semibold text-gray-600">Société</th>
                                    <th className="p-4 font-semibold text-gray-600">Hôte</th>
                                    <th className="p-4 font-semibold text-gray-600">Statut</th>
                                    <th className="p-4 font-semibold text-gray-600">Heure Arrivée</th>
                                    <th className="p-4 font-semibold text-gray-600">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentVisitors.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="p-8 text-center text-gray-500">
                                            Aucun visiteur trouvé pour la période sélectionnée.
                                        </td>
                                    </tr>
                                ) : (
                                    currentVisitors.map((visitor) => (
                                        <tr key={visitor.id} className="border-t border-gray-100 hover:bg-gray-50">
                                            <td className="p-4 text-gray-600">
                                                {new Date(visitor.created_at).toLocaleDateString('fr-FR')}
                                            </td>
                                            <td className="p-4 font-medium text-gray-800">{visitor.full_name}</td>
                                            <td className="p-4 text-gray-600">{visitor.company || '-'}</td>
                                            <td className="p-4 text-gray-600">{visitor.host_name || '-'}</td>
                                            <td className="p-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${visitor.status === 'present' ? 'bg-green-100 text-green-800' :
                                                        visitor.status === 'departed' ? 'bg-gray-100 text-gray-800' :
                                                            'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {visitor.status === 'present' ? 'Présent' :
                                                        visitor.status === 'departed' ? 'Parti' : 'Attendu'}
                                                </span>
                                            </td>
                                            <td className="p-4 text-gray-600">
                                                {visitor.check_in_time
                                                    ? new Date(visitor.check_in_time).toLocaleTimeString('fr-FR', {
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })
                                                    : '-'}
                                            </td>
                                            <td className="p-4">
                                                <button
                                                    onClick={() => {
                                                        setSelectedVisitor(visitor);
                                                        setShowVisitorDetail(true);
                                                    }}
                                                    className="text-blue-500 hover:text-blue-700"
                                                    title="Voir détails"
                                                >
                                                    <i className="fas fa-eye"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {/* Pagination */}
                        {totalPagesVisitors > 1 && (
                            <div className="p-4 border-t border-gray-200 flex justify-between items-center">
                                <p className="text-sm text-gray-600">
                                    Page {currentPage} sur {totalPagesVisitors} ({filteredVisitors.length} résultat(s))
                                </p>
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                        className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                    >
                                        Précédent
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(totalPagesVisitors, prev + 1))}
                                        disabled={currentPage === totalPagesVisitors}
                                        className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                    >
                                        Suivant
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="p-4 font-semibold text-gray-600">Date</th>
                                    <th className="p-4 font-semibold text-gray-600">Demandeur</th>
                                    <th className="p-4 font-semibold text-gray-600">Service</th>
                                    <th className="p-4 font-semibold text-gray-600">Objet</th>
                                    <th className="p-4 font-semibold text-gray-600">Statut</th>
                                    <th className="p-4 font-semibold text-gray-600">Date Programmée</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentAudiences.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="p-8 text-center text-gray-500">
                                            Aucune audience trouvée pour la période sélectionnée.
                                        </td>
                                    </tr>
                                ) : (
                                    currentAudiences.map((audience) => (
                                        <tr key={audience.id} className="border-t border-gray-100 hover:bg-gray-50">
                                            <td className="p-4 text-gray-600">
                                                {new Date(audience.created_at).toLocaleDateString('fr-FR')}
                                            </td>
                                            <td className="p-4 font-medium text-gray-800">{audience.requester_name}</td>
                                            <td className="p-4 text-gray-600">{audience.service_name || '-'}</td>
                                            <td className="p-4 text-gray-600">{audience.subject || '-'}</td>
                                            <td className="p-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${audience.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                                                        audience.status === 'checked_in' ? 'bg-blue-100 text-blue-800' :
                                                            audience.status === 'completed' ? 'bg-purple-100 text-purple-800' :
                                                                audience.status === 'declined' ? 'bg-red-100 text-red-800' :
                                                                    'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {audience.status === 'pending' ? 'En attente' :
                                                        audience.status === 'confirmed' ? 'Confirmée' :
                                                            audience.status === 'checked_in' ? 'Reçue' :
                                                                audience.status === 'completed' ? 'Terminée' :
                                                                    audience.status === 'declined' ? 'Refusée' : audience.status}
                                                </span>
                                            </td>
                                            <td className="p-4 text-gray-600">
                                                {audience.scheduled_date
                                                    ? new Date(audience.scheduled_date).toLocaleDateString('fr-FR')
                                                    : '-'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {/* Pagination */}
                        {totalPagesAudiences > 1 && (
                            <div className="p-4 border-t border-gray-200 flex justify-between items-center">
                                <p className="text-sm text-gray-600">
                                    Page {currentPage} sur {totalPagesAudiences} ({filteredAudiences.length} résultat(s))
                                </p>
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                        className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                    >
                                        Précédent
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(totalPagesAudiences, prev + 1))}
                                        disabled={currentPage === totalPagesAudiences}
                                        className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                    >
                                        Suivant
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Modal détails visiteur */}
            {showVisitorDetail && selectedVisitor && (
                <VisitorDetail
                    visitor={selectedVisitor}
                    profile={profile}
                    onClose={() => {
                        setShowVisitorDetail(false);
                        setSelectedVisitor(null);
                    }}
                    onUpdate={() => {
                        fetchVisitors();
                        setShowVisitorDetail(false);
                        setSelectedVisitor(null);
                    }}
                />
            )}
        </div>
    );
};

export default History;

