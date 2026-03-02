import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { generateWhatsAppUrl } from '../../services/messageTemplateService';
import ErrorModal from '../Common/ErrorModal';
import { fetchRoles, isAssistantVPMRole, isChefProtocoleRole } from '../../services/roleService';
import VPMAssistantChat from './VPMAssistantChat';
import VPMReminder from './VPMReminder';
import AudienceList from './AudienceList';

/**
 * Interface pour l'assistant/parsec pour réviser et envoyer les messages
 * Les messages sont générés automatiquement, l'assistant peut les ajuster avant envoi
 */
const AssistantMessageReview = ({ profile, supabaseClient }) => {
  const [activeTab, setActiveTab] = useState('messages'); // 'audiences', 'messages', 'chat', 'reminders'
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [editedContent, setEditedContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [rolesCache, setRolesCache] = useState([]);

  useEffect(() => {
    // Charger les rôles pour les vérifications
    fetchRoles().then(setRolesCache).catch(console.error);
  }, []);

  // Vérifier les permissions pour accéder à l'interface
  const hasPermission = () => {
    if (!profile?.role) return false;

    // Vérifier si c'est l'assistant VPM
    if (isAssistantVPMRole(profile.role, rolesCache, profile)) {
      return true;
    }

    if (rolesCache.length === 0) {
      // Fallback si les rôles ne sont pas encore chargés
      const roleCode = profile.role.toLowerCase();
      return roleCode.includes('accueil') ||
        roleCode.includes('protocole') ||
        roleCode.includes('admin') ||
        roleCode.includes('chef');
    }
    const role = rolesCache.find(r => r.code === profile.role && r.is_active);
    if (!role) return false;
    return role.code.includes('accueil') ||
      role.code.includes('protocole') ||
      role.code.includes('admin') ||
      role.code.includes('chef');
  };

  // Vérifier si l'utilisateur peut envoyer des messages WhatsApp (seul chef_protocole)
  const canSendWhatsApp = () => {
    if (!profile?.role) return false;
    return isChefProtocoleRole(profile.role, rolesCache);
  };

  useEffect(() => {
    if (hasPermission()) {
      fetchMessages();
    }
  }, [profile, rolesCache]);

  const fetchMessages = async () => {
    setLoading(true);
    setError('');

    try {
      // Récupérer les messages en attente de révision ou révisés mais non envoyés
      const client = supabaseClient || supabase;
      
      // Première tentative : récupérer avec les relations imbriquées
      let { data, error: queryError } = await client
        .from('audience_messages')
        .select(`
          *,
          decision:audience_decisions (
            *,
            audience_request:audience_requests (
              id,
              requester_name,
              requester_title,
              requester_whatsapp,
              requester_email,
              requester_phone,
              service_name,
              subject,
              scheduled_date,
              scheduled_time
            )
          )
        `)
        .in('status', ['generated', 'reviewed'])
        .order('created_at', { ascending: false });

      // Si la requête réussit, enrichir avec les données de audience_requests directement
      if (!queryError && data) {
        // Récupérer tous les audience_request_id uniques
        const audienceRequestIds = [...new Set(data.map(msg => msg.audience_request_id).filter(Boolean))];
        
        if (audienceRequestIds.length > 0) {
          const { data: audienceRequests, error: arError } = await client
            .from('audience_requests')
            .select('id, requester_name, requester_title, requester_whatsapp, requester_email, requester_phone, service_name, subject, scheduled_date, scheduled_time')
            .in('id', audienceRequestIds);

          if (!arError && audienceRequests) {
            // Créer un map pour un accès rapide
            const audienceRequestMap = new Map(audienceRequests.map(ar => [ar.id, ar]));
            
            // Enrichir chaque message avec les données directes
            data = data.map(msg => ({
              ...msg,
              direct_audience_request: audienceRequestMap.get(msg.audience_request_id) || null
            }));
          }
        }
      }

      if (queryError) {
        console.error('Erreur query messages:', queryError);
        throw queryError;
      }

      console.log('Messages récupérés:', data?.length || 0, data);
      setMessages(data || []);
    } catch (err) {
      console.error('Erreur récupération messages:', err);
      setError(err.message || 'Erreur lors du chargement des messages');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMessage = (message) => {
    setSelectedMessage(message);
    setEditedContent(message.message_content_final || message.message_content);
  };

  const handleSave = async () => {
    if (!selectedMessage) return;

    setSaving(true);
    setError('');

    try {
      const client = supabaseClient || supabase;
      const { error: updateError } = await client
        .from('audience_messages')
        .update({
          message_content_final: editedContent,
          status: 'reviewed',
          reviewed_by: profile.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', selectedMessage.id);

      if (updateError) throw updateError;

      // Rafraîchir la liste
      await fetchMessages();
      setSelectedMessage(null);
      setEditedContent('');
    } catch (err) {
      console.error('Erreur sauvegarde:', err);
      setError(err.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenWhatsApp = async (message) => {
    // Essayer d'abord via la relation directe, puis via decision
    let audienceRequest = message.direct_audience_request || message.audience_request || message.decision?.audience_request;
    let whatsappNumber = audienceRequest?.requester_whatsapp;

    // Si le numéro n'est pas disponible, récupérer directement depuis la base de données
    if (!whatsappNumber && message.audience_request_id) {
      try {
        const client = supabaseClient || supabase;
        const { data, error } = await client
          .from('audience_requests')
          .select('requester_whatsapp, requester_name')
          .eq('id', message.audience_request_id)
          .single();

        if (!error && data) {
          whatsappNumber = data.requester_whatsapp;
          console.log('Numéro WhatsApp récupéré depuis la base de données:', whatsappNumber);
        } else {
          console.error('Erreur lors de la récupération du numéro WhatsApp:', error);
        }
      } catch (err) {
        console.error('Erreur lors de la récupération du numéro WhatsApp:', err);
      }
    }

    if (!whatsappNumber) {
      console.error('Numéro WhatsApp non disponible pour le message:', message);
      console.error('Structure du message:', {
        has_direct_audience_request: !!message.direct_audience_request,
        has_audience_request: !!message.audience_request,
        has_decision: !!message.decision,
        has_decision_audience_request: !!message.decision?.audience_request,
        audience_request_id: message.audience_request_id
      });
      setError('Numéro WhatsApp non disponible. Veuillez vérifier que le numéro a été enregistré lors de la demande d\'audience.');
      return;
    }

    const phoneNumber = whatsappNumber;
    const messageText = message.message_content_final || message.message_content;
    const whatsappUrl = generateWhatsAppUrl(phoneNumber, messageText);

    window.open(whatsappUrl, '_blank');
  };

  const handleMarkAsSent = async (messageId) => {
    try {
      const client = supabaseClient || supabase;
      const { error } = await client
        .from('audience_messages')
        .update({
          status: 'sent',
          whatsapp_sent: true,
          whatsapp_sent_at: new Date().toISOString(),
          whatsapp_phone_number: (selectedMessage?.direct_audience_request || selectedMessage?.audience_request || selectedMessage?.decision?.audience_request)?.requester_whatsapp
        })
        .eq('id', messageId);

      if (error) throw error;

      // Mettre à jour l'audience pour indiquer que le message est envoyé
      // Cela déclenchera automatiquement la création du visiteur via le trigger
      if (selectedMessage?.audience_request_id) {
        const { error: audienceError } = await client
          .from('audience_requests')
          .update({
            whatsapp_message_sent: true,
            whatsapp_sent_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', selectedMessage.audience_request_id);

        if (audienceError) {
          console.warn('Erreur lors de la mise à jour de l\'audience:', audienceError);
          // Ne pas bloquer si l'audience ne peut pas être mise à jour
        }
      }

      // Créer une notification pour le protocole
      if (selectedMessage) {
        const notification = {
          decision_id: selectedMessage.decision_id,
          audience_request_id: selectedMessage.audience_request_id,
          recipient_role: 'protocol',
          notification_type: 'message_sent',
          title: 'Message envoyé au demandeur',
          message: `Le message a été envoyé via WhatsApp à ${selectedMessage.decision?.audience_request?.requester_name}. Le visiteur a été ajouté à la liste des visiteurs du jour.`,
          includes_verification_code: false
        };

        // Récupérer un agent protocole (dynamique)
        const protocolRoles = rolesCache
          .filter(r => r.is_active && (r.code.includes('protocole') || r.code.includes('accueil')))
          .map(r => r.code);

        const { data: assistants } = await client
          .from('profiles')
          .select('id')
          .in('role', protocolRoles.length > 0 ? protocolRoles : ['agent_accueil']) // Fallback
          .limit(1);

        if (assistants && assistants.length > 0) {
          notification.recipient_id = assistants[0].id;
          await client.from('audience_notifications').insert([notification]);
        }
      }

      await fetchMessages();
      setSelectedMessage(null);
    } catch (err) {
      console.error('Erreur marquer comme envoyé:', err);
      setError(err.message || 'Erreur lors de la mise à jour');
    }
  };

  const getMessageTypeLabel = (type) => {
    const labels = {
      validation: 'Validation',
      cancellation: 'Annulation',
      reschedule: 'Report'
    };
    return labels[type] || type;
  };

  const getMessageTypeColor = (type) => {
    const colors = {
      validation: 'bg-green-100 text-green-800',
      cancellation: 'bg-red-100 text-red-800',
      reschedule: 'bg-orange-100 text-orange-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  if (!hasPermission()) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-800">
          <i className="fas fa-lock mr-2"></i>
          Vous n'avez pas les permissions nécessaires pour accéder à cette fonctionnalité.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Assistant VPM
        </h2>
        <p className="text-gray-600">
          Gérer les audiences, réviser les messages et communiquer avec le VPM
        </p>
      </div>

      {/* Onglets de navigation */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex space-x-1">
          <button
            onClick={() => setActiveTab('audiences')}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === 'audiences'
                ? 'bg-primary text-white border-b-2 border-primary'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <i className="fas fa-handshake mr-2"></i>
            Audiences
          </button>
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
        </nav>
      </div>

      {/* Contenu selon l'onglet actif */}
      {activeTab === 'audiences' ? (
        <AudienceList profile={profile} supabaseClient={supabaseClient} />
      ) : activeTab === 'chat' ? (
        <VPMAssistantChat profile={profile} supabaseClient={supabaseClient} />
      ) : activeTab === 'reminders' ? (
        <VPMReminder profile={profile} supabaseClient={supabaseClient} />
      ) : (
        <>
      <div className="mb-6">
        <h3 className="text-xl font-bold text-gray-800 mb-2">
          Révision et Envoi des Messages
        </h3>
        <p className="text-gray-600">
          Réviser les messages générés automatiquement et les envoyer via WhatsApp
        </p>
      </div>

      <ErrorModal
        isOpen={!!error}
        title="Erreur"
        message={error}
        type="error"
        onClose={() => setError('')}
        buttonText="Fermer"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Liste des messages */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-800">
              Messages en attente ({messages.length})
            </h3>
          </div>
          <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center">
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Chargement...
              </div>
            ) : messages.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                Aucun message en attente
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  onClick={() => handleSelectMessage(message)}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${selectedMessage?.id === message.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                    }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      {(() => {
                        const audienceRequest = message.direct_audience_request || message.audience_request || message.decision?.audience_request;
                        return (
                          <>
                            <div className="font-medium text-gray-900">
                              {audienceRequest?.requester_title || ''}{' '}
                              {audienceRequest?.requester_name || 'Nom non disponible'}
                            </div>
                            <div className="text-sm text-gray-600">
                              {audienceRequest?.service_name || 'Service non disponible'}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getMessageTypeColor(message.message_type)}`}>
                      {getMessageTypeLabel(message.message_type)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Code: {message.verification_code} |
                    Statut: {message.status === 'generated' ? 'Généré' : 'Révisé'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Éditeur de message */}
        <div className="bg-white rounded-lg shadow">
          {selectedMessage ? (
            <div className="p-4">
              <div className="mb-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-gray-800">Réviser le message</h3>
                  <button
                    onClick={() => {
                      setSelectedMessage(null);
                      setEditedContent('');
                    }}
                    className="text-gray-400 hover:text-gray-600 p-1"
                    title="Fermer"
                  >
                    <i className="fas fa-times text-lg"></i>
                  </button>
                </div>
                <div className="text-sm text-gray-600 mb-4">
                  {(() => {
                    const audienceRequest = selectedMessage.direct_audience_request || selectedMessage.audience_request || selectedMessage.decision?.audience_request;
                    return (
                      <>
                        <p><strong>Destinataire:</strong> {audienceRequest?.requester_name || 'Non disponible'}</p>
                        <p><strong>WhatsApp:</strong> {audienceRequest?.requester_whatsapp || 'Non disponible'}</p>
                        <p><strong>Code de vérification:</strong> {selectedMessage.verification_code}</p>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contenu du message
                </label>
                <textarea
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  rows="12"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none font-mono text-sm"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Sauvegarde...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-save mr-2"></i>
                      Sauvegarder
                    </>
                  )}
                </button>
                {canSendWhatsApp() ? (
                  <button
                    onClick={() => handleOpenWhatsApp(selectedMessage)}
                    className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center justify-center"
                  >
                    <i className="fab fa-whatsapp mr-2"></i>
                    Ouvrir WhatsApp
                  </button>
                ) : (
                  <div className="flex-1 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg flex items-center justify-center border border-gray-300">
                    <i className="fas fa-lock mr-2"></i>
                    Chef de protocole uniquement
                  </div>
                )}
              </div>

              {selectedMessage.status === 'reviewed' && canSendWhatsApp() && (
                <button
                  onClick={() => handleMarkAsSent(selectedMessage.id)}
                  className="w-full mt-3 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
                >
                  <i className="fas fa-check mr-2"></i>
                  Marquer comme envoyé
                </button>
              )}

              {selectedMessage.status === 'reviewed' && !canSendWhatsApp() && (
                <div className="w-full mt-3 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-blue-800 text-sm">
                    <i className="fas fa-info-circle mr-2"></i>
                    Seul le chef de protocole peut envoyer les messages WhatsApp. Vous pouvez réviser et sauvegarder les messages, mais l'envoi sera effectué par le chef de protocole.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 text-center text-gray-500">
              <i className="fas fa-inbox text-4xl mb-4"></i>
              <p>Sélectionnez un message pour le réviser</p>
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default AssistantMessageReview;

