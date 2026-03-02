import React, { useState, useEffect } from 'react';
import { getOfficialAudienceHistory } from '../../services/officialAudienceService';
import { supabase } from '../../services/supabase';

const OfficialAudienceHistoryModal = ({ audience, onClose, supabaseClient }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHistory();
  }, [audience.id]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const result = await getOfficialAudienceHistory(audience.id, supabaseClient);
      
      if (result.success) {
        setHistory(result.data || []);
      } else {
        setError(result.message || 'Erreur lors du chargement de l\'historique');
      }
    } catch (error) {
      console.error('Error fetching history:', error);
      setError('Erreur lors du chargement de l\'historique');
    } finally {
      setLoading(false);
    }
  };

  const getActionLabel = (action) => {
    const labels = {
      enregistree: 'Enregistrée',
      assignee: 'Assignée',
      programmee: 'Programmée',
      lettre_statut_modifie: 'Statut de lettre modifié',
    };
    return labels[action] || action;
  };

  const getActionIcon = (action) => {
    const icons = {
      enregistree: 'fa-file-alt',
      assignee: 'fa-user-check',
      programmee: 'fa-calendar-check',
      lettre_statut_modifie: 'fa-envelope',
    };
    return icons[action] || 'fa-circle';
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Historique de l'audience officielle</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Informations de l'audience */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="text-sm">
            <div><strong>Demandeur:</strong> {audience.requester_name}</div>
            <div><strong>Objet:</strong> {audience.subject}</div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-gray-600">Chargement de l'historique...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-12">
            <i className="fas fa-history text-4xl text-gray-400 mb-4"></i>
            <p className="text-gray-600">Aucun historique disponible</p>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((item, index) => (
              <div
                key={item.id}
                className="border-l-4 border-primary pl-4 py-3 bg-gray-50 rounded-r-lg"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <i className={`fas ${getActionIcon(item.action)} text-primary`}></i>
                      <span className="font-semibold text-gray-800">
                        {getActionLabel(item.action)}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div>
                        <strong>Par:</strong> {item.performed_by_profile?.full_name || item.performed_by_profile?.email || 'Utilisateur inconnu'}
                      </div>
                      <div>
                        <strong>Le:</strong> {formatDateTime(item.performed_at)}
                      </div>
                      {item.previous_status && item.new_status && (
                        <div>
                          <strong>Changement:</strong> {item.previous_status} → {item.new_status}
                        </div>
                      )}
                      {item.notes && (
                        <div className="mt-2 text-gray-700">
                          <strong>Notes:</strong> {item.notes}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default OfficialAudienceHistoryModal;

