import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { getAudiences, declineAudience, checkInAudience, deleteAudience } from '../../services/audienceService';
import { isProtocolRole, isAdminRoleSync, isChefServiceRole, isAssistantVPMRole, isChefProtocoleRole, fetchRoles, isReceptionCentraleRole, canSeeAllData, audienceBelongsToUser, audienceBelongsToUserMineOnly } from '../../services/roleService';
import ExpressAudienceModal from './ExpressAudienceModal';
import ValidateAudienceModal from './ValidateAudienceModal';
import AudienceProtocolView from './AudienceProtocolView';
import AudienceDetailModal from './AudienceDetailModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import VPMAudienceDecisionModal from './VPMAudienceDecisionModal';
import { generateAudiencesPDF } from '../../services/audiencePDFService';
import { useModal } from '../../hooks/useModal';
import ConfirmModal from '../Common/ConfirmModal';
import AlertModal from '../Common/AlertModal';
import AudienceCompactCalendar from './AudienceCompactCalendar';
import AudienceChatContextModal from './AudienceChatContextModal';
import VPMAgenda from '../Agenda/VPMAgenda';
import VPMAssistantChat from './VPMAssistantChat';
import AssistantMessageReview from './AssistantMessageReview';
import VPMReminder from './VPMReminder';

