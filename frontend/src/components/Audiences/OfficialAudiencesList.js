import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { fetchRoles, isAssistantVPMRole } from '../../services/roleService';
import useRealtimeNotifications from '../../hooks/useRealtimeNotifications';
import CreateOfficialAudienceModal from './CreateOfficialAudienceModal';
import AssignAudienceModal from './AssignAudienceModal';
import ProgramOfficialAudienceModal from './ProgramOfficialAudienceModal';
import UpdateLetterStatusModal from './UpdateLetterStatusModal';
import OfficialAudienceDetailModal from './OfficialAudienceDetailModal';
import OfficialAudienceHistoryModal from './OfficialAudienceHistoryModal';

const OfficialAudiencesList = ({ profile, supabaseClient }) => {
  const [audiences, setAudiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rolesCache, setRolesCache] = useState([]);
  const [isSecab, setIsSecab] = useState(false);
  const [isDircab, setIsDircab] = useState(false);
  const [isAssistant, setIsAssistant] = useState(false);
  const [filter, setFilter] = useState('all'); // all, enregistree, en_attente_programmation, programmee
  const [letterFilter, setLetterFilter] = useState('all'); // all, non_redigee, en_cours, redigee, envoyee
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [showLetterStatusModal, setShowLetterStatusModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedAudience, setSelectedAudience] = useState(null);

  // Utiliser le hook de notifications en temps réel
  const { unreadCount } = useRealtimeNotifications(profile, supabaseClient);

  useEffect(() => {
    fetchRoles().then(setRolesCache).catch(console.error);
  }, []);

  useEffect(() => {
    if (profile?.role && rolesCache.length > 0) {
      const roleCode = (profile.role || '').toLowerCase();
      setIsSecab(
        roleCode.includes('secretaire') || 
        roleCode.includes('secab') || 
        roleCode.includes('parsec') ||
        roleCode.includes('sec_particulier')
      );
      setIsDircab(
        roleCode.includes('directeur') || 
        roleCode.includes('dircab')
      );
      setIsAssistant(isAssistantVPMRole(profile.role, rolesCache, profile));
    }
  }, [profile?.role, rolesCache]);

  useEffect(() => {
    fetchAudiences();
  }, [filter, letterFilter]);

  const fetchAudiences = async () => {
    try {
      setLoading(true);
      const client = supabaseClient || supabase;
      
      let query = client
        .from('audience_requests')
        .select('*')
        .eq('audience_type', 'officielle')
        .order('created_at', { ascending: false });

      // Filtres selon le rôle
      if (isAssistant) {
        // Assistant VPM voit seulement les audiences qui lui sont assignées
        query = query.eq('assigned_to', profile.id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching official audiences:', error);
        return;
      }

      let filtered = data || [];

      // Filtrer par statut
      if (filter !== 'all') {
        filtered = filtered.filter(a => a.status === filter);
      }

      // Filtrer par statut de lettre
      if (letterFilter !== 'all') {
        filtered = filtered.filter(a => a.letter_status === letterFilter);
      }

      setAudiences(filtered);
    } catch (error) {
      console.error('Error fetching official audiences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setShowCreateModal(true);
  };

  const handleAssign = (audience) => {
    setSelectedAudience(audience);
    setShowAssignModal(true);
  };

  const handleProgram = (audience) => {
    setSelectedAudience(audience);
    setShowProgramModal(true);
  };

  const handleUpdateLetterStatus = (audience) => {
    setSelectedAudience(audience);
    setShowLetterStatusModal(true);
  };

  const handleViewDetail = (audience) => {
    setSelectedAudience(audience);
    setShowDetailModal(true);
  };

  const handleViewHistory = (audience) => {
    setSelectedAudience(audience);
    setShowHistoryModal(true);
  };

  const getStatusBadge = (status) => {
    const badges = {
      enregistree: 'bg-blue-100 text-blue-800',
      en_attente_programmation: 'bg-yellow-100 text-yellow-800',
      programmee: 'bg-green-100 text-green-800',
    };

    const labels = {
      enregistree: 'Enregistrée',
      en_attente_programmation: 'En attente de programmation',
      programmee: 'Programmée',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badges[status] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const getLetterStatusBadge = (letterStatus) => {
    if (!letterStatus) return null;

    const badges = {
      non_redigee: 'bg-red-100 text-red-800',
      en_cours: 'bg-orange-100 text-orange-800',
      redigee: 'bg-green-100 text-green-800',
      envoyee: 'bg-blue-100 text-blue-800',
    };

    const labels = {
      non_redigee: 'Non rédigée',
      en_cours: 'En cours de rédaction',
      redigee: 'Lettre rédigée',
      envoyee: 'Lettre envoyée',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badges[letterStatus] || 'bg-gray-100 text-gray-800'}`}>
        {labels[letterStatus] || letterStatus}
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

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          <i className="fas fa-file-alt mr-2 text-primary"></i>
          Audiences Officielles
        </h1>
        {isSecab && (
          <button
            onClick={handleCreate}
            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors flex items-center"
          >
            <i className="fas fa-plus mr-2"></i>
            Enregistrer une audience
          </button>
        )}
      </div>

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
              <option value="enregistree">Enregistrées</option>
              <option value="en_attente_programmation">En attente de programmation</option>
              <option value="programmee">Programmées</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Statut de la lettre</label>
            <select
              value={letterFilter}
              onChange={(e) => setLetterFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="all">Tous</option>
              <option value="non_redigee">Non rédigée</option>
              <option value="en_cours">En cours</option>
              <option value="redigee">Rédigée</option>
              <option value="envoyee">Envoyée</option>
            </select>
          </div>
        </div>
      </div>

      {/* Liste des audiences */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      ) : audiences.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <i className="fas fa-inbox text-4xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Aucune audience officielle trouvée</p>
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
                    Objet
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date/Heure
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Lettre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {audiences.map((audience) => (
                  <tr key={audience.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {audience.requester_name}
                        </div>
                        <div className="text-sm text-gray-500">{audience.requester_email}</div>
                        {audience.requester_company && (
                          <div className="text-sm text-gray-500">{audience.requester_company}</div>
                        )}
                      </div>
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
                            {formatDate(audience.scheduled_date)}
                          </div>
                          {audience.scheduled_time && (
                            <div className="text-gray-600 mt-1">
                              <i className="fas fa-clock mr-1 text-green-600"></i>
                              {formatTime(audience.scheduled_time)}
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
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getLetterStatusBadge(audience.letter_status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2 items-center">
                        {/* Bouton Voir */}
                        <button
                          onClick={() => handleViewDetail(audience)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Voir les détails"
                        >
                          <i className="fas fa-eye"></i>
                        </button>

                        {/* Bouton Historique */}
                        <button
                          onClick={() => handleViewHistory(audience)}
                          className="text-purple-600 hover:text-purple-900"
                          title="Voir l'historique"
                        >
                          <i className="fas fa-history"></i>
                        </button>

                        {/* Actions selon le rôle et le statut */}
                        {isDircab && audience.status === 'enregistree' && (
                          <button
                            onClick={() => handleAssign(audience)}
                            className="text-green-600 hover:text-green-900"
                            title="Assigner à l'assistant VPM"
                          >
                            <i className="fas fa-user-check mr-1"></i>Assigner
                          </button>
                        )}

                        {isAssistant && audience.status === 'en_attente_programmation' && (
                          <button
                            onClick={() => handleProgram(audience)}
                            className="text-primary hover:text-primary-dark"
                            title="Programmer l'audience"
                          >
                            <i className="fas fa-calendar-check mr-1"></i>Programmer
                          </button>
                        )}

                        {isSecab && audience.status === 'programmee' && (
                          <button
                            onClick={() => handleUpdateLetterStatus(audience)}
                            className="text-orange-600 hover:text-orange-900"
                            title="Mettre à jour le statut de la lettre"
                          >
                            <i className="fas fa-envelope mr-1"></i>Lettre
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

      {/* Modales */}
      {showCreateModal && (
        <CreateOfficialAudienceModal
          profile={profile}
          onClose={() => {
            setShowCreateModal(false);
          }}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchAudiences();
          }}
          supabaseClient={supabaseClient}
        />
      )}

      {showAssignModal && selectedAudience && (
        <AssignAudienceModal
          audience={selectedAudience}
          profile={profile}
          onClose={() => {
            setShowAssignModal(false);
            setSelectedAudience(null);
          }}
          onSuccess={() => {
            setShowAssignModal(false);
            setSelectedAudience(null);
            fetchAudiences();
          }}
          supabaseClient={supabaseClient}
        />
      )}

      {showProgramModal && selectedAudience && (
        <ProgramOfficialAudienceModal
          audience={selectedAudience}
          profile={profile}
          onClose={() => {
            setShowProgramModal(false);
            setSelectedAudience(null);
          }}
          onSuccess={() => {
            setShowProgramModal(false);
            setSelectedAudience(null);
            fetchAudiences();
          }}
          supabaseClient={supabaseClient}
        />
      )}

      {showLetterStatusModal && selectedAudience && (
        <UpdateLetterStatusModal
          audience={selectedAudience}
          profile={profile}
          onClose={() => {
            setShowLetterStatusModal(false);
            setSelectedAudience(null);
          }}
          onSuccess={() => {
            setShowLetterStatusModal(false);
            setSelectedAudience(null);
            fetchAudiences();
          }}
          supabaseClient={supabaseClient}
        />
      )}

      {showDetailModal && selectedAudience && (
        <OfficialAudienceDetailModal
          audience={selectedAudience}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedAudience(null);
          }}
        />
      )}

      {showHistoryModal && selectedAudience && (
        <OfficialAudienceHistoryModal
          audience={selectedAudience}
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedAudience(null);
          }}
          supabaseClient={supabaseClient}
        />
      )}
    </div>
  );
};

export default OfficialAudiencesList;

