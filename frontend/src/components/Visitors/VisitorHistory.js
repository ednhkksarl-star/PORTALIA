import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { isChefProtocoleRole, fetchRoles } from '../../services/roleService';

/**
 * Composant pour afficher l'historique complet de tous les visiteurs
 * avec leurs pièces d'identité enregistrées
 * Visible uniquement pour le chef de protocole
 */
const VisitorHistory = ({ profile, supabaseClient }) => {
    const [visitors, setVisitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('');
    const [dateFilter, setDateFilter] = useState('all'); // all, today, week, month
    const [statusFilter, setStatusFilter] = useState('all'); // all, expected, present, departed
    const [expandedVisitors, setExpandedVisitors] = useState(new Set());
    const [identityDocuments, setIdentityDocuments] = useState({}); // { visitorId: [documents] }
    const [loadingDocuments, setLoadingDocuments] = useState({});
    const [rolesCache, setRolesCache] = useState([]);
    const [isChefProtocole, setIsChefProtocole] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(20);

    useEffect(() => {
        fetchRoles().then(setRolesCache).catch(console.error);
    }, []);

    useEffect(() => {
        if (profile?.role && rolesCache.length > 0) {
            setIsChefProtocole(isChefProtocoleRole(profile.role, rolesCache));
        }
    }, [profile?.role, rolesCache]);

    useEffect(() => {
        if (isChefProtocole) {
            fetchVisitors();
        }
    }, [isChefProtocole, dateFilter, statusFilter]);

    const fetchVisitors = async () => {
        try {
            setLoading(true);
            setError('');

            const client = supabaseClient || supabase;
            let query = client
                .from('visitors')
                .select(`
                    *,
                    audience_request:audience_requests(
                        id, 
                        verification_code, 
                        status,
                        scheduled_date,
                        scheduled_time,
                        whatsapp_message_sent,
                        whatsapp_sent_at
                    )
                `);

            // Filtrer par date
            if (dateFilter === 'today') {
                query = query.gte('created_at', new Date().toISOString().split('T')[0]);
            } else if (dateFilter === 'week') {
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                query = query.gte('created_at', weekAgo.toISOString());
            } else if (dateFilter === 'month') {
                const monthAgo = new Date();
                monthAgo.setMonth(monthAgo.getMonth() - 1);
                query = query.gte('created_at', monthAgo.toISOString());
            }

            // Filtrer par statut
            if (statusFilter !== 'all') {
                query = query.eq('status', statusFilter);
            }

            // Trier par date de création décroissante (plus récent en premier)
            query = query.order('created_at', { ascending: false });

            const { data, error: queryError } = await query;

            if (queryError) throw queryError;

            setVisitors(data || []);
        } catch (err) {
            console.error('Error fetching visitors:', err);
            setError(err.message || 'Erreur lors du chargement des visiteurs');
        } finally {
            setLoading(false);
        }
    };

    const fetchIdentityDocuments = async (visitorId) => {
        if (identityDocuments[visitorId]) {
            return; // Déjà chargé
        }

        try {
            setLoadingDocuments(prev => ({ ...prev, [visitorId]: true }));

            const client = supabaseClient || supabase;
            const { data, error } = await client
                .from('identity_documents')
                .select('*')
                .eq('visitor_id', visitorId)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Générer des URLs signées pour chaque document
            const documentsWithSignedUrls = await Promise.all(
                (data || []).map(async (doc) => {
                    const docWithUrls = { ...doc };

                    // Fonction pour traiter l'URL/Chemin de l'image
                    const processImageUrl = async (urlOrPath) => {
                        if (!urlOrPath) return null;

                        // Cas 1: Base64
                        if (urlOrPath.startsWith('data:')) {
                            return urlOrPath;
                        }

                        // Cas 2: URL publique complète
                        if (urlOrPath.startsWith('http')) {
                            return urlOrPath;
                        }

                        // Cas 3: Chemin Supabase Storage
                        let path = urlOrPath;
                        if (path.includes('/storage/v1/object/public/')) {
                            path = path.split('/storage/v1/object/public/')[1];
                        } else if (path.includes('/storage/v1/object/sign/')) {
                            path = path.split('/storage/v1/object/sign/')[1];
                        }

                        if (path.startsWith('identity-documents/')) {
                            path = path.replace('identity-documents/', '');
                        }

                        path = path.split('?')[0];

                        // Essayer de signer l'URL
                        try {
                            const { data: signedData, error: signError } = await supabase.storage
                                .from('identity-documents')
                                .createSignedUrl(path, 3600);

                            if (!signError && signedData) {
                                return signedData.signedUrl;
                            }
                        } catch (e) {
                            console.warn('Erreur signature URL:', e);
                        }

                        // Fallback: URL publique
                        const { data: { publicUrl } } = supabase.storage
                            .from('identity-documents')
                            .getPublicUrl(path);

                        return publicUrl;
                    };

                    docWithUrls.front_image_signed = await processImageUrl(doc.front_image_url);
                    docWithUrls.back_image_signed = await processImageUrl(doc.back_image_url);

                    return docWithUrls;
                })
            );

            setIdentityDocuments(prev => ({
                ...prev,
                [visitorId]: documentsWithSignedUrls
            }));
        } catch (err) {
            console.error('Error fetching identity documents:', err);
            setIdentityDocuments(prev => ({
                ...prev,
                [visitorId]: []
            }));
        } finally {
            setLoadingDocuments(prev => ({ ...prev, [visitorId]: false }));
        }
    };

    const toggleVisitorExpansion = (visitorId) => {
        const newExpanded = new Set(expandedVisitors);
        if (newExpanded.has(visitorId)) {
            newExpanded.delete(visitorId);
        } else {
            newExpanded.add(visitorId);
            // Charger les documents d'identité si pas encore chargés
            if (!identityDocuments[visitorId]) {
                fetchIdentityDocuments(visitorId);
            }
        }
        setExpandedVisitors(newExpanded);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'expected':
                return 'bg-yellow-100 text-yellow-800';
            case 'present':
                return 'bg-green-100 text-green-800';
            case 'departed':
                return 'bg-gray-100 text-gray-800';
            case 'in_progress':
                return 'bg-blue-100 text-blue-800';
            case 'processed':
                return 'bg-green-100 text-green-800';
            case 'rejected':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            'expected': 'Attendu',
            'present': 'Présent',
            'departed': 'Parti',
            'in_progress': 'En cours',
            'processed': 'Traité',
            'rejected': 'Rejeté'
        };
        return labels[status] || status;
    };

    // Filtrer les visiteurs par nom ou société
    const filteredVisitors = visitors.filter(visitor => {
        if (!filter) return true;
        const searchTerm = filter.toLowerCase();
        return (
            visitor.full_name?.toLowerCase().includes(searchTerm) ||
            visitor.company?.toLowerCase().includes(searchTerm) ||
            visitor.host_name?.toLowerCase().includes(searchTerm)
        );
    });

    // Pagination
    const totalPages = Math.ceil(filteredVisitors.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentVisitors = filteredVisitors.slice(startIndex, endIndex);

    if (!isChefProtocole) {
        return (
            <div className="p-6 text-center text-gray-500">
                <i className="fas fa-lock text-4xl mb-4"></i>
                <p>Accès réservé au chef de protocole</p>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    <i className="fas fa-history mr-2"></i>
                    Historique Complet des Visiteurs
                </h2>

                {/* Filtres */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    {/* Recherche */}
                    <div className="md:col-span-2">
                        <input
                            type="text"
                            placeholder="Rechercher par nom, société ou hôte..."
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                        />
                    </div>

                    {/* Filtre par date */}
                    <div>
                        <select
                            value={dateFilter}
                            onChange={(e) => {
                                setDateFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                        >
                            <option value="all">Toutes les dates</option>
                            <option value="today">Aujourd'hui</option>
                            <option value="week">7 derniers jours</option>
                            <option value="month">30 derniers jours</option>
                        </select>
                    </div>

                    {/* Filtre par statut */}
                    <div>
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                        >
                            <option value="all">Tous les statuts</option>
                            <option value="expected">Attendu</option>
                            <option value="present">Présent</option>
                            <option value="departed">Parti</option>
                            <option value="in_progress">En cours</option>
                            <option value="processed">Traité</option>
                            <option value="rejected">Rejeté</option>
                        </select>
                    </div>
                </div>

                {/* Statistiques */}
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <span className="text-gray-600">Total:</span>
                            <span className="ml-2 font-semibold text-gray-800">{filteredVisitors.length}</span>
                        </div>
                        <div>
                            <span className="text-gray-600">Attendus:</span>
                            <span className="ml-2 font-semibold text-yellow-600">
                                {filteredVisitors.filter(v => v.status === 'expected').length}
                            </span>
                        </div>
                        <div>
                            <span className="text-gray-600">Présents:</span>
                            <span className="ml-2 font-semibold text-green-600">
                                {filteredVisitors.filter(v => v.status === 'present').length}
                            </span>
                        </div>
                        <div>
                            <span className="text-gray-600">Partis:</span>
                            <span className="ml-2 font-semibold text-gray-600">
                                {filteredVisitors.filter(v => v.status === 'departed').length}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
                    <i className="fas fa-exclamation-circle mr-2"></i>
                    {error}
                </div>
            )}

            {loading ? (
                <div className="text-center py-12">
                    <i className="fas fa-spinner fa-spin text-4xl text-primary mb-4"></i>
                    <p className="text-gray-600">Chargement des visiteurs...</p>
                </div>
            ) : currentVisitors.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    <i className="fas fa-users-slash text-4xl mb-4"></i>
                    <p>Aucun visiteur trouvé</p>
                </div>
            ) : (
                <>
                    {/* Liste des visiteurs */}
                    <div className="space-y-4">
                        {currentVisitors.map((visitor) => {
                            const isExpanded = expandedVisitors.has(visitor.id);
                            const documents = identityDocuments[visitor.id] || [];
                            const loadingDocs = loadingDocuments[visitor.id] || false;

                            return (
                                <div
                                    key={visitor.id}
                                    className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden"
                                >
                                    {/* En-tête du visiteur */}
                                    <div
                                        className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                                        onClick={() => toggleVisitorExpansion(visitor.id)}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h3 className="text-lg font-semibold text-gray-800">
                                                        {visitor.full_name}
                                                    </h3>
                                                    {visitor.audience_request_id && (
                                                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                                                            Audience
                                                        </span>
                                                    )}
                                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(visitor.status)}`}>
                                                        {getStatusLabel(visitor.status)}
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600">
                                                    <div>
                                                        <i className="fas fa-building mr-1"></i>
                                                        {visitor.company || '-'}
                                                    </div>
                                                    <div>
                                                        <i className="fas fa-user-tie mr-1"></i>
                                                        {visitor.host_name || '-'}
                                                    </div>
                                                    <div>
                                                        <i className="fas fa-calendar mr-1"></i>
                                                        {visitor.created_at
                                                            ? new Date(visitor.created_at).toLocaleDateString('fr-FR', {
                                                                day: '2-digit',
                                                                month: '2-digit',
                                                                year: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            })
                                                            : '-'}
                                                    </div>
                                                    <div>
                                                        <i className="fas fa-id-card mr-1"></i>
                                                        {documents.length} document{documents.length > 1 ? 's' : ''}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="ml-4">
                                                <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'} text-gray-400`}></i>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Détails expandables */}
                                    {isExpanded && (
                                        <div className="border-t border-gray-200 p-4 bg-gray-50">
                                            {/* Informations du visiteur */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Motif de visite
                                                    </label>
                                                    <p className="text-gray-800">{visitor.purpose || '-'}</p>
                                                </div>
                                                {visitor.audience_request_id && visitor.audience_request && (
                                                    <>
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                                Date programmée
                                                            </label>
                                                            <p className="text-gray-800">
                                                                {visitor.scheduled_date
                                                                    ? new Date(visitor.scheduled_date).toLocaleDateString('fr-FR', {
                                                                        weekday: 'long',
                                                                        year: 'numeric',
                                                                        month: 'long',
                                                                        day: 'numeric'
                                                                    })
                                                                    : '-'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                                Heure programmée
                                                            </label>
                                                            <p className="text-gray-800">
                                                                {visitor.scheduled_time
                                                                    ? visitor.scheduled_time.substring(0, 5)
                                                                    : '-'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                                Code de vérification
                                                            </label>
                                                            <p className="text-gray-800 font-mono">
                                                                {visitor.verification_code || visitor.audience_request?.verification_code || '-'}
                                                            </p>
                                                        </div>
                                                    </>
                                                )}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Heure d'arrivée
                                                    </label>
                                                    <p className="text-gray-800">
                                                        {visitor.check_in_time
                                                            ? new Date(visitor.check_in_time).toLocaleString('fr-FR')
                                                            : '-'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Heure de départ
                                                    </label>
                                                    <p className="text-gray-800">
                                                        {visitor.check_out_time
                                                            ? new Date(visitor.check_out_time).toLocaleString('fr-FR')
                                                            : '-'}
                                                    </p>
                                                </div>
                                                {visitor.id_type && (
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                                            Type de pièce
                                                        </label>
                                                        <p className="text-gray-800">{visitor.id_type}</p>
                                                    </div>
                                                )}
                                                {visitor.id_number && (
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                                            Numéro de pièce
                                                        </label>
                                                        <p className="text-gray-800">{visitor.id_number}</p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Pièces d'identité */}
                                            <div className="mt-4">
                                                <h4 className="text-md font-semibold text-gray-800 mb-3">
                                                    <i className="fas fa-id-card mr-2"></i>
                                                    Pièces d'identité enregistrées
                                                </h4>
                                                {loadingDocs ? (
                                                    <div className="text-center py-4">
                                                        <i className="fas fa-spinner fa-spin text-primary"></i>
                                                        <p className="text-sm text-gray-600 mt-2">Chargement des documents...</p>
                                                    </div>
                                                ) : documents.length === 0 ? (
                                                    <div className="text-center py-4 text-gray-500">
                                                        <i className="fas fa-file-slash text-2xl mb-2"></i>
                                                        <p className="text-sm">Aucune pièce d'identité enregistrée</p>
                                                    </div>
                                                ) : (
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        {documents.map((doc) => (
                                                            <div
                                                                key={doc.id}
                                                                className="bg-white rounded-lg border border-gray-200 p-4"
                                                            >
                                                                <div className="mb-3">
                                                                    <div className="flex items-center justify-between mb-2">
                                                                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded font-semibold">
                                                                            {doc.document_type}
                                                                        </span>
                                                                        {doc.is_verified && (
                                                                            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                                                                                <i className="fas fa-check-circle mr-1"></i>
                                                                                Vérifié
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {doc.document_number && (
                                                                        <p className="text-sm text-gray-600">
                                                                            <strong>N°:</strong> {doc.document_number}
                                                                        </p>
                                                                    )}
                                                                    {doc.full_name && (
                                                                        <p className="text-sm text-gray-600">
                                                                            <strong>Nom:</strong> {doc.full_name}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                <div className="grid grid-cols-2 gap-2">
                                                                    {doc.front_image_signed && (
                                                                        <div>
                                                                            <p className="text-xs text-gray-500 mb-1">Recto</p>
                                                                            <img
                                                                                src={doc.front_image_signed}
                                                                                alt="Recto"
                                                                                className="w-full h-32 object-cover rounded border border-gray-200 cursor-pointer hover:opacity-80 transition-opacity"
                                                                                onClick={() => window.open(doc.front_image_signed, '_blank')}
                                                                                onError={(e) => {
                                                                                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect width="100" height="100" fill="%23f3f4f6"/%3E%3Ctext x="50" y="50" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="12"%3EImage non disponible%3C/text%3E%3C/svg%3E';
                                                                                }}
                                                                            />
                                                                        </div>
                                                                    )}
                                                                    {doc.back_image_signed && (
                                                                        <div>
                                                                            <p className="text-xs text-gray-500 mb-1">Verso</p>
                                                                            <img
                                                                                src={doc.back_image_signed}
                                                                                alt="Verso"
                                                                                className="w-full h-32 object-cover rounded border border-gray-200 cursor-pointer hover:opacity-80 transition-opacity"
                                                                                onClick={() => window.open(doc.back_image_signed, '_blank')}
                                                                                onError={(e) => {
                                                                                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect width="100" height="100" fill="%23f3f4f6"/%3E%3Ctext x="50" y="50" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="12"%3EImage non disponible%3C/text%3E%3C/svg%3E';
                                                                                }}
                                                                            />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                {doc.created_at && (
                                                                    <p className="text-xs text-gray-500 mt-2">
                                                                        Enregistré le {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="mt-6 flex items-center justify-center gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <i className="fas fa-chevron-left mr-1"></i>
                                Précédent
                            </button>
                            <span className="px-4 py-2 text-gray-700">
                                Page {currentPage} sur {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Suivant
                                <i className="fas fa-chevron-right ml-1"></i>
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default VisitorHistory;

