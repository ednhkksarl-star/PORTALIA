import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import VisitorDetail from '../Visitors/VisitorDetail';
import { isAdminRoleSync, fetchRoles, canSeeAllData, belongsToUser, audienceBelongsToUser } from '../../services/roleService';

const Search = ({ profile }) => {
  const [searchType, setSearchType] = useState('visitors'); // visitors, audiences
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [rolesCache, setRolesCache] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(6);

  // Filtres avancés
  const [filters, setFilters] = useState({
    status: '',
    dateFrom: '',
    dateTo: '',
    service: '',
    // Filtres spécifiques visiteurs
    idType: '',
    checkInFrom: '',
    checkInTo: '',
    checkOutFrom: '',
    checkOutTo: '',
    // Filtres spécifiques audiences
    scheduledDateFrom: '',
    scheduledDateTo: '',
    hostId: '',
  });

  const [entities, setEntities] = useState([]);

  useEffect(() => {
    fetchRoles().then(setRolesCache).catch(console.error);
    fetchEntities();
    loadAllResults();
  }, []);

  const fetchEntities = async () => {
    try {
      const { data, error } = await supabase
        .from('entities')
        .select('*')
        .eq('type', 'service')
        .order('name');
      
      if (!error && data) {
        setEntities(data);
      }
    } catch (error) {
      console.error('Error fetching entities:', error);
    }
  };

  const loadAllResults = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });
    setCurrentPage(1);

    try {
      // Vérifier si l'utilisateur peut voir toutes les données
      const canSeeAll = canSeeAllData(profile, rolesCache);

      let query;

      if (searchType === 'visitors') {
        query = supabase
          .from('visitors')
          .select('*')
          .order(sortBy, { ascending: sortOrder === 'asc' })
          .limit(1000); // Augmenter pour avoir plus de données à filtrer
      } else if (searchType === 'audiences') {
        query = supabase
          .from('audience_requests')
          .select('*, host:host_id(full_name, email), service:service_id(name)')
          .order(sortBy, { ascending: sortOrder === 'asc' })
          .limit(1000);
        
        // Ne pas filtrer dans SQL pour les audiences, on filtrera côté client
        // Cela permet de gérer les audiences liées via service_id ou service_name
      }

      const { data, error } = await query;
      if (error) throw error;

      // Filtrer côté client avec la logique complète pour les visiteurs et audiences
      let filteredData = data || [];
      if (!canSeeAll && profile) {
        if (searchType === 'visitors') {
          filteredData = filteredData.filter(visitor => belongsToUser(visitor, profile, rolesCache));
        } else if (searchType === 'audiences') {
          filteredData = filteredData.filter(audience => audienceBelongsToUser(audience, profile, rolesCache));
        }
      }

      setResults(filteredData);
      setMessage({ 
        type: 'success', 
        text: `${filteredData.length} ${searchType === 'visitors' ? 'visiteur(s)' : 'audience(s)'} trouvé(s)` 
      });
    } catch (error) {
      console.error('Error loading results:', error);
      setMessage({ type: 'error', text: 'Erreur lors du chargement des résultats' });
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Charger automatiquement tous les résultats au changement de type de recherche ou de tri
    loadAllResults();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchType, sortBy, sortOrder]);

  const performSearch = async () => {
    if (!searchTerm.trim() && !Object.values(filters).some(f => f)) {
      setResults([]);
      setCurrentPage(1);
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });
    setCurrentPage(1); // Reset à la page 1 lors d'une nouvelle recherche

    try {
      // Vérifier si l'utilisateur peut voir toutes les données
      const canSeeAll = canSeeAllData(profile, rolesCache);

      let query;

      if (searchType === 'visitors') {
        query = supabase.from('visitors').select('*');
        
        // Recherche textuelle
        if (searchTerm.trim()) {
          const term = searchTerm.toLowerCase();
          const { data, error } = await query;
          if (error) throw error;
          
          const filtered = (data || []).filter(v =>
            v.full_name?.toLowerCase().includes(term) ||
            v.company?.toLowerCase().includes(term) ||
            v.host_name?.toLowerCase().includes(term) ||
            v.purpose?.toLowerCase().includes(term) ||
            v.id_number?.toLowerCase().includes(term)
          );
          
          // Appliquer les filtres
          let finalResults = filtered;
          if (filters.status) {
            finalResults = finalResults.filter(v => v.status === filters.status);
          }
          if (filters.idType) {
            finalResults = finalResults.filter(v => v.id_type === filters.idType);
          }
          if (filters.service) {
            finalResults = finalResults.filter(v => v.service_concerné_id === filters.service);
          }
          if (filters.dateFrom) {
            finalResults = finalResults.filter(v => 
              new Date(v.created_at) >= new Date(filters.dateFrom)
            );
          }
          if (filters.dateTo) {
            finalResults = finalResults.filter(v => 
              new Date(v.created_at) <= new Date(filters.dateTo + 'T23:59:59')
            );
          }
          if (filters.checkInFrom) {
            finalResults = finalResults.filter(v => 
              v.check_in_time && new Date(v.check_in_time) >= new Date(filters.checkInFrom)
            );
          }
          if (filters.checkInTo) {
            finalResults = finalResults.filter(v => 
              v.check_in_time && new Date(v.check_in_time) <= new Date(filters.checkInTo + 'T23:59:59')
            );
          }
          if (filters.checkOutFrom) {
            finalResults = finalResults.filter(v => 
              v.check_out_time && new Date(v.check_out_time) >= new Date(filters.checkOutFrom)
            );
          }
          if (filters.checkOutTo) {
            finalResults = finalResults.filter(v => 
              v.check_out_time && new Date(v.check_out_time) <= new Date(filters.checkOutTo + 'T23:59:59')
            );
          }

          // Filtrer par hôte/service si ce n'est pas un admin (utiliser la fonction complète)
          if (!canSeeAll && profile) {
            finalResults = finalResults.filter(visitor => belongsToUser(visitor, profile, rolesCache));
          }

          // Trier
          finalResults.sort((a, b) => {
            const aVal = a[sortBy];
            const bVal = b[sortBy];
            if (sortOrder === 'asc') {
              return aVal > bVal ? 1 : -1;
            }
            return aVal < bVal ? 1 : -1;
          });

          setResults(finalResults);
          setMessage({ type: 'success', text: `${finalResults.length} visiteur(s) trouvé(s)` });
        } else {
          // Recherche uniquement par filtres
          if (filters.status) {
            query = query.eq('status', filters.status);
          }
          if (filters.idType) {
            query = query.eq('id_type', filters.idType);
          }
          if (filters.service) {
            query = query.eq('service_concerné_id', filters.service);
          }
          if (filters.dateFrom) {
            query = query.gte('created_at', `${filters.dateFrom}T00:00:00`);
          }
          if (filters.dateTo) {
            query = query.lte('created_at', `${filters.dateTo}T23:59:59`);
          }
          if (filters.checkInFrom) {
            query = query.gte('check_in_time', `${filters.checkInFrom}T00:00:00`);
          }
          if (filters.checkInTo) {
            query = query.lte('check_in_time', `${filters.checkInTo}T23:59:59`);
          }
          if (filters.checkOutFrom) {
            query = query.gte('check_out_time', `${filters.checkOutFrom}T00:00:00`);
          }
          if (filters.checkOutTo) {
            query = query.lte('check_out_time', `${filters.checkOutTo}T23:59:59`);
          }
          
          query = query.order(sortBy, { ascending: sortOrder === 'asc' });
          
          const { data, error } = await query;
          if (error) throw error;
          
          // Filtrer par hôte/service si ce n'est pas un admin (utiliser la fonction complète)
          let filteredData = data || [];
          if (!canSeeAll && profile) {
            filteredData = filteredData.filter(visitor => belongsToUser(visitor, profile, rolesCache));
          }
          
          setResults(filteredData);
          setMessage({ type: 'success', text: `${filteredData.length} visiteur(s) trouvé(s)` });
        }
      }
      
      if (searchType === 'audiences') {
        query = supabase.from('audience_requests').select('*, host:host_id(full_name, email), service:service_id(name)');
        
        if (searchTerm.trim()) {
          const term = searchTerm.toLowerCase();
          const { data, error } = await query;
          if (error) throw error;
          
          const filtered = (data || []).filter(a =>
            a.requester_name?.toLowerCase().includes(term) ||
            a.requester_email?.toLowerCase().includes(term) ||
            a.requester_phone?.toLowerCase().includes(term) ||
            a.requester_company?.toLowerCase().includes(term) ||
            a.subject?.toLowerCase().includes(term) ||
            a.purpose?.toLowerCase().includes(term) ||
            a.service_name?.toLowerCase().includes(term) ||
            a.verification_code?.toLowerCase().includes(term) ||
            a.host?.full_name?.toLowerCase().includes(term)
          );
          
          let finalResults = filtered;
          if (filters.status) {
            finalResults = finalResults.filter(a => a.status === filters.status);
          }
          if (filters.service) {
            finalResults = finalResults.filter(a => a.service_id === filters.service);
          }
          if (filters.hostId) {
            finalResults = finalResults.filter(a => a.host_id === filters.hostId);
          }
          if (filters.scheduledDateFrom) {
            finalResults = finalResults.filter(a => 
              a.scheduled_date && new Date(a.scheduled_date) >= new Date(filters.scheduledDateFrom)
            );
          }
          if (filters.scheduledDateTo) {
            finalResults = finalResults.filter(a => 
              a.scheduled_date && new Date(a.scheduled_date) <= new Date(filters.scheduledDateTo)
            );
          }
          if (filters.dateFrom) {
            finalResults = finalResults.filter(a => 
              new Date(a.created_at) >= new Date(filters.dateFrom)
            );
          }
          if (filters.dateTo) {
            finalResults = finalResults.filter(a => 
              new Date(a.created_at) <= new Date(filters.dateTo + 'T23:59:59')
            );
          }

          // Filtrer par hôte/service si ce n'est pas un admin
          if (!canSeeAll && profile) {
            finalResults = finalResults.filter(audience => audienceBelongsToUser(audience, profile, rolesCache));
          }

          finalResults.sort((a, b) => {
            const aVal = a[sortBy];
            const bVal = b[sortBy];
            if (sortOrder === 'asc') {
              return aVal > bVal ? 1 : -1;
            }
            return aVal < bVal ? 1 : -1;
          });

          setResults(finalResults);
          setMessage({ type: 'success', text: `${finalResults.length} audience(s) trouvée(s)` });
        } else {
          // Appliquer les filtres dans la requête SQL seulement pour les filtres non restrictifs
          if (filters.status) {
            query = query.eq('status', filters.status);
          }
          // Ne pas filtrer par service_id ou host_id dans SQL, on filtrera côté client avec la logique complète
          if (filters.scheduledDateFrom) {
            query = query.gte('scheduled_date', filters.scheduledDateFrom);
          }
          if (filters.scheduledDateTo) {
            query = query.lte('scheduled_date', filters.scheduledDateTo);
          }
          if (filters.dateFrom) {
            query = query.gte('created_at', `${filters.dateFrom}T00:00:00`);
          }
          if (filters.dateTo) {
            query = query.lte('created_at', `${filters.dateTo}T23:59:59`);
          }
          
          query = query.order(sortBy, { ascending: sortOrder === 'asc' });
          
          const { data, error } = await query;
          if (error) throw error;
          
          // Filtrer côté client avec la logique complète (utiliser audienceBelongsToUser)
          let filteredData = data || [];
          
          // Appliquer les filtres service_id et hostId côté client si spécifiés
          if (filters.service) {
            filteredData = filteredData.filter(a => a.service_id === filters.service);
          }
          if (filters.hostId) {
            filteredData = filteredData.filter(a => a.host_id === filters.hostId);
          }
          
          // Filtrer par hôte/service si ce n'est pas un admin (utiliser la fonction complète)
          if (!canSeeAll && profile) {
            filteredData = filteredData.filter(audience => audienceBelongsToUser(audience, profile, rolesCache));
          }
          
          setResults(filteredData);
          setMessage({ type: 'success', text: `${filteredData.length} audience(s) trouvée(s)` });
        }
      }
    } catch (error) {
      console.error('Error performing search:', error);
      setMessage({ type: 'error', text: 'Erreur lors de la recherche' });
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    performSearch();
  };

  const handleReset = () => {
    setSearchTerm('');
    setFilters({
      status: '',
      dateFrom: '',
      dateTo: '',
      service: '',
      idType: '',
      checkInFrom: '',
      checkInTo: '',
      checkOutFrom: '',
      checkOutTo: '',
      type: '',
      classification: '',
      riskLevel: '',
      startDateFrom: '',
      startDateTo: '',
      endDateFrom: '',
      endDateTo: '',
    });
    setResults([]);
    setMessage({ type: '', text: '' });
  };

  const handleViewDetail = (item) => {
    setSelectedItem(item);
    setShowDetail(true);
  };

  const getStatusColor = (status, type) => {
    if (type === 'visitors') {
      const colors = {
        present: 'bg-green-100 text-green-700',
        departed: 'bg-orange-100 text-orange-700',
        expected: 'bg-blue-100 text-blue-700',
      };
      return colors[status] || 'bg-gray-100 text-gray-700';
    } else if (type === 'audiences') {
      const colors = {
        pending: 'bg-yellow-100 text-yellow-700',
        declined: 'bg-red-100 text-red-700',
        confirmed: 'bg-blue-100 text-blue-700',
        checked_in: 'bg-green-100 text-green-700',
        completed: 'bg-gray-100 text-gray-700',
        cancelled: 'bg-orange-100 text-orange-700',
      };
      return colors[status] || 'bg-gray-100 text-gray-700';
    }
    return 'bg-gray-100 text-gray-700';
  };

  const getStatusLabel = (status, type) => {
    if (type === 'visitors') {
      const labels = {
        present: 'Présent',
        departed: 'Départi',
        expected: 'Attendu',
      };
      return labels[status] || status;
    } else if (type === 'audiences') {
      const labels = {
        pending: 'En attente',
        declined: 'Refusée',
        confirmed: 'Confirmée',
        checked_in: 'Reçue',
        completed: 'Terminée',
        cancelled: 'Annulée',
      };
      return labels[status] || status;
    }
    return status;
  };

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div className="p-6 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <i className="fas fa-search mr-3 text-primary"></i>
          Rechercher
        </h1>

        {/* Type de recherche */}
        <div className="bg-white rounded-xl shadow-md p-4 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => {
                setSearchType('visitors');
                handleReset();
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                searchType === 'visitors'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <i className="fas fa-user-clock mr-2"></i>Visiteurs
            </button>
            <button
              onClick={() => {
                setSearchType('audiences');
                handleReset();
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                searchType === 'audiences'
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <i className="fas fa-handshake mr-2"></i>Audiences
            </button>
          </div>
        </div>

        {/* Barre de recherche */}
        <form onSubmit={handleSearch} className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex gap-4 mb-4">
            <div className="flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  searchType === 'visitors'
                    ? 'Rechercher par nom, société, hôte, motif, numéro de pièce...'
                    : 'Rechercher par nom demandeur, email, téléphone, objet, service, code de vérification...'
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50"
            >
              {loading ? (
                <i className="fas fa-spinner fa-spin"></i>
              ) : (
                <>
                  <i className="fas fa-search mr-2"></i>Rechercher
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-6 py-3 bg-gray-500 text-white rounded-lg font-medium hover:bg-gray-600 transition-all"
            >
              <i className="fas fa-sync mr-2"></i>Actualiser
            </button>
          </div>

          {/* Filtres avancés */}
          <div className="mb-4 flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center px-4 py-2 rounded-lg font-medium transition-all ${
                showAdvancedFilters
                  ? 'bg-blue-500 text-white hover:bg-blue-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <i className={`fas fa-chevron-${showAdvancedFilters ? 'up' : 'down'} mr-2`}></i>
              Filtres Avancés
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-all"
            >
              <i className="fas fa-sync mr-2"></i>Réinitialiser
            </button>
          </div>

          {showAdvancedFilters && (
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              {/* Première ligne de filtres */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  >
                    <option value="">Tous</option>
                    {searchType === 'visitors' && (
                      <>
                        <option value="present">Présent</option>
                        <option value="departed">Départi</option>
                        <option value="expected">Attendu</option>
                        <option value="in_progress">En cours</option>
                        <option value="processed">Traité</option>
                        <option value="rejected">Rejeté</option>
                      </>
                    )}
                    {searchType === 'audiences' && (
                      <>
                        <option value="pending">En attente</option>
                        <option value="declined">Refusée</option>
                        <option value="confirmed">Confirmée</option>
                        <option value="checked_in">Reçue</option>
                        <option value="completed">Terminée</option>
                        <option value="cancelled">Annulée</option>
                      </>
                    )}
                  </select>
                </div>

                {searchType === 'visitors' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type de Pièce</label>
                    <select
                      value={filters.idType}
                      onChange={(e) => setFilters({ ...filters, idType: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    >
                      <option value="">Tous</option>
                      <option value="CNI">CNI</option>
                      <option value="Passeport">Passeport</option>
                      <option value="Permis">Permis de conduire</option>
                      <option value="Autre">Autre</option>
                    </select>
                  </div>
                )}

                {searchType === 'audiences' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hôte</label>
                    <select
                      value={filters.hostId}
                      onChange={(e) => setFilters({ ...filters, hostId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    >
                      <option value="">Tous les hôtes</option>
                      {/* Les hôtes seront chargés dynamiquement si nécessaire */}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
                  <select
                    value={filters.service}
                    onChange={(e) => setFilters({ ...filters, service: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  >
                    <option value="">Tous les services</option>
                    {entities.map((entity) => (
                      <option key={entity.id} value={entity.id}>
                        {entity.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Deuxième ligne - Dates de création */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date de création (de)
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={filters.dateFrom}
                      onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="jj/mm/aaaa"
                    />
                    <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date de création (à)
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={filters.dateTo}
                      onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="jj/mm/aaaa"
                    />
                    <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                  </div>
                </div>
              </div>

              {/* Troisième ligne - Dates spécifiques selon le type */}
              {searchType === 'visitors' && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Heure d'arrivée (de)
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={filters.checkInFrom}
                        onChange={(e) => setFilters({ ...filters, checkInFrom: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        placeholder="jj/mm/aaaa"
                      />
                      <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Heure d'arrivée (à)
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={filters.checkInTo}
                        onChange={(e) => setFilters({ ...filters, checkInTo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        placeholder="jj/mm/aaaa"
                      />
                      <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Heure de départ (de)
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={filters.checkOutFrom}
                        onChange={(e) => setFilters({ ...filters, checkOutFrom: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        placeholder="jj/mm/aaaa"
                      />
                      <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Heure de départ (à)
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={filters.checkOutTo}
                        onChange={(e) => setFilters({ ...filters, checkOutTo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        placeholder="jj/mm/aaaa"
                      />
                      <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                    </div>
                  </div>
                </div>
              )}

              {searchType === 'audiences' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date programmée (de)
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={filters.scheduledDateFrom}
                        onChange={(e) => setFilters({ ...filters, scheduledDateFrom: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        placeholder="jj/mm/aaaa"
                      />
                      <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date programmée (à)
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={filters.scheduledDateTo}
                        onChange={(e) => setFilters({ ...filters, scheduledDateTo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        placeholder="jj/mm/aaaa"
                      />
                      <i className="fas fa-calendar absolute right-3 top-3 text-gray-400 pointer-events-none"></i>
                    </div>
                  </div>
                </div>
              )}

              {/* Bouton Appliquer */}
              <div className="flex justify-end mt-4">
                <button
                  type="button"
                  onClick={performSearch}
                  className="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all"
                >
                  <i className="fas fa-check mr-2"></i>Appliquer les Filtres
                </button>
              </div>
            </div>
          )}

          {/* Options de tri */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">Trier par:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              >
                <option value="created_at">Date de création</option>
                {searchType === 'visitors' && (
                  <>
                    <option value="full_name">Nom</option>
                    <option value="check_in_time">Heure d'arrivée</option>
                  </>
                )}
                {searchType === 'audiences' && (
                  <>
                    <option value="requester_name">Nom du demandeur</option>
                    <option value="scheduled_date">Date programmée</option>
                    <option value="created_at">Date de création</option>
                    <option value="status">Statut</option>
                  </>
                )}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              >
                <option value="desc">Décroissant</option>
                <option value="asc">Croissant</option>
              </select>
            </div>
          </div>
        </form>

        {/* Message */}
        {message.text && (
          <div
            className={`mb-4 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-100 text-green-700 border border-green-400'
                : 'bg-red-100 text-red-700 border border-red-400'
            }`}
          >
            <i
              className={`fas ${
                message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'
              } mr-2`}
            ></i>
            {message.text}
          </div>
        )}

        {/* Résultats en cartes */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <i className="fas fa-spinner fa-spin text-4xl text-primary"></i>
          </div>
        ) : results.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <i className="fas fa-search text-4xl text-gray-300 mb-4"></i>
            <p className="text-gray-500">
              {searchTerm ? 'Aucun résultat trouvé' : 'Aucun résultat disponible. Utilisez la recherche ou les filtres.'}
            </p>
          </div>
        ) : (
          <>
          {/* Pagination */}
          {results.length > itemsPerPage && (
            <div className="mb-6 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Affichage {(currentPage - 1) * itemsPerPage + 1} à {Math.min(currentPage * itemsPerPage, results.length)} sur {results.length} résultat(s)
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>
                <span className="px-4 py-2 bg-primary text-white rounded-lg">
                  Page {currentPage} / {Math.ceil(results.length / itemsPerPage)}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(Math.ceil(results.length / itemsPerPage), prev + 1))}
                  disabled={currentPage >= Math.ceil(results.length / itemsPerPage)}
                  className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item, index) => {
              // Générer des couleurs variées pour chaque carte
              const colorVariants = [
                { bg: 'bg-gradient-to-br from-blue-400 to-blue-600', avatar: 'bg-blue-500' },
                { bg: 'bg-gradient-to-br from-purple-400 to-purple-600', avatar: 'bg-purple-500' },
                { bg: 'bg-gradient-to-br from-pink-400 to-pink-600', avatar: 'bg-pink-500' },
                { bg: 'bg-gradient-to-br from-indigo-400 to-indigo-600', avatar: 'bg-indigo-500' },
                { bg: 'bg-gradient-to-br from-teal-400 to-teal-600', avatar: 'bg-teal-500' },
                { bg: 'bg-gradient-to-br from-orange-400 to-orange-600', avatar: 'bg-orange-500' },
              ];
              const colorVariant = colorVariants[index % colorVariants.length];
              
              return (
              <div
                key={item.id}
                className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all transform hover:scale-105"
              >
                {/* En-tête de la carte avec dégradé */}
                <div className={`${colorVariant.bg} p-4`}>
                  <div className="flex items-center">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold mr-4 shadow-lg ${colorVariant.avatar}`}>
                      {searchType === 'visitors' ? getInitials(item.full_name) :
                       getInitials(item.requester_name || item.subject)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white truncate text-lg mb-1">
                        {searchType === 'visitors' ? item.full_name :
                         item.requester_name || item.subject?.substring(0, 40) + (item.subject?.length > 40 ? '...' : '')}
                      </h3>
                      {searchType === 'visitors' && (
                        <p className="text-sm text-white/90 truncate">Hôte: {item.host_name || 'N/A'}</p>
                      )}
                      {searchType === 'audiences' && (
                        <p className="text-sm text-white/90 truncate">Service: {item.service_name || item.service?.name || 'N/A'}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Corps de la carte - blanc */}
                <div className="p-4">
                  {/* Informations détaillées */}
                  <div className="mb-4 space-y-2">
                    {searchType === 'visitors' && (
                      <>
                        <div className="flex items-center text-sm text-gray-600 mb-1">
                          <i className="fas fa-building mr-2 text-gray-400"></i>
                          <span className="truncate">{item.company || 'Non spécifié'}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600 mb-1">
                          <i className="fas fa-user-tie mr-2 text-gray-400"></i>
                          <span className="truncate">Hôte: {item.host_name || 'N/A'}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <i className="fas fa-info-circle mr-2 text-gray-400"></i>
                          <span className="truncate">{item.purpose || 'Aucun motif'}</span>
                        </div>
                        {item.check_in_time && (
                          <div className="flex items-center text-xs text-gray-500 mt-2">
                            <i className="fas fa-clock mr-2"></i>
                            Arrivée: {new Date(item.check_in_time).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        )}
                      </>
                    )}
                    {searchType === 'audiences' && (
                      <>
                        <div className="flex items-center text-sm text-gray-600 mb-1">
                          <i className="fas fa-envelope mr-2 text-gray-400"></i>
                          <span className="truncate">{item.requester_email || 'N/A'}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600 mb-1">
                          <i className="fas fa-phone mr-2 text-gray-400"></i>
                          <span className="truncate">{item.requester_phone || 'N/A'}</span>
                          </div>
                        <div className="flex items-center text-sm text-gray-600 mb-1">
                          <i className="fas fa-building mr-2 text-gray-400"></i>
                          <span className="truncate">Service: {item.service_name || item.service?.name || 'N/A'}</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <i className="fas fa-file-alt mr-2 text-gray-400"></i>
                          <span className="truncate">{item.subject || 'Aucun objet'}</span>
                        </div>
                        {item.scheduled_date && (
                          <div className="flex items-center text-xs text-gray-500 mt-2">
                            <i className="fas fa-calendar mr-2"></i>
                            Programmé: {new Date(item.scheduled_date).toLocaleDateString('fr-FR')}
                            {item.scheduled_time && ` à ${item.scheduled_time.substring(0, 5)}`}
                          </div>
                        )}
                        {item.verification_code && (
                          <div className="flex items-center text-xs text-gray-500 mt-1">
                            <i className="fas fa-key mr-2"></i>
                            Code: {item.verification_code}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Statut */}
                  <div className="mb-4">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status, searchType)}`}>
                      {getStatusLabel(item.status, searchType)}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleViewDetail(item)}
                        className="w-10 h-10 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-all flex items-center justify-center shadow-md"
                        title="Voir les détails"
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button
                        className="w-10 h-10 rounded-full bg-green-500 text-white hover:bg-green-600 transition-all flex items-center justify-center shadow-md"
                        title="Modifier"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        className="w-10 h-10 rounded-full bg-primary text-white hover:bg-primary-dark transition-all flex items-center justify-center shadow-md"
                        title="Documents"
                      >
                        <i className="fas fa-file-alt"></i>
                      </button>
                      <button
                        className="w-10 h-10 rounded-full bg-red-500 text-white hover:bg-red-600 transition-all flex items-center justify-center shadow-md"
                        title="Supprimer"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(item.created_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      })}
                    </div>
                  </div>
                </div>
              </div>
              );
            })}
          </div>

          {/* Pagination en bas */}
          {results.length > itemsPerPage && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <i className="fas fa-chevron-left"></i> Précédent
              </button>
              <span className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium">
                Page {currentPage} sur {Math.ceil(results.length / itemsPerPage)}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(Math.ceil(results.length / itemsPerPage), prev + 1))}
                disabled={currentPage >= Math.ceil(results.length / itemsPerPage)}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Suivant <i className="fas fa-chevron-right"></i>
              </button>
            </div>
          )}
          </>
        )}

        {/* Total */}
        {results.length > 0 && (
          <div className="mt-6 bg-white rounded-xl shadow-md p-4 text-center">
            <p className="text-gray-600">
              Total: <strong>{results.length}</strong> {searchType === 'visitors' ? 'visiteur(s)' : 'mission(s)'}
            </p>
          </div>
        )}

        {/* Modal de détails */}
        {showDetail && selectedItem && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">
                  {searchType === 'visitors' ? 'Détails du Visiteur' : 'Détails de la Mission'}
                </h2>
                <button
                  onClick={() => {
                    setShowDetail(false);
                    setSelectedItem(null);
                  }}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
              <div className="p-6">
                {searchType === 'visitors' ? (
                  <VisitorDetail visitor={selectedItem} onClose={() => {
                    setShowDetail(false);
                    setSelectedItem(null);
                  }} />
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Demandeur</label>
                      <p className="text-gray-800">{selectedItem.requester_name || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <p className="text-gray-800">{selectedItem.requester_email || 'N/A'}</p>
                    </div>
                      <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                      <p className="text-gray-800">{selectedItem.requester_phone || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
                      <p className="text-gray-800">{selectedItem.service_name || selectedItem.service?.name || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Objet</label>
                      <p className="text-gray-800">{selectedItem.subject || 'N/A'}</p>
                    </div>
                    {selectedItem.purpose && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Motif</label>
                        <p className="text-gray-800">{selectedItem.purpose}</p>
                      </div>
                    )}
                    {selectedItem.scheduled_date && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date programmée</label>
                        <p className="text-gray-800">
                          {new Date(selectedItem.scheduled_date).toLocaleDateString('fr-FR')}
                          {selectedItem.scheduled_time && ` à ${selectedItem.scheduled_time.substring(0, 5)}`}
                        </p>
                      </div>
                    )}
                    {selectedItem.verification_code && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Code de vérification</label>
                        <p className="text-gray-800 font-mono">{selectedItem.verification_code}</p>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                      <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedItem.status, 'audiences')}`}>
                        {getStatusLabel(selectedItem.status, 'audiences')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;

