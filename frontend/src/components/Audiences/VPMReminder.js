import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { isAssistantVPMRole, fetchRoles } from '../../services/roleService';
import ErrorModal from '../Common/ErrorModal';
import StatusModal from '../Common/StatusModal';

/**
 * Composant pour que l'assistant VPM rappelle les RDV au VPM
 */
const VPMReminder = ({ profile, supabaseClient }) => {
  const [upcomingAudiences, setUpcomingAudiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rolesCache, setRolesCache] = useState([]);
  const [hasAccess, setHasAccess] = useState(false);
  const [selectedAudience, setSelectedAudience] = useState(null);
  const [reminderMessage, setReminderMessage] = useState('');

  const [sending, setSending] = useState(false);
  const [statusModal, setStatusModal] = useState({ isOpen: false, type: 'success', title: '', message: '' });

  useEffect(() => {
    // Charger les rôles et vérifier les permissions
    const checkAccess = async () => {
      try {
        const roles = await fetchRoles();
        setRolesCache(roles);
        const isAssistantVPM = isAssistantVPMRole(profile?.role, roles, profile);
        setHasAccess(isAssistantVPM);
        if (isAssistantVPM) {
          fetchUpcomingAudiences();
        }
      } catch (error) {
        console.error('Error checking access:', error);
        setHasAccess(false);
      }
    };

    checkAccess();
  }, [profile]);

  const fetchUpcomingAudiences = async () => {
    try {
      setLoading(true);
      setError('');

      // Récupérer les audiences confirmées à venir (prochaines 30 jours)
      const today = new Date().toISOString().split('T')[0];
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);
      const futureDateStr = futureDate.toISOString().split('T')[0];

      const { data, error: queryError } = await (supabaseClient || supabase)
        .from('audience_requests')
        .select(`
          *,
          decisions:audience_decisions (
            id,
            decision_type,
            decision_date,
            decided_by
          )
        `)
        .eq('status', 'confirmed')
        .gte('scheduled_date', today)
        .lte('scheduled_date', futureDateStr)
        .order('scheduled_date', { ascending: true })
        .order('scheduled_time', { ascending: true });

      if (queryError) throw queryError;

      setUpcomingAudiences(data || []);
    } catch (err) {
      console.error('Erreur récupération audiences:', err);
      setError(err.message || 'Erreur lors du chargement des audiences');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReminder = (audience) => {
    setSelectedAudience(audience);
    // Générer un message de rappel par défaut
    const dateStr = new Date(audience.scheduled_date).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    setReminderMessage(
      `Rappel: Vous avez une audience programmée le ${dateStr} à ${audience.scheduled_time}.\n\n` +
      `Demandeur: ${audience.requester_title || ''} ${audience.requester_name}\n` +
      `Service: ${audience.service_name}\n` +
      `Objet: ${audience.subject}\n` +
      `Code de vérification: ${audience.verification_code || 'N/A'}`
    );
  };

  const handleSendReminder = async () => {
    if (!selectedAudience || !reminderMessage.trim()) {
      setError('Veuillez saisir un message de rappel');
      return;
    }

    try {
      setSending(true);
      setError('');

      // Récupérer l'ID du VPM par rôle (admin_national / admin_provincial)
      const { data: vpmUsers } = await (supabaseClient || supabase)
        .from('profiles')
        .select('id, full_name, email, role')
        .in('role', ['admin_national', 'admin_provincial'])
        .limit(1);

      if (!vpmUsers || vpmUsers.length === 0) {
        throw new Error('Aucun VPM trouvé dans le système');
      }

      const vpmUser = vpmUsers[0];

      // Créer une notification de rappel pour le VPM
      const reminderNotification = {
        audience_request_id: selectedAudience.id,
        recipient_id: vpmUser.id,
        recipient_role: 'vpm',
        notification_type: 'reminder',
        title: `Rappel: Audience programmée - ${selectedAudience.requester_name}`,
        message: reminderMessage,
        includes_verification_code: true
      };

      // Ajouter l'ID de la décision si disponible
      if (selectedAudience.decisions && selectedAudience.decisions.length > 0) {
        // Prendre la décision la plus récente ou celle validée
        const validatedDecision = selectedAudience.decisions.find(d => d.decision_type === 'validated');
        if (validatedDecision) {
          reminderNotification.decision_id = validatedDecision.id;
        } else {
          reminderNotification.decision_id = selectedAudience.decisions[0].id;
        }
      }

      const { error: notificationError } = await (supabaseClient || supabase)
        .from('audience_notifications')
        .insert([reminderNotification]);

      if (notificationError) throw notificationError;

      // Succès
      setSelectedAudience(null);
      setReminderMessage('');
      setStatusModal({
        isOpen: true,
        type: 'success',
        title: 'Rappel envoyé',
        message: 'Le rappel a été envoyé au VPM avec succès.'
      });
    } catch (err) {
      console.error('Erreur envoi rappel:', err);
      setError(err.message || 'Erreur lors de l\'envoi du rappel');
    } finally {
      setSending(false);
    }
  };

  if (!hasAccess) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-800">
          <i className="fas fa-lock mr-2"></i>
          Vous n'avez pas les permissions nécessaires pour accéder à cette fonctionnalité.
          Seul l'assistant VPM peut rappeler les rendez-vous au VPM.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Rappels des Rendez-vous VPM
        </h2>
        <p className="text-gray-600">
          Consultez les audiences confirmées à venir et créez des rappels pour le VPM
        </p>
      </div>

      <StatusModal
        isOpen={statusModal.isOpen}
        onClose={() => setStatusModal({ ...statusModal, isOpen: false })}
        title={statusModal.title}
        message={statusModal.message}
        type={statusModal.type}
      />

      <ErrorModal
        isOpen={!!error}
        title="Erreur"
        message={error}
        type="error"
        onClose={() => setError('')}
        buttonText="Fermer"
      />

      {loading ? (
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-4xl text-primary mb-4"></i>
          <p className="text-gray-600">Chargement des audiences...</p>
        </div>
      ) : upcomingAudiences.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <i className="fas fa-calendar-check text-4xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Aucune audience confirmée à venir dans les 30 prochains jours</p>
        </div>
      ) : (
        <div className="space-y-4">
          {upcomingAudiences.map((audience) => (
            <div
              key={audience.id}
              className="bg-white rounded-lg shadow p-4 sm:p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                <div className="flex-1 w-full">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-800">
                      {audience.requester_title || ''} {audience.requester_name}
                    </h3>
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                      Confirmée
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4 text-sm text-gray-600 mb-3">
                    <div>
                      <i className="fas fa-calendar-alt mr-2 text-primary"></i>
                      <strong>Date:</strong>{' '}
                      {new Date(audience.scheduled_date).toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </div>
                    <div>
                      <i className="fas fa-clock mr-2 text-primary"></i>
                      <strong>Heure:</strong> {audience.scheduled_time}
                    </div>
                    <div>
                      <i className="fas fa-building mr-2 text-primary"></i>
                      <strong>Service:</strong> {audience.service_name}
                    </div>
                    <div>
                      <i className="fas fa-key mr-2 text-primary"></i>
                      <strong>Code:</strong> {audience.verification_code || 'N/A'}
                    </div>
                  </div>

                  {audience.subject && (
                    <div className="text-sm text-gray-600 mb-3">
                      <strong>Objet:</strong> {audience.subject}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => handleCreateReminder(audience)}
                  className="w-full sm:w-auto px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors flex items-center justify-center"
                >
                  <i className="fas fa-bell mr-2"></i>
                  Créer un rappel
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de création de rappel */}
      {selectedAudience && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6 border-b pb-4">
                <h3 className="text-xl font-bold text-gray-800">
                  Créer un rappel pour le VPM
                </h3>
                <button
                  onClick={() => {
                    setSelectedAudience(null);
                    setReminderMessage('');
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <i className="fas fa-times text-xl"></i>
                </button>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">
                  <strong>Audience:</strong> {selectedAudience.requester_title || ''} {selectedAudience.requester_name}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>Date:</strong> {new Date(selectedAudience.scheduled_date).toLocaleDateString('fr-FR')} à {selectedAudience.scheduled_time}
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message de rappel
                </label>
                <textarea
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  rows="8"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  placeholder="Saisissez le message de rappel..."
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSelectedAudience(null);
                    setReminderMessage('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSendReminder}
                  disabled={sending || !reminderMessage.trim()}
                  className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sending ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Envoi...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-paper-plane mr-2"></i>
                      Envoyer le rappel
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VPMReminder;

