import React, { useState, useEffect } from 'react';
import { isAdminRoleSync, isChefServiceRole, fetchRoles } from '../../services/roleService';
import { supabase } from '../../services/supabase';
import { generateMessage } from '../../services/messageTemplateService';
import ErrorModal from '../Common/ErrorModal';

/**
 * Modal pour les décisions VPM (Valider, Annuler, Reporter)
 * Le VPM peut uniquement prendre des décisions, pas rédiger de messages
 */
const VPMAudienceDecisionModal = ({ audience, profile, onClose, onSuccess, supabaseClient, initialDecisionType = null }) => {
  const [decisionType, setDecisionType] = useState(initialDecisionType); // 'validated', 'cancelled', 'rescheduled'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    scheduled_date: '',
    scheduled_time: '',
    cancellation_reason: '',
    reschedule_reason: '',
    new_scheduled_date: '',
    new_scheduled_time: ''
  });

  const [rolesCache, setRolesCache] = useState([]);
  const [isVPM, setIsVPM] = useState(false);

  useEffect(() => {
    // Charger les rôles pour les vérifications
    fetchRoles().then(setRolesCache).catch(console.error);
  }, []);

  useEffect(() => {
    if (profile?.role && rolesCache.length > 0) {
      const role = rolesCache.find(r => r.code === profile.role);
      setIsVPM(isAdminRoleSync(profile.role, rolesCache) || (role && role.code.includes('chef')));
    }
  }, [profile?.role, rolesCache]);

  useEffect(() => {
    if (audience?.scheduled_date && audience?.scheduled_time) {
      setFormData(prev => ({
        ...prev,
        scheduled_date: audience.scheduled_date,
        scheduled_time: audience.scheduled_time,
        // Si l'audience est déjà confirmée, pré-remplir pour reprogrammation
        new_scheduled_date: audience.scheduled_date,
        new_scheduled_time: audience.scheduled_time
      }));
    }
  }, [audience]);

  useEffect(() => {
    // Quand on ouvre depuis "Reprogrammer", on force directement le mode report
    if (!decisionType && (initialDecisionType === 'rescheduled')) {
      setDecisionType('rescheduled');
    }
  }, [initialDecisionType, decisionType]);

  // Déterminer si on est en mode reprogrammation (audience déjà confirmée)
  const isRescheduling = audience?.status === 'confirmed' || audience?.status === 'checked_in';

  if (!isVPM) {
    return (
      <ErrorModal
        isOpen={true}
        title="Accès refusé"
        message="Vous n'avez pas les permissions nécessaires pour prendre des décisions sur les audiences."
        type="error"
        onClose={onClose}
        buttonText="Fermer"
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Validation selon le type de décision
      if (decisionType === 'validated') {
        if (!formData.scheduled_date || !formData.scheduled_time) {
          setError('Veuillez remplir la date et l\'heure');
          setLoading(false);
          return;
        }
      } else if (decisionType === 'cancelled') {
        if (!formData.cancellation_reason) {
          setError('Veuillez indiquer la raison de l\'annulation');
          setLoading(false);
          return;
        }
      } else if (decisionType === 'rescheduled') {
        if (!formData.new_scheduled_date || !formData.new_scheduled_time || !formData.reschedule_reason) {
          setError('Veuillez remplir tous les champs du report');
          setLoading(false);
          return;
        }
      }

      // 1. Créer la décision
      const decisionData = {
        audience_request_id: audience.id,
        decision_type: decisionType,
        decided_by: profile.id,
        cancellation_reason: decisionType === 'cancelled' ? formData.cancellation_reason : null,
        reschedule_reason: decisionType === 'rescheduled' ? formData.reschedule_reason : null,
        new_scheduled_date: decisionType === 'rescheduled' ? formData.new_scheduled_date : null,
        new_scheduled_time: decisionType === 'rescheduled' ? formData.new_scheduled_time : null
      };

      const { data: decision, error: decisionError } = await (supabaseClient || supabase)
        .from('audience_decisions')
        .insert([decisionData])
        .select()
        .single();

      if (decisionError) throw decisionError;

      // 2. Générer le message automatiquement
      let messageType = 'validation';
      if (decisionType === 'cancelled') messageType = 'cancellation';
      if (decisionType === 'rescheduled') messageType = 'reschedule';

      // Préparer les données pour le template
      const audienceForTemplate = {
        ...audience,
        scheduled_date: decisionType === 'rescheduled' ? formData.new_scheduled_date : formData.scheduled_date,
        scheduled_time: decisionType === 'rescheduled' ? formData.new_scheduled_time : formData.scheduled_time
      };

      const { message: messageContent, template_id, template_name } = await generateMessage(
        messageType,
        audienceForTemplate,
        decision
      );

      // 3. Générer un code de vérification unique (via fonction SQL)
      let verificationCode = '';
      try {
        const { data: codeData, error: codeError } = await (supabaseClient || supabase).rpc('generate_verification_code');
        if (codeError) {
          // Fallback si la fonction RPC n'est pas disponible
          verificationCode = Math.random().toString(36).substring(2, 7).toUpperCase();
        } else {
          verificationCode = codeData || Math.random().toString(36).substring(2, 7).toUpperCase();
        }
      } catch (err) {
        // Fallback en cas d'erreur
        verificationCode = Math.random().toString(36).substring(2, 7).toUpperCase();
      }

      // Remplacer le placeholder du code dans le message
      const finalMessage = messageContent.replace('{{verification_code}}', verificationCode);

      // 4. Créer le message
      const messageData = {
        decision_id: decision.id,
        audience_request_id: audience.id,
        message_type: messageType,
        template_used: template_name,
        message_content: finalMessage,
        message_content_final: finalMessage, // Initialement identique, peut être modifié par l'assistant
        verification_code: verificationCode,
        status: 'generated'
      };

      const { data: message, error: messageError } = await (supabaseClient || supabase)
        .from('audience_messages')
        .insert([messageData])
        .select()
        .single();

      if (messageError) throw messageError;

      // 5. Mettre à jour le statut de la demande
      let newStatus = 'confirmed';
      if (decisionType === 'cancelled') newStatus = 'declined';

      const updateData = {
        status: newStatus,
        host_id: profile.id
      };

      if (decisionType === 'validated' || decisionType === 'rescheduled') {
        updateData.scheduled_date = decisionType === 'rescheduled' ? formData.new_scheduled_date : formData.scheduled_date;
        updateData.scheduled_time = decisionType === 'rescheduled' ? formData.new_scheduled_time : formData.scheduled_time;
        updateData.scheduled_datetime = new Date(
          `${decisionType === 'rescheduled' ? formData.new_scheduled_date : formData.scheduled_date}T${decisionType === 'rescheduled' ? formData.new_scheduled_time : formData.scheduled_time}`
        ).toISOString();
        updateData.verification_code = verificationCode;
      }

      const { error: updateError } = await (supabaseClient || supabase)
        .from('audience_requests')
        .update(updateData)
        .eq('id', audience.id);

      if (updateError) throw updateError;

      // 6. Créer les notifications
      // Notification pour l'assistant/parsec
      const assistantNotification = {
        decision_id: decision.id,
        audience_request_id: audience.id,
        recipient_role: 'assistant',
        notification_type: 'decision_made',
        title: `Nouvelle décision VPM - Demande #${audience.id.substring(0, 8)}`,
        message: `Le VPM a ${decisionType === 'validated' ? 'validé' : decisionType === 'cancelled' ? 'annulé' : 'reporté'} une demande d'audience. Un message est prêt à être révisé et envoyé.`,
        includes_verification_code: decisionType !== 'cancelled'
      };

      // Notification pour le protocole
      const protocolNotification = {
        decision_id: decision.id,
        audience_request_id: audience.id,
        recipient_role: 'protocol',
        notification_type: 'decision_made',
        title: decisionType === 'validated' || decisionType === 'rescheduled'
          ? `Nouvelle audience confirmée - Code: ${verificationCode}`
          : `Audience annulée`,
        message: decisionType === 'validated' || decisionType === 'rescheduled'
          ? `Une audience a été confirmée pour ${formatDateForMessage(updateData.scheduled_date)} à ${updateData.scheduled_time}. Code de vérification: ${verificationCode}`
          : `Une audience a été annulée.`,
        includes_verification_code: decisionType !== 'cancelled'
      };

      // Récupérer les IDs des destinataires (assistant VPM, protocole)
      // Priorité à l'assistant VPM
      const { data: assistantVPM } = await (supabaseClient || supabase)
        .from('profiles')
        .select('id')
        .or('role.eq.ass_vpm,role.eq.assistant_vpm,role.ilike.%assistant%vpm%')
        .limit(1);

      // Récupérer les rôles de protocole dynamiquement
      const protocolRoles = rolesCache
        .filter(r => r.is_active && (r.code.includes('protocole') || r.code.includes('accueil')))
        .map(r => r.code);

      const { data: protocolAgents } = await (supabaseClient || supabase)
        .from('profiles')
        .select('id')
        .in('role', protocolRoles.length > 0 ? protocolRoles : ['agent_accueil']) // Fallback
        .limit(1);

      // Notifier l'assistant VPM en priorité
      if (assistantVPM && assistantVPM.length > 0) {
        assistantNotification.recipient_id = assistantVPM[0].id;
        assistantNotification.recipient_role = 'assistant_vpm';
        await (supabaseClient || supabase).from('audience_notifications').insert([assistantNotification]);
      } else if (protocolAgents && protocolAgents.length > 0) {
        // Fallback sur les agents protocole si pas d'assistant VPM
        assistantNotification.recipient_id = protocolAgents[0].id;
        await (supabaseClient || supabase).from('audience_notifications').insert([assistantNotification]);
      }

      // Notifier le protocole
      if (protocolAgents && protocolAgents.length > 0) {
        protocolNotification.recipient_id = protocolAgents[0].id;
        await (supabaseClient || supabase).from('audience_notifications').insert([protocolNotification]);
      }

      // Succès
      if (onSuccess) onSuccess();
      if (onClose) onClose();
    } catch (err) {
      console.error('Erreur décision VPM:', err);
      setError(err.message || 'Erreur lors de la prise de décision');
    } finally {
      setLoading(false);
    }
  };

  const formatDateForMessage = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const modalTitle =
    isRescheduling || decisionType === 'rescheduled'
      ? "Reprogrammer l'audience"
      : "Décision sur la Demande d'Audience";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h2 className="text-xl font-bold text-gray-800">
              {modalTitle}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          <ErrorModal
            isOpen={!!error}
            title="Erreur"
            message={error}
            type="error"
            onClose={() => setError('')}
            buttonText="Fermer"
          />

          {/* Informations de la demande */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-gray-800 mb-2">Demandeur</h3>
            <p className="text-gray-700">
              {audience?.requester_title || ''} {audience?.requester_name}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              Service: {audience?.service_name}
            </p>
            <p className="text-sm text-gray-600">
              Objet: {audience?.subject}
            </p>
            {isRescheduling && audience?.scheduled_date && audience?.scheduled_time && (
              <div className="mt-3 pt-3 border-t border-gray-300">
                <p className="text-sm font-semibold text-gray-700">Date actuelle programmée :</p>
                <p className="text-sm text-gray-600">
                  {new Date(audience.scheduled_date).toLocaleDateString('fr-FR', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })} à {audience.scheduled_time}
                </p>
              </div>
            )}
          </div>

          {/* Sélection du type de décision */}
          {!decisionType && !isRescheduling && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-4">Choisir une action</h3>
              <div className="grid grid-cols-1 gap-3">
                <button
                  onClick={() => setDecisionType('validated')}
                  className="p-4 bg-green-50 border-2 border-green-200 rounded-lg hover:bg-green-100 transition-colors text-left"
                >
                  <div className="flex items-center">
                    <i className="fas fa-check-circle text-green-600 text-2xl mr-3"></i>
                    <div>
                      <div className="font-semibold text-green-800">Valider</div>
                      <div className="text-sm text-green-600">Valider la demande et programmer l'audience</div>
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setDecisionType('cancelled')}
                  className="p-4 bg-red-50 border-2 border-red-200 rounded-lg hover:bg-red-100 transition-colors text-left"
                >
                  <div className="flex items-center">
                    <i className="fas fa-times-circle text-red-600 text-2xl mr-3"></i>
                    <div>
                      <div className="font-semibold text-red-800">Annuler</div>
                      <div className="text-sm text-red-600">Refuser la demande d'audience</div>
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setDecisionType('rescheduled')}
                  className="p-4 bg-orange-50 border-2 border-orange-200 rounded-lg hover:bg-orange-100 transition-colors text-left"
                >
                  <div className="flex items-center">
                    <i className="fas fa-calendar-alt text-orange-600 text-2xl mr-3"></i>
                    <div>
                      <div className="font-semibold text-orange-800">Reporter</div>
                      <div className="text-sm text-orange-600">Reprogrammer l'audience à une autre date</div>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Formulaire selon le type de décision */}
          {decisionType && (
            <form onSubmit={handleSubmit}>
              {decisionType === 'validated' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date de l'audience *
                    </label>
                    <input
                      type="date"
                      value={formData.scheduled_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduled_date: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Heure de l'audience *
                    </label>
                    <input
                      type="time"
                      value={formData.scheduled_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduled_time: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      required
                    />
                  </div>
                </div>
              )}

              {decisionType === 'cancelled' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Raison de l'annulation *
                  </label>
                  <textarea
                    value={formData.cancellation_reason}
                    onChange={(e) => setFormData(prev => ({ ...prev, cancellation_reason: e.target.value }))}
                    rows="4"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Indiquez la raison de l'annulation..."
                    required
                  />
                </div>
              )}

              {decisionType === 'rescheduled' && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                    <p className="text-sm text-blue-800">
                      <strong>Date actuelle:</strong> {audience?.scheduled_date ? formatDateForMessage(audience.scheduled_date) : 'Non programmée'} à {audience?.scheduled_time || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nouvelle date *
                    </label>
                    <input
                      type="date"
                      value={formData.new_scheduled_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, new_scheduled_date: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nouvelle heure *
                    </label>
                    <input
                      type="time"
                      value={formData.new_scheduled_time}
                      onChange={(e) => setFormData(prev => ({ ...prev, new_scheduled_time: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Motif du report *
                    </label>
                    <textarea
                      value={formData.reschedule_reason}
                      onChange={(e) => setFormData(prev => ({ ...prev, reschedule_reason: e.target.value }))}
                      rows="4"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="Indiquez le motif du report..."
                      required
                    />
                  </div>
                </div>
              )}

              {/* Boutons */}
              <div className="flex gap-3 justify-end mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setDecisionType(null);
                    setFormData({
                      scheduled_date: '',
                      scheduled_time: '',
                      cancellation_reason: '',
                      reschedule_reason: '',
                      new_scheduled_date: '',
                      new_scheduled_time: ''
                    });
                  }}
                  className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Traitement...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check mr-2"></i>
                      Confirmer la décision
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default VPMAudienceDecisionModal;

