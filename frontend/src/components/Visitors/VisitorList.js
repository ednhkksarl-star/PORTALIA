import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import VisitorForm from './VisitorForm';
import VisitorDetail from './VisitorDetail';
import VisitorProtocolForm from './VisitorProtocolForm';
import VisitorHistory from './VisitorHistory';
import { isProtocolRole, isAdminRoleSync, fetchRoles, canSeeAllData, belongsToUser, belongsToUserMineOnly, isChefProtocoleRole } from '../../services/roleService';

const VisitorList = ({ profile, supabaseClient }) => {
    const [visitors, setVisitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [selectedVisitor, setSelectedVisitor] = useState(null);
    const [filter, setFilter] = useState('');
    const [checkoutModal, setCheckoutModal] = useState({ show: false, visitor: null, time: '' });
    const [showProtocolForm, setShowProtocolForm] = useState(false);
    const [protocolVisitor, setProtocolVisitor] = useState(null);
    const [dateFilter, setDateFilter] = useState('all'); // today, all - Par défaut "Tous" pour tous les utilisateurs
    const [visitorScope, setVisitorScope] = useState('all'); // 'all' | 'mine' - Pour restreindre à "Mes visiteurs"
    const [rolesCache, setRolesCache] = useState([]);
    const [isProtocol, setIsProtocol] = useState(false);
    const [isChefProtocole, setIsChefProtocole] = useState(false);
    const [activeTab, setActiveTab] = useState('list'); // 'list' ou 'history'
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(5);

    const fetchVisitors = async () => {
        try {
            setLoading(true);
            let query = (supabaseClient || supabase)
                .from('visitors')
                .select(`
                    *,
                    audience_request:audience_requests(
                        id, 
                        verification_code, 
                        status,
                        whatsapp_message_sent,
                        whatsapp_sent_at
                    )
                `);

            // Trier par date de création décroissante (plus récent en premier)
            query = query.order('created_at', { ascending: false, nullsLast: true })
                .order('scheduled_date', { ascending: true, nullsLast: true })
                .order('scheduled_time', { ascending: true, nullsLast: true });

            let { data, error } = await query;

            if (error) {
                console.error('Error fetching visitors:', error);
                throw error;
            }

            console.log('All visitors fetched:', data?.length || 0);

            // Filtrer par hôte si ce n'est pas un utilisateur avec vue globale
            const canSeeAll = canSeeAllData(profile, rolesCache);
            if (!canSeeAll && profile && data) {
                data = data.filter(visitor => belongsToUser(visitor, profile, rolesCache));
                console.log('Visitors filtered by host:', data?.length || 0);
            }
            // Option "Mes visiteurs uniquement" : uniquement ceux dont l'utilisateur est le host (host_id)
            if (visitorScope === 'mine' && profile && data) {
                data = data.filter(visitor => belongsToUserMineOnly(visitor, profile));
            }

            // Filtrer en JavaScript selon le filtre de date
            if (dateFilter === 'today' && data) {
                const today = new Date().toISOString().split('T')[0];
                const todayStart = `${today}T00:00:00`;
                const todayEnd = `${today}T23:59:59`;

                data = data.filter(v => {
                    const createdToday = v.created_at && v.created_at >= todayStart && v.created_at <= todayEnd;
                    const scheduledToday = v.scheduled_date === today;
                    // Inclure tous les visiteurs présents (même créés hier)
                    const presentToday = v.status === 'present';
                    const result = createdToday || scheduledToday || presentToday;
                    if (result) {
                        console.log('Visitor included in today filter:', v.full_name, {
                            createdToday,
                            scheduledToday,
                            presentToday,
                            status: v.status,
                            created_at: v.created_at,
                            scheduled_date: v.scheduled_date
                        });
                    }
                    return result;
                });
            }

            console.log('Visitors loaded after filter:', data?.length || 0, 'visitors');
            setVisitors(data || []);
        } catch (error) {
            console.error('Error fetching visitors:', error);
            setVisitors([]); // S'assurer que la liste est vide en cas d'erreur
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Charger les rôles
        fetchRoles().then(setRolesCache).catch(console.error);
    }, []);

    useEffect(() => {
        // Charger les visiteurs quand dateFilter ou rolesCache change
        // Attendre que rolesCache soit chargé pour un filtrage correct
        if (rolesCache.length > 0 || !profile) {
            fetchVisitors();
            setCurrentPage(1); // Reset pagination quand le filtre change
        }
    }, [dateFilter, visitorScope, rolesCache, profile]);

    useEffect(() => {
        // Vérifier si l'utilisateur est chef de protocole
        if (profile?.role && rolesCache.length > 0) {
            setIsChefProtocole(isChefProtocoleRole(profile.role, rolesCache));
        }
    }, [profile?.role, rolesCache]);

    useEffect(() => {
        // Vérifier si l'utilisateur est un agent de protocole
        if (profile?.role && rolesCache.length > 0) {
            const role = rolesCache.find(r => r.code === profile.role);
            setIsProtocol(role ? (role.code.includes('protocole') || role.code.includes('accueil')) : false);
        }
    }, [profile?.role, rolesCache]);

    const getCurrentTime = () => {
        const now = new Date();
        return now.toTimeString().slice(0, 5);
    };

    const openCheckoutModal = (visitor) => {
        setCheckoutModal({
            show: true,
            visitor: visitor,
            time: getCurrentTime()
        });
    };

    const handleCheckOut = async () => {
        try {
            const today = new Date();
            const [hours, minutes] = checkoutModal.time.split(':');
            today.setHours(parseInt(hours), parseInt(minutes), 0, 0);

            const { error } = await (supabaseClient || supabase)
                .from('visitors')
                .update({
                    status: 'departed',
                    check_out_time: today.toISOString()
                })
                .eq('id', checkoutModal.visitor.id);

            if (error) throw error;

            setCheckoutModal({ show: false, visitor: null, time: '' });
            fetchVisitors();
        } catch (error) {
            console.error('Error updating visitor status:', error);
        }
    };

    // isProtocol est maintenant géré par useEffect

    // Filtrer les visiteurs du jour pour le protocole
    const todayVisitors = dateFilter === 'today'
        ? visitors.filter(v => {
            const today = new Date().toISOString().split('T')[0];
            return v.scheduled_date === today || (!v.scheduled_date && v.created_at?.split('T')[0] === today);
        })
        : visitors;

    const openProtocolForm = (visitor) => {
        setProtocolVisitor(visitor);
        setShowProtocolForm(true);
    };

    // Filtrer les visiteurs selon le filtre de recherche
    const filteredVisitors = (dateFilter === 'today' ? todayVisitors : visitors).filter(v =>
        v.full_name.toLowerCase().includes(filter.toLowerCase()) ||
        v.company?.toLowerCase().includes(filter.toLowerCase())
    );

    // Pagination
    const totalPages = Math.ceil(filteredVisitors.length / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentVisitors = filteredVisitors.slice(indexOfFirstItem, indexOfLastItem);

    return (
        <div className="p-2 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 gap-3 sm:gap-0">
                <div>
                    <h1 className="text-lg sm:text-2xl font-bold text-gray-800">Gestion des Visiteurs</h1>
                    {isProtocol && (
                        <p className="text-xs sm:text-sm text-gray-600 mt-1">
                            <i className="fas fa-info-circle mr-1"></i>
                            Les visiteurs des audiences validées apparaissent automatiquement ici
                        </p>
                    )}
                </div>
                {activeTab === 'list' && (
                    <div className="flex flex-wrap gap-2 sm:gap-3">
                        {/* Filtre date - disponible pour tous les utilisateurs */}
                        <select
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            className="px-2 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg flex-1 sm:flex-none"
                        >
                            <option value="today">Aujourd'hui</option>
                            <option value="all">Tous</option>
                        </select>
                        {/* Filtre "Mes visiteurs" - visible pour les rôles avec vue globale (ex. DirCab) */}
                        {canSeeAllData(profile, rolesCache) && (
                            <select
                                value={visitorScope}
                                onChange={(e) => setVisitorScope(e.target.value)}
                                className="px-2 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg flex-1 sm:flex-none"
                            >
                                <option value="all">Tous les visiteurs</option>
                                <option value="mine">Mes visiteurs uniquement</option>
                            </select>
                        )}
                        <button
                            onClick={() => setShowForm(true)}
                            className="bg-primary text-white px-3 py-2 sm:px-4 sm:py-2 text-sm sm:text-base rounded-lg hover:bg-primary-dark transition-colors whitespace-nowrap flex items-center justify-center"
                        >
                            <i className="fas fa-plus mr-1 sm:mr-2"></i>
                            <span className="hidden sm:inline">Nouveau Visiteur</span>
                            <span className="sm:hidden">Nouveau</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Onglets (visible uniquement pour le chef de protocole) */}
            {isChefProtocole && (
                <div className="mb-6 border-b border-gray-200">
                    <div className="flex gap-2">
                        <button
                            onClick={() => setActiveTab('list')}
                            className={`px-4 py-2 font-medium transition-colors ${
                                activeTab === 'list'
                                    ? 'border-b-2 border-primary text-primary'
                                    : 'text-gray-600 hover:text-gray-800'
                            }`}
                        >
                            <i className="fas fa-list mr-2"></i>
                            Liste
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`px-4 py-2 font-medium transition-colors ${
                                activeTab === 'history'
                                    ? 'border-b-2 border-primary text-primary'
                                    : 'text-gray-600 hover:text-gray-800'
                            }`}
                        >
                            <i className="fas fa-history mr-2"></i>
                            Historique Complet
                        </button>
                    </div>
                </div>
            )}

            {/* Contenu selon l'onglet actif */}
            {activeTab === 'history' && isChefProtocole ? (
                <VisitorHistory profile={profile} supabaseClient={supabaseClient} />
            ) : (
                <>

            {/* Modal d'enregistrement */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <VisitorForm onClose={() => { setShowForm(false); fetchVisitors(); }} />
                    </div>
                </div>
            )}

            {/* Modal de sortie */}
            {checkoutModal.show && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                            <i className="fas fa-sign-out-alt mr-2 text-red-500"></i>
                            Enregistrer la sortie
                        </h3>

                        <div className="mb-4">
                            <p className="text-sm text-gray-600 mb-2">
                                <strong>Visiteur :</strong> {checkoutModal.visitor?.full_name}
                            </p>
                            <p className="text-sm text-gray-600 mb-4">
                                <strong>Société :</strong> {checkoutModal.visitor?.company || '-'}
                            </p>

                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                <i className="fas fa-clock mr-1 text-primary"></i>
                                Heure de départ *
                            </label>
                            <input
                                type="time"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={checkoutModal.time}
                                onChange={(e) => setCheckoutModal({ ...checkoutModal, time: e.target.value })}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Heure actuelle pré-remplie, modifiable si nécessaire
                            </p>
                        </div>

                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setCheckoutModal({ show: false, visitor: null, time: '' })}
                                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                            >
                                Annuler
                            </button>
                            <button
                                onClick={handleCheckOut}
                                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                            >
                                <i className="fas fa-check mr-1"></i>
                                Confirmer la sortie
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-md p-3 sm:p-4 mb-4 sm:mb-6">
                <div className="relative">
                    <i className="fas fa-search absolute left-3 top-3 text-gray-400"></i>
                    <input
                        type="text"
                        placeholder="Rechercher par nom ou société..."
                        className="w-full pl-10 pr-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        value={filter}
                        onChange={(e) => {
                            setFilter(e.target.value);
                            setCurrentPage(1); // Reset pagination quand la recherche change
                        }}
                    />
                </div>
            </div>

            {/* Version Desktop - Table */}
            <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600">Nom Complet</th>
                                <th className="p-4 font-semibold text-gray-600">Société</th>
                                <th className="p-4 font-semibold text-gray-600">Hôte</th>
                                <th className="p-4 font-semibold text-gray-600">Motif</th>
                                <th className="p-4 font-semibold text-gray-600">Statut</th>
                                <th className="p-4 font-semibold text-gray-600">Heure Arrivée</th>
                                <th className="p-4 font-semibold text-gray-600">Heure Départ</th>
                                <th className="p-4 font-semibold text-gray-600">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="8" className="p-8 text-center text-gray-500">Chargement...</td>
                                </tr>
                            ) : filteredVisitors.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="p-8 text-center text-gray-500">Aucun visiteur trouvé.</td>
                                </tr>
                            ) : (
                                currentVisitors.map((visitor) => {
                                    // Vérifier si le message WhatsApp n'a pas encore été envoyé
                                    const needsWhatsApp = visitor.audience_request_id && 
                                        visitor.audience_request && 
                                        (!visitor.audience_request.whatsapp_message_sent || !visitor.audience_request.whatsapp_sent_at);
                                    
                                    return (
                                    <tr key={visitor.id} className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="p-4 font-medium text-gray-800">
                                            <div className="flex items-center gap-2">
                                                {visitor.full_name}
                                                {visitor.audience_request_id && (
                                                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full flex items-center gap-1" title="Créé depuis une audience">
                                                        <i className="fas fa-handshake text-xs"></i>
                                                        Audience
                                                    </span>
                                                )}
                                                {needsWhatsApp && (
                                                    <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded-full flex items-center gap-1 animate-pulse" title="Message WhatsApp en attente d'envoi">
                                                        <i className="fab fa-whatsapp text-xs"></i>
                                                        WhatsApp en attente
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-4 text-gray-600">{visitor.company || '-'}</td>
                                        <td className="p-4 text-gray-600">{visitor.host_name}</td>
                                        <td className="p-4 text-gray-600">
                                            <div className="flex items-center gap-2">
                                                {visitor.purpose}
                                                {visitor.scheduled_date && (
                                                    <span className="text-xs text-gray-400" title={`Programmé le ${new Date(visitor.scheduled_date).toLocaleDateString('fr-FR')} à ${visitor.scheduled_time || ''}`}>
                                                        <i className="fas fa-calendar-alt"></i>
                                                    </span>
                                                )}
                                            </div>
                                        </td>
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
                                            {visitor.check_in_time ? new Date(visitor.check_in_time).toLocaleTimeString('fr-FR', {
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            }) : (visitor.audience_request_id ? 'Jour J' : '-')}
                                        </td>
                                        <td className="p-4 text-gray-600">
                                            {visitor.check_out_time ? new Date(visitor.check_out_time).toLocaleTimeString('fr-FR', {
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            }) : (visitor.audience_request_id ? 'Jour J' : '-')}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex space-x-2">
                                                {isProtocol && visitor.audience_request_id && (
                                                    <button
                                                        onClick={() => openProtocolForm(visitor)}
                                                        className="text-primary hover:text-primary-dark"
                                                        title="Remplir informations protocole"
                                                    >
                                                        <i className="fas fa-clipboard-check"></i>
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => setSelectedVisitor(visitor)}
                                                    className="text-blue-500 hover:text-blue-700"
                                                    title="Voir détails"
                                                >
                                                    <i className="fas fa-eye"></i>
                                                </button>
                                                {visitor.status === 'present' && (
                                                    <button
                                                        onClick={() => openCheckoutModal(visitor)}
                                                        className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                                                    >
                                                        <i className="fas fa-sign-out-alt mr-1"></i>
                                                        Sortie
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Version Mobile - Cartes */}
            <div className="md:hidden space-y-4">
                {loading ? (
                    <div className="bg-white rounded-xl shadow-md p-8 text-center text-gray-500">
                        <i className="fas fa-spinner fa-spin text-2xl mb-2"></i>
                        <p>Chargement...</p>
                    </div>
                ) : filteredVisitors.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-md p-8 text-center text-gray-500">
                        <i className="fas fa-users text-2xl mb-2"></i>
                        <p>Aucun visiteur trouvé.</p>
                    </div>
                ) : (
                    currentVisitors.map((visitor) => {
                        // Vérifier si le message WhatsApp n'a pas encore été envoyé
                        const needsWhatsApp = visitor.audience_request_id && 
                            visitor.audience_request && 
                            (!visitor.audience_request.whatsapp_message_sent || !visitor.audience_request.whatsapp_sent_at);
                        
                        return (
                        <div key={visitor.id} className="bg-white rounded-xl shadow-md p-4">
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                        <h3 className="font-semibold text-gray-800 text-lg">{visitor.full_name}</h3>
                                        {visitor.audience_request_id && (
                                            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full flex items-center gap-1" title="Créé depuis une audience">
                                                <i className="fas fa-handshake text-xs"></i>
                                                Audience
                                            </span>
                                        )}
                                        {needsWhatsApp && (
                                            <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded-full flex items-center gap-1 animate-pulse" title="Message WhatsApp en attente d'envoi">
                                                <i className="fab fa-whatsapp text-xs"></i>
                                                WhatsApp en attente
                                            </span>
                                        )}
                                    </div>
                                    {visitor.company && (
                                        <p className="text-sm text-gray-600 mb-1">
                                            <i className="fas fa-building mr-1"></i>
                                            {visitor.company}
                                        </p>
                                    )}
                                    {visitor.scheduled_date && (
                                        <p className="text-xs text-gray-500 mb-1">
                                            <i className="fas fa-calendar-alt mr-1"></i>
                                            Programmé le {new Date(visitor.scheduled_date).toLocaleDateString('fr-FR')} {visitor.scheduled_time && `à ${visitor.scheduled_time}`}
                                        </p>
                                    )}
                                </div>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ml-2 ${visitor.status === 'present' ? 'bg-green-100 text-green-800' :
                                    visitor.status === 'departed' ? 'bg-gray-100 text-gray-800' :
                                        'bg-yellow-100 text-yellow-800'
                                    }`}>
                                    {visitor.status === 'present' ? 'Présent' :
                                        visitor.status === 'departed' ? 'Parti' : 'Attendu'}
                                </span>
                            </div>

                            <div className="space-y-2 text-sm mb-3">
                                <div className="flex items-center text-gray-600">
                                    <i className="fas fa-user-tie w-5 mr-2"></i>
                                    <span className="font-medium">Hôte:</span>
                                    <span className="ml-2">{visitor.host_name}</span>
                                </div>
                                <div className="flex items-center text-gray-600">
                                    <i className="fas fa-info-circle w-5 mr-2"></i>
                                    <span className="font-medium">Motif:</span>
                                    <span className="ml-2">{visitor.purpose}</span>
                                </div>
                                {visitor.check_in_time && (
                                    <div className="flex items-center text-gray-600">
                                        <i className="fas fa-sign-in-alt w-5 mr-2 text-green-600"></i>
                                        <span className="font-medium">Arrivée:</span>
                                        <span className="ml-2">
                                            {new Date(visitor.check_in_time).toLocaleTimeString('fr-FR', {
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </span>
                                    </div>
                                )}
                                {visitor.check_out_time && (
                                    <div className="flex items-center text-gray-600">
                                        <i className="fas fa-sign-out-alt w-5 mr-2 text-red-600"></i>
                                        <span className="font-medium">Départ:</span>
                                        <span className="ml-2">
                                            {new Date(visitor.check_out_time).toLocaleTimeString('fr-FR', {
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-2 pt-3 border-t border-gray-200">
                                {isProtocol && visitor.audience_request_id && (
                                    <button
                                        onClick={() => openProtocolForm(visitor)}
                                        className="flex-1 px-3 py-2 bg-primary text-white text-sm rounded hover:bg-primary-dark"
                                        title="Remplir informations protocole"
                                    >
                                        <i className="fas fa-clipboard-check mr-1"></i>
                                        Protocole
                                    </button>
                                )}
                                <button
                                    onClick={() => setSelectedVisitor(visitor)}
                                    className="flex-1 px-3 py-2 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
                                    title="Voir détails"
                                >
                                    <i className="fas fa-eye mr-1"></i>
                                    Détails
                                </button>
                                {visitor.status === 'present' && (
                                    <button
                                        onClick={() => openCheckoutModal(visitor)}
                                        className="flex-1 px-3 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                                    >
                                        <i className="fas fa-sign-out-alt mr-1"></i>
                                        Sortie
                                    </button>
                                )}
                            </div>
                        </div>
                        );
                    })
                )}
            </div>

            {/* Modal de détails */}
            {selectedVisitor && (
                <VisitorDetail
                    visitor={selectedVisitor}
                    profile={profile}
                    onClose={() => setSelectedVisitor(null)}
                    onUpdate={async () => {
                        // Rafraîchir la liste des visiteurs
                        await fetchVisitors();
                        // Rafraîchir aussi le visiteur sélectionné pour voir les changements immédiatement
                        const { data: updatedVisitor } = await supabase
                            .from('visitors')
                            .select('*')
                            .eq('id', selectedVisitor.id)
                            .single();
                        if (updatedVisitor) {
                            setSelectedVisitor(updatedVisitor);
                        }
                    }}
                />
            )}

                    {/* Pagination */}
                    {filteredVisitors.length > itemsPerPage && (
                        <div className="mt-6 flex items-center justify-center gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <i className="fas fa-chevron-left"></i> Précédent
                            </button>
                            <span className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium">
                                Page {currentPage} sur {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={currentPage >= totalPages}
                                className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Suivant <i className="fas fa-chevron-right"></i>
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* Modal formulaire protocole */}
            {showProtocolForm && protocolVisitor && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <VisitorProtocolForm
                            visitor={protocolVisitor}
                            onClose={() => {
                                setShowProtocolForm(false);
                                setProtocolVisitor(null);
                                fetchVisitors();
                            }}
                            onUpdate={fetchVisitors}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default VisitorList;