const AudienceList = ({ profile, supabaseClient }) => {
  const [activeTab, setActiveTab] = useState('list'); // 'list', 'agenda', 'chat', 'messages', 'reminders'
  // Tous les useState doivent être déclarés en premier
  const [audiences, setAudiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [rolesCache, setRolesCache] = useState([]);
  const [isProtocol, setIsProtocol] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [isVPM, setIsVPM] = useState(false);
  const [filter, setFilter] = useState('all'); // pending, confirmed, all
  const [selectedAudience, setSelectedAudience] = useState(null);
  const [showValidateModal, setShowValidateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailAudience, setDetailAudience] = useState(null);
  const [entities, setEntities] = useState([]);
  const [selectedService, setSelectedService] = useState(''); // '' = Tous les services
  const [dateFilter, setDateFilter] = useState('all'); // today, week, month, year, all
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [audienceToDelete, setAudienceToDelete] = useState(null);
  const [showVPMModal, setShowVPMModal] = useState(false);
  const [vpmAudience, setVpmAudience] = useState(null);
  const [vpmModalInitialDecision, setVpmModalInitialDecision] = useState(null); // null = choix complet, 'rescheduled' = reprogrammation directe
  const [isVPMTeam, setIsVPMTeam] = useState(false); // VPM / Assistant / DirCab / ParSec (vue globale)
  const [canAccessAgendaAndChat, setCanAccessAgendaAndChat] = useState(false); // VPM / Assistant / ParSec uniquement (pas DirCab)
  const [showChatModal, setShowChatModal] = useState(false);
  const [chatAudience, setChatAudience] = useState(null);
  const { confirmModal, alertModal, showConfirm, showAlert } = useModal();
  const [isAssistant, setIsAssistant] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [isReceptionCentrale, setIsReceptionCentrale] = useState(false);
  const [showExpressModal, setShowExpressModal] = useState(false);

  // Tous les useEffect après les useState
  useEffect(() => {
    // Charger les rôles pour les vérifications
    fetchRoles().then(setRolesCache).catch(console.error);
  }, []);

  useEffect(() => {
    if (profile?.role && rolesCache.length > 0) {
      const role = rolesCache.find(r => r.code === profile.role);
      setIsProtocol(role ? (role.code.includes('protocole') || role.code.includes('accueil')) : false);
      setIsHost(isAdminRoleSync(profile.role, rolesCache) || (role && role.code.includes('chef')));
      setIsVPM(isAdminRoleSync(profile.role, rolesCache) || (role && role.code.includes('chef')));
      setIsReceptionCentrale(isReceptionCentraleRole(profile.role, rolesCache));
      const roleCode = (role?.code || '').toLowerCase();
      const isAssistantVPM =
        roleCode === 'assistant_vpm' ||
        roleCode.includes('assistant') ||
        roleCode.includes('vpm');
      setIsAssistant(isAssistantVPMRole(profile.role, rolesCache));
      const isDirCab =
        roleCode.includes('directeur') || roleCode.includes('dircab');
      const isParSec =
        roleCode.includes('parsec') || roleCode.includes('sec_particulier');
      setIsVPMTeam(isAdminRoleSync(profile.role, rolesCache) || isAssistantVPM || isDirCab || isParSec);
      // Agenda et Chat réservés à VPM / Assistant / ParSec (pas au DirCab)
      setCanAccessAgendaAndChat(
        (isAdminRoleSync(profile.role, rolesCache) || isAssistantVPM || isParSec) && !isDirCab
      );
    }
  }, [profile?.role, rolesCache]);

  // Vérifier si l'utilisateur est VPM
  // isVPM est maintenant géré par useEffect

  useEffect(() => {
    fetchAudiences();
    fetchEntities();
    setCurrentPage(1); // Reset pagination quand les filtres changent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, selectedService, dateFilter, selectedDate]);

  const fetchEntities = async () => {
    try {
      const client = supabaseClient || supabase;
      const { data, error } = await client
        .from('entities')
        .select('*')
        .eq('type', 'service')
        .order('name');

      if (!error) {
        setEntities(data || []);
      }
    } catch (error) {
      console.error('Error fetching entities:', error);
    }
  };

  const fetchAudiences = async () => {
    try {
      setLoading(true);
      const filters = {};

      // Filtre par statut (si 'all', on ne filtre pas)
      if (filter !== 'all') {
        filters.status = filter;
      }

      if (selectedService && selectedService !== '_mine') {
        filters.service_id = selectedService;
      }

      // Filtre par date selon le type de filtre sélectionné
      if (dateFilter === 'today') {
        filters.date = new Date().toISOString().split('T')[0];
      } else if (dateFilter === 'custom' && selectedDate) {
        filters.date = selectedDate;
      }
      // Pour week, month, year, on filtrera côté client

      // Récupérer les audiences
      const response = await getAudiences(filters, supabaseClient);

      setListError(null);
      if (response.success) {
        let fetchedAudiences = response.data || [];

        // Pour les protocoles avec filter !== 'all', filtrer uniquement confirmed et checked_in
        if (isProtocol && filter !== 'all') {
          fetchedAudiences = fetchedAudiences.filter(a =>
            a.status === 'confirmed' || a.status === 'checked_in'
          );
        }

        // Appliquer les filtres de date supplémentaires côté client (si dateFilter !== 'all')
        if (dateFilter === 'week') {
          const today = new Date();
          const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
          weekStart.setHours(0, 0, 0, 0);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekEnd.getDate() + 6);
          weekEnd.setHours(23, 59, 59, 999);

          fetchedAudiences = fetchedAudiences.filter(a => {
            if (!a.scheduled_date) return false;
            const scheduled = new Date(a.scheduled_date);
            return scheduled >= weekStart && scheduled <= weekEnd;
          });
        } else if (dateFilter === 'month') {
          const today = new Date();
          const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
          const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
          monthEnd.setHours(23, 59, 59, 999);

          fetchedAudiences = fetchedAudiences.filter(a => {
            if (!a.scheduled_date) return false;
            const scheduled = new Date(a.scheduled_date);
            return scheduled >= monthStart && scheduled <= monthEnd;
          });
        } else if (dateFilter === 'year') {
          const today = new Date();
          const yearStart = new Date(today.getFullYear(), 0, 1);
          const yearEnd = new Date(today.getFullYear(), 11, 31);
          yearEnd.setHours(23, 59, 59, 999);

          fetchedAudiences = fetchedAudiences.filter(a => {
            if (!a.scheduled_date) return false;
            const scheduled = new Date(a.scheduled_date);
            return scheduled >= yearStart && scheduled <= yearEnd;
          });
        }
        // 'all' ne filtre pas par date

        // Filtrer par host_id/service_id si ce n'est pas un utilisateur avec vue globale
        const canSeeAll = canSeeAllData(profile, rolesCache);
        if (!canSeeAll && profile) {
          fetchedAudiences = fetchedAudiences.filter(audience => audienceBelongsToUser(audience, profile, rolesCache));
        }
        // Option "Mes audiences uniquement" : uniquement celles dont l'utilisateur est le host (host_id)
        if (selectedService === '_mine' && profile) {
          fetchedAudiences = fetchedAudiences.filter(audience => audienceBelongsToUserMineOnly(audience, profile));
        }

        setAudiences(fetchedAudiences);
      }
    } catch (error) {
      console.error('Error fetching audiences:', error);
      const msg = error.response?.data?.message || error.message;
      const hint = error.response?.data?.hint;
      setListError(hint ? `${msg} — ${hint}` : msg);
      setAudiences([]);
    } finally {
      setLoading(false);
    }
  };

  const handleValidate = (audience) => {
    setSelectedAudience(audience);
    setShowValidateModal(true);
  };

  const handleDecline = async (audience) => {
    // Pour l'instant, on décline sans raison. On peut ajouter un modal de saisie plus tard
    const confirmed = await showConfirm({
      title: 'Décliner la demande',
      message: `Êtes-vous sûr de vouloir décliner la demande d'audience de ${audience.requester_name} ?`,
      type: 'warning',
      confirmText: 'Décliner',
      cancelText: 'Annuler'
    });

    if (!confirmed) return;

    try {
      const response = await declineAudience(audience.id, '', supabaseClient);
      if (response.success) {
        fetchAudiences();
        showAlert({
          title: 'Succès',
          message: 'Demande déclinée avec succès',
          type: 'success'
        });
      } else {
        showAlert({
          title: 'Erreur',
          message: 'Erreur: ' + response.message,
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error declining audience:', error);
      showAlert({
        title: 'Erreur',
        message: 'Erreur lors du refus de la demande',
        type: 'error'
      });
    }
  };

  const handleCheckIn = async (audience) => {
    const confirmed = await showConfirm({
      title: 'Confirmer l\'arrivée',
      message: `Confirmer l'arrivée de ${audience.requester_name} ?`,
      type: 'info',
      confirmText: 'Confirmer',
      cancelText: 'Annuler'
    });

    if (!confirmed) return;

    try {
      const response = await checkInAudience(audience.id, 'manual', supabaseClient);
      if (response.success) {
        fetchAudiences();
        showAlert({
          title: 'Succès',
          message: 'Arrivée enregistrée avec succès',
          type: 'success'
        });
      } else {
        showAlert({
          title: 'Erreur',
          message: 'Erreur: ' + response.message,
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error checking in:', error);
      showAlert({
        title: 'Erreur',
        message: 'Erreur lors de l\'enregistrement',
        type: 'error'
      });
    }
  };

  const handleView = (audience) => {
    setDetailAudience(audience);
    setShowDetailModal(true);
  };

  const handleDelete = async (audience) => {
    setAudienceToDelete(audience);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!audienceToDelete) return;

    try {
      const response = await deleteAudience(audienceToDelete.id, supabaseClient);
      if (response.success) {
        fetchAudiences();
        setShowDeleteModal(false);
        setAudienceToDelete(null);
      } else {
        showAlert({
          title: 'Erreur',
          message: 'Erreur: ' + response.message,
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error deleting audience:', error);
      showAlert({
        title: 'Erreur',
        message: 'Erreur lors de la suppression: ' + (error.response?.data?.message || error.message),
        type: 'error'
      });
    }
  };

  const handleExportPDF = async () => {
    try {
      setGeneratingPDF(true);
      const filters = {
        status: filter !== 'all' ? filter : null,
        service_name: selectedService === '_mine' ? 'Mes audiences' : (selectedService ? entities.find(e => e.id === selectedService)?.name : null),
        period: dateFilter === 'today' ? 'Aujourd\'hui' :
          dateFilter === 'week' ? 'Cette semaine' :
            dateFilter === 'month' ? 'Ce mois' :
              dateFilter === 'year' ? 'Cette année' :
                dateFilter === 'custom' ? `Date: ${selectedDate}` :
                  'Toutes les dates'
      };
      await generateAudiencesPDF(audiences, filters);
      showAlert({
        title: 'Succès',
        message: 'PDF généré avec succès',
        type: 'success'
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      showAlert({
        title: 'Erreur',
        message: 'Erreur lors de la génération du PDF: ' + error.message,
        type: 'error'
      });
    } finally {
      setGeneratingPDF(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      declined: 'bg-red-100 text-red-800',
      confirmed: 'bg-blue-100 text-blue-800',
      checked_in: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };

    const labels = {
      pending: 'En attente',
      declined: 'Refusée',
      confirmed: 'Confirmée',
      checked_in: 'Arrivée',
      completed: 'Terminée',
      cancelled: 'Annulée'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badges[status] || badges.pending}`}>
        {labels[status] || status}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return timeString.substring(0, 5);
  };

  // Vue Protocole - Afficher pour les protocoles
  if (isProtocol) {
    // Filtrer les audiences selon le filtre de statut sélectionné
    let filteredForProtocol = audiences;
    if (filter === 'all') {
      // Montrer toutes les audiences pour les protocoles si 'all'
      filteredForProtocol = audiences.filter(a =>
        a.status === 'confirmed' || a.status === 'checked_in' || a.status === 'pending'
      );
    } else if (filter === 'confirmed') {
      filteredForProtocol = audiences.filter(a =>
        a.status === 'confirmed' || a.status === 'checked_in'
      );
    } else {
      filteredForProtocol = audiences.filter(a => a.status === filter);
    }

    return (
      <AudienceProtocolView
        audiences={filteredForProtocol}
        onCheckIn={handleCheckIn}
        loading={loading}
        profile={profile}
        onBack={() => setFilter('all')}
        dateFilter={dateFilter}
        onDateFilterChange={(newFilter) => {
          setDateFilter(newFilter);
          if (newFilter === 'today') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
          }
        }}
        supabaseClient={supabaseClient}
      />
    );
  }

  // Vue Hôte (gestion des demandes)
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestion des Audiences</h1>
        {activeTab === 'list' && audiences.length > 0 && (
          <button
            onClick={handleExportPDF}
            disabled={generatingPDF}
            className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingPDF ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Génération...
              </>
            ) : (
              <>
                <i className="fas fa-file-pdf mr-2"></i>
                Exporter PDF
              </>
            )}
          </button>
        )}
      </div>

      {/* Onglets de navigation */}
      {(isVPMTeam || isAssistant) && (
        <div className="mb-6 border-b border-gray-200">
          <nav className="flex space-x-1">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'list'
                  ? 'bg-primary text-white border-b-2 border-primary'
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <i className="fas fa-list mr-2"></i>
              Liste
            </button>
            {canAccessAgendaAndChat && (
              <>
                <button
                  onClick={() => setActiveTab('agenda')}
                  className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeTab === 'agenda'
                      ? 'bg-primary text-white border-b-2 border-primary'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <i className="fas fa-calendar-alt mr-2"></i>
                  Agenda
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeTab === 'chat'
                      ? 'bg-primary text-white border-b-2 border-primary'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <i className="fas fa-comments mr-2"></i>
                  Chat
                </button>
              </>
            )}
            {isAssistant && (
              <>
                <button
                  onClick={() => setActiveTab('messages')}
                  className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeTab === 'messages'
                      ? 'bg-primary text-white border-b-2 border-primary'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <i className="fas fa-envelope mr-2"></i>
                  Messages
                </button>
                <button
                  onClick={() => setActiveTab('reminders')}
                  className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                    activeTab === 'reminders'
                      ? 'bg-primary text-white border-b-2 border-primary'
                      : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <i className="fas fa-bell mr-2"></i>
                  Rappels
                </button>
              </>
            )}
          </nav>
        </div>
      )}

      {/* Contenu selon l'onglet actif */}
      {activeTab === 'agenda' && canAccessAgendaAndChat ? (
        <VPMAgenda profile={profile} />
      ) : activeTab === 'chat' && canAccessAgendaAndChat ? (
        <VPMAssistantChat profile={profile} supabaseClient={supabaseClient} />
      ) : activeTab === 'messages' && isAssistant ? (
        <AssistantMessageReview profile={profile} supabaseClient={supabaseClient} />
      ) : activeTab === 'reminders' && isAssistant ? (
        <VPMReminder profile={profile} supabaseClient={supabaseClient} />
      ) : (
        <>

      {/* Filtres */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="all">Tous</option>
              <option value="pending">En attente</option>
              <option value="confirmed">Confirmées</option>
              <option value="checked_in">Arrivées</option>
              <option value="completed">Terminées</option>
              <option value="declined">Refusées</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service</label>
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="">Tous les services</option>
              {canSeeAllData(profile, rolesCache) && (
                <option value="_mine">— Mes audiences uniquement —</option>
              )}
              {entities.map((entity) => (
                <option key={entity.id} value={entity.id}>
                  {entity.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Période</label>
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                if (e.target.value === 'custom') {
                  // Garder la date sélectionnée
                } else if (e.target.value === 'today') {
                  setSelectedDate(new Date().toISOString().split('T')[0]);
                }
              }}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="today">Aujourd'hui</option>
              <option value="week">Cette semaine</option>
              <option value="month">Ce mois</option>
              <option value="year">Cette année</option>
              <option value="custom">Date personnalisée</option>
              <option value="all">Toutes les dates</option>
            </select>
          </div>

          {dateFilter === 'custom' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
          )}
        </div>

        {/* Mini calendrier compact synchronisé avec le module Agenda, réservé à l'équipe VPM */}
        {canAccessAgendaAndChat && (
          <AudienceCompactCalendar
            supabaseClient={supabaseClient}
            selectedDate={selectedDate}
            onSelectDate={(dateStr) => {
              setSelectedDate(dateStr);
              setDateFilter('custom');
            }}
          />
        )}
      </div>

      {/* Liste des audiences */}
      {listError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          <strong>Erreur chargement des audiences :</strong> {listError}
        </div>
      )}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      ) : audiences.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <i className="fas fa-inbox text-4xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Aucune demande d'audience trouvée</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Demandeur
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Service
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Objet
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date/Heure
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {audiences.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((audience) => (
                  <tr key={audience.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {audience.requester_name}
                        </div>
                        <div className="text-sm text-gray-500">{audience.requester_email}</div>
                        <div className="text-sm text-gray-500">{audience.requester_whatsapp}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{audience.service_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{audience.subject}</div>
                      {audience.purpose && (
                        <div className="text-sm text-gray-500 mt-1">{audience.purpose.substring(0, 50)}...</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {audience.scheduled_date ? (
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            <i className="fas fa-calendar mr-1 text-blue-600"></i>
                            {new Date(audience.scheduled_date).toLocaleDateString('fr-FR', {
                              weekday: 'short',
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </div>
                          <div className="text-gray-600 mt-1">
                            <i className="fas fa-clock mr-1 text-green-600"></i>
                            {formatTime(audience.scheduled_time)}
                          </div>
                          {audience.scheduled_datetime && (
                            <div className="text-xs text-gray-400 mt-1">
                              {new Date(audience.scheduled_datetime).toLocaleString('fr-FR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 italic">
                          <i className="fas fa-clock mr-1"></i>Non programmée
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(audience.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2 items-center">
                        {/* Bouton Voir (toujours visible) */}
                        <button
                          onClick={() => handleView(audience)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Voir les détails"
                        >
                          <i className="fas fa-eye"></i>
                        </button>

                        {/* Actions spécifiques selon le statut et le rôle */}
                        {audience.status === 'pending' && isVPM && (
                          <button
                            onClick={() => {
                              setVpmAudience(audience);
                              setVpmModalInitialDecision(null);
                              setShowVPMModal(true);
                            }}
                            className="text-primary hover:text-primary-dark font-medium"
                            title="Prendre une décision"
                          >
                            <i className="fas fa-gavel mr-1"></i>Décider
                          </button>
                        )}
                        {/* VPM peut reprogrammer les audiences confirmées */}
                        {(audience.status === 'confirmed' || audience.status === 'checked_in') && isVPM && (
                          <button
                            onClick={() => {
                              setVpmAudience(audience);
                              setVpmModalInitialDecision('rescheduled');
                              setShowVPMModal(true);
                            }}
                            className="text-orange-600 hover:text-orange-900 font-medium"
                            title="Reprogrammer l'audience"
                          >
                            <i className="fas fa-calendar-alt mr-1"></i>Reprogrammer
                          </button>
                        )}
                        {/* Hôtes non-VPM peuvent valider/refuser leurs audiences en attente */}
                        {audience.status === 'pending' && !isVPM && audienceBelongsToUser(audience, profile, rolesCache) && (
                          <>
                            <button
                              onClick={() => handleValidate(audience)}
                              className="text-green-600 hover:text-green-900"
                              title="Valider"
                            >
                              <i className="fas fa-check mr-1"></i>Valider
                            </button>
                            <button
                              onClick={() => handleDecline(audience)}
                              className="text-red-600 hover:text-red-900"
                              title="Refuser"
                            >
                              <i className="fas fa-times mr-1"></i>Refuser
                            </button>
                          </>
                        )}
                        {/* Hôtes non-VPM peuvent reprogrammer leurs audiences confirmées */}
                        {(audience.status === 'confirmed' || audience.status === 'checked_in') && !isVPM && audienceBelongsToUser(audience, profile, rolesCache) && (
                          <button
                            onClick={() => {
                              setSelectedAudience(audience);
                              setShowValidateModal(true);
                            }}
                            className="text-orange-600 hover:text-orange-900 font-medium"
                            title="Reprogrammer l'audience"
                          >
                            <i className="fas fa-calendar-alt mr-1"></i>Reprogrammer
                          </button>
                        )}
                        {audience.status === 'confirmed' && isProtocol && (
                          <button
                            onClick={() => handleCheckIn(audience)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Marquer l'arrivée"
                          >
                            <i className="fas fa-check-in mr-1"></i>Check-in
                          </button>
                        )}

                        {/* Bouton de chat contextuel (VPM / Assistant / DirCab / ParSec uniquement) */}
                        {canAccessAgendaAndChat && (
                          <button
                            onClick={() => {
                              setChatAudience(audience);
                              setShowChatModal(true);
                            }}
                            className="text-purple-600 hover:text-purple-900"
                            title="Échanger sur cette audience"
                          >
                            <i className="fas fa-comments"></i>
                          </button>
                        )}

                        {/* Bouton Supprimer (pour les hôtes et admins) */}
                        {(isHost || audienceBelongsToUser(audience, profile, rolesCache)) && (
                          <button
                            onClick={() => handleDelete(audience)}
                            className="text-red-600 hover:text-red-900 ml-2"
                            title="Supprimer"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de validation */}
      {showValidateModal && selectedAudience && (
        <ValidateAudienceModal
          audience={selectedAudience}
          onClose={() => {
            setShowValidateModal(false);
            setSelectedAudience(null);
          }}
          onSuccess={() => {
            setShowValidateModal(false);
            setSelectedAudience(null);
            fetchAudiences();
          }}
          supabaseClient={supabaseClient}
          isReschedule={selectedAudience?.status === 'confirmed' || selectedAudience?.status === 'checked_in'}
          profile={profile}
        />
      )}

      {/* Modal de détails */}
      {showDetailModal && detailAudience && (
        <AudienceDetailModal
          audience={detailAudience}
          onClose={() => {
            setShowDetailModal(false);
            setDetailAudience(null);
          }}
        />
      )}

      {/* Modal de décision VPM / reprogrammation */}
      {showVPMModal && vpmAudience && (
        <VPMAudienceDecisionModal
          audience={vpmAudience}
          profile={profile}
          onClose={() => {
            setShowVPMModal(false);
            setVpmAudience(null);
            setVpmModalInitialDecision(null);
          }}
          onSuccess={() => {
            setShowVPMModal(false);
            setVpmAudience(null);
            setVpmModalInitialDecision(null);
            fetchAudiences();
          }}
          supabaseClient={supabaseClient}
          initialDecisionType={vpmModalInitialDecision}
        />
      )}

      {/* Modal de chat contextuel autour d'une audience */}
      <AudienceChatContextModal
        isOpen={showChatModal && !!chatAudience}
        audience={chatAudience}
        profile={profile}
        supabaseClient={supabaseClient}
        onClose={() => {
          setShowChatModal(false);
          setChatAudience(null);
        }}
      />

      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setAudienceToDelete(null);
        }}
        onConfirm={confirmDelete}
        audience={audienceToDelete}
      />

          </>
        )}

      {/* Modales réutilisables */}
      <ConfirmModal {...confirmModal} />
      <AlertModal {...alertModal} />
      
      {/* Modal pour créer une demande express (Réception Centrale) */}
      <ExpressAudienceModal
        isOpen={showExpressModal}
        onClose={() => setShowExpressModal(false)}
        onSuccess={() => {
          fetchAudiences(); // Rafraîchir la liste après création
        }}
      />
    </div>
  );
};

export default AudienceList;

