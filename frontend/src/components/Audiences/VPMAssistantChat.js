import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../services/supabase';
import { isAdminRoleSync, isAssistantVPMRole, fetchRoles } from '../../services/roleService';
import ErrorModal from '../Common/ErrorModal';

/**
 * Composant de chat entre le VPM et son assistant VPM
 * Permet un échange écrit pour les rappels et communications.
 * Optionnellement, peut recevoir un contexte d'audience pour lier les messages.
 */
const VPMAssistantChat = ({ profile, supabaseClient, audienceContext }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [rolesCache, setRolesCache] = useState([]);
  const [hasAccess, setHasAccess] = useState(false);
  const [otherUser, setOtherUser] = useState(null);
  const messagesEndRef = useRef(null);
  const [realtimeSubscription, setRealtimeSubscription] = useState(null);

  useEffect(() => {
    // Charger les rôles et vérifier les permissions
    const checkAccess = async () => {
      try {
        setLoading(true);
        const roles = await fetchRoles();
        setRolesCache(roles);
        const isAdmin = isAdminRoleSync(profile?.role, roles);
        const isAssistantVPM = isAssistantVPMRole(profile?.role, roles, profile);
        setHasAccess(isAdmin || isAssistantVPM);

        if (isAdmin || isAssistantVPM) {
          // Récupérer l'autre utilisateur (VPM ou assistant) en parallèle avec les messages
          const [otherUserResult] = await Promise.allSettled([
            fetchOtherUser(isAdmin),
            fetchMessages() // Charger les messages immédiatement, même sans otherUser
          ]);

          // Si otherUser n'a pas été récupéré, réessayer
          if (!otherUser && otherUserResult.status === 'fulfilled') {
            // otherUser sera mis à jour par fetchOtherUser
          }
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error('Error checking access:', error);
        setHasAccess(false);
        setLoading(false);
      }
    };

    checkAccess();

    return () => {
      // Nettoyer l'abonnement en temps réel
      const client = supabaseClient || supabase;
      if (realtimeSubscription) {
        if (Array.isArray(realtimeSubscription)) {
          realtimeSubscription.forEach(channel => client.removeChannel(channel));
        } else {
          client.removeChannel(realtimeSubscription);
        }
      }
    };
  }, [profile]);

  useEffect(() => {
    // Scroll vers le bas quand de nouveaux messages arrivent
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // S'abonner aux nouveaux messages en temps réel (chat et messages contextuels)
    if (hasAccess && otherUser) {
      const client = supabaseClient || supabase;
      const isVPM = isAdminRoleSync(profile?.role, rolesCache);
      
      // Canal pour les messages de chat
      const chatChannel = client
        .channel('vpm_assistant_chat')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'vpm_assistant_messages',
            filter: `sender_id=eq.${profile.id} OR sender_id=eq.${otherUser.id}`
          },
          (payload) => {
            fetchMessages(); // Rafraîchir les messages
          }
        )
        .subscribe();

      // Canal pour les messages contextuels (audience_messages)
      const contextualChannel = client
        .channel('vpm_assistant_contextual_messages')
        .on(
          'postgres_changes',
          {
            event: '*', // INSERT, UPDATE pour capturer les révisions
            schema: 'public',
            table: 'audience_messages',
            filter: `status=in.(reviewed,sent)`
          },
          (payload) => {
            // Rafraîchir seulement si c'est le VPM qui regarde
            if (isVPM) {
              fetchMessages();
            }
          }
        )
        .subscribe();

      setRealtimeSubscription([chatChannel, contextualChannel]);
      
      return () => {
        client.removeChannel(chatChannel);
        client.removeChannel(contextualChannel);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAccess, otherUser, profile, rolesCache]);

  const fetchOtherUser = async (isVPM) => {
    try {
      if (isVPM) {
        // Si c'est le VPM, récupérer l'assistant VPM par rôle (codes: ass_vpm, assistant_vpm ou nom contenant assistant+vpm)
        const { data, error } = await (supabaseClient || supabase)
          .from('profiles')
          .select('id, full_name, email, role')
          .or('role.eq.ass_vpm,role.eq.assistant_vpm,role.ilike.%assistant%vpm%')
          .limit(1);

        if (error) throw error;
        if (data && data.length > 0) {
          setOtherUser(data[0]);
        }
      } else {
        // Si c'est l'assistant VPM, récupérer le VPM par rôle (admin_national = VPM)
        const { data, error } = await (supabaseClient || supabase)
          .from('profiles')
          .select('id, full_name, email, role')
          .in('role', ['admin_national', 'admin_provincial'])
          .limit(1);

        if (error) throw error;
        if (data && data.length > 0) {
          setOtherUser(data[0]);
        }
      }
    } catch (err) {
      console.error('Erreur récupération autre utilisateur:', err);
    }
  };

  const fetchMessages = async () => {
    try {
      // Ne pas attendre otherUser, charger les messages de l'utilisateur actuel
      // Si otherUser n'est pas encore chargé, on charge quand même (peut être vide)
      if (!profile?.id) {
        setMessages([]);
        setLoading(false);
        return;
      }

      const client = supabaseClient || supabase;

      // Charger les messages de chat
      const chatQuery = client
        .from('vpm_assistant_messages')
        .select(`
          *,
          sender:profiles!vpm_assistant_messages_sender_id_fkey(id, full_name, email, role)
        `)
        .or(`sender_id.eq.${profile.id},recipient_id.eq.${profile.id}`)
        .order('created_at', { ascending: true })
        .limit(100);

      // Charger les messages contextuels (audience_messages) révisés ou envoyés
      // Ces messages sont liés à des audiences et ont été révisés par l'assistant
      const contextualMessagesQuery = client
        .from('audience_messages')
        .select(`
          *,
          decision:audience_decisions(
            *,
            audience_request:audience_requests(
              id,
              requester_name,
              requester_title,
              service_name,
              subject,
              scheduled_date,
              scheduled_time
            )
          )
        `)
        .in('status', ['reviewed', 'sent'])
        .not('reviewed_by', 'is', null)
        .order('created_at', { ascending: true })
        .limit(50);

      // Timeout de 5 secondes
      const timeoutId = setTimeout(() => {
        setMessages([]);
        setLoading(false);
        console.log('Timeout: chargement des messages annulé après 5 secondes');
      }, 5000);

      const [chatData, contextualData] = await Promise.all([chatQuery, contextualMessagesQuery]);

      clearTimeout(timeoutId);

      if (chatData.error) {
        console.error('Erreur query messages chat:', chatData.error);
        if (chatData.error.code === '42501' || chatData.error.message?.includes('permission')) {
          console.warn('Permissions insuffisantes pour charger les messages de chat');
        }
      }

      if (contextualData.error) {
        console.error('Erreur query messages contextuels:', contextualData.error);
      }

      // Combiner les messages
      const allMessages = [];

      // Ajouter les messages de chat
      if (chatData.data) {
        chatData.data.forEach(msg => {
          allMessages.push({
            ...msg,
            message_source: 'chat'
          });
        });
      }

      // Ajouter les messages contextuels (convertis au format chat)
      if (contextualData.data) {
        contextualData.data.forEach(msg => {
          const reviewer = msg.reviewed_by;
          const audience = msg.decision?.audience_request;
          
          // Créer un message contextuel formaté pour le chat avec plus de contexte
          const contextualMessage = {
            id: `contextual_${msg.id}`, // Préfixe pour éviter les conflits
            message_source: 'contextual',
            sender_id: reviewer,
            recipient_id: profile.id, // Le VPM est le destinataire
            message: msg.message_content_final || msg.message_content, // Message principal sans préfixe
            message_type: 'notification',
            audience_request_id: msg.audience_request_id,
            created_at: msg.reviewed_at || msg.created_at,
            sender: null, // Sera rempli si nécessaire
            contextual_data: {
              original_message_id: msg.id,
              audience_id: audience?.id,
              audience_name: audience?.requester_name,
              audience_email: audience?.requester_email,
              audience_phone: audience?.requester_phone,
              service_name: audience?.service_name,
              subject: audience?.subject,
              scheduled_date: audience?.scheduled_date,
              scheduled_time: audience?.scheduled_time,
              scheduled_datetime: audience?.scheduled_datetime,
              message_type: msg.message_type,
              verification_code: msg.verification_code,
              status: msg.status,
              purpose: audience?.purpose
            }
          };

          allMessages.push(contextualMessage);
        });
      }

      // Trier par date
      allMessages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

      setMessages(allMessages);
      setLoading(false);
    } catch (err) {
      console.error('Erreur récupération messages:', err);
      // En cas d'erreur, afficher un message vide plutôt que de bloquer
      setMessages([]);
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !otherUser) return;

    try {
      setSending(true);
      setError('');

      const messageData = {
        sender_id: profile.id,
        recipient_id: otherUser.id,
        message: newMessage.trim(),
        message_type: 'chat',
        audience_request_id: audienceContext?.id || null
      };

      const { error: insertError } = await (supabaseClient || supabase)
        .from('vpm_assistant_messages')
        .insert([messageData]);

      if (insertError) throw insertError;

      setNewMessage('');
      await fetchMessages();
    } catch (err) {
      console.error('Erreur envoi message:', err);
      setError(err.message || 'Erreur lors de l\'envoi du message');
    } finally {
      setSending(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays < 7) return `Il y a ${diffDays} j`;

    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!hasAccess) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-800">
          <i className="fas fa-lock mr-2"></i>
          Vous n'avez pas les permissions nécessaires pour accéder à cette fonctionnalité.
          Seuls le VPM et l'assistant VPM peuvent accéder à cet espace d'échange.
        </p>
      </div>
    );
  }

  if (!otherUser) {
    return (
      <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-yellow-800">
          <i className="fas fa-exclamation-triangle mr-2"></i>
          {isAdminRoleSync(profile?.role, rolesCache)
            ? 'Aucun assistant VPM trouvé dans le système.'
            : 'Aucun VPM trouvé dans le système.'}
        </p>
      </div>
    );
  }

  const isVPM = isAdminRoleSync(profile?.role, rolesCache);

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="p-3 sm:p-6 border-b bg-white shadow-sm">
        <h2 className="text-base sm:text-2xl font-bold text-gray-800 mb-0.5 sm:mb-1 truncate">
          Échange avec {otherUser.full_name}
        </h2>
        <p className="text-xs sm:text-sm text-gray-600 truncate">
          {isVPM ? 'Assistant VPM' : 'VPM'} • {otherUser.email}
        </p>
        {audienceContext && (
          <p className="mt-1 text-[11px] sm:text-xs text-primary-700 truncate">
            <i className="fas fa-info-circle mr-1" />
            Contexte : {audienceContext.requester_name} •{' '}
            {audienceContext.service_name} •{' '}
            {audienceContext.scheduled_date || 'Date à définir'}
          </p>
        )}
      </div>

      <ErrorModal
        isOpen={!!error}
        title="Erreur"
        message={error}
        type="error"
        onClose={() => setError('')}
        buttonText="Fermer"
      />

      {/* Zone de messages */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3 sm:space-y-4">
        {loading ? (
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-3xl sm:text-4xl text-primary mb-4"></i>
            <p className="text-sm sm:text-base text-gray-600">Chargement des messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <i className="fas fa-comments text-3xl sm:text-4xl text-gray-400 mb-4"></i>
            <p className="text-sm sm:text-base text-gray-600">Aucun message. Commencez la conversation !</p>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {messages.map((message) => {
              const isOwnMessage = message.sender_id === profile.id;
              const isContextual = message.message_source === 'contextual';
              
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-md rounded-2xl px-4 py-2 sm:px-5 sm:py-3 shadow-sm ${
                      isOwnMessage
                        ? 'bg-primary text-white rounded-br-none'
                        : isContextual
                        ? 'bg-blue-50 text-gray-800 border-2 border-blue-200 rounded-bl-none'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                    }`}
                  >
                    {isContextual && (
                      <div className="mb-3 pb-3 border-b-2 border-blue-300 bg-blue-50 -mx-2 px-2 py-2 rounded-t-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <i className="fas fa-info-circle text-blue-600"></i>
                          <span className="text-xs font-bold text-blue-800">
                            📋 Message contextuel - Audience
                          </span>
                        </div>
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <i className="fas fa-user text-blue-600 w-4"></i>
                            <span className="font-semibold text-blue-900">{message.contextual_data?.audience_name || 'Non spécifié'}</span>
                          </div>
                          {message.contextual_data?.subject && (
                            <div className="flex items-center gap-2">
                              <i className="fas fa-tag text-blue-600 w-4"></i>
                              <span className="text-blue-800">{message.contextual_data.subject}</span>
                            </div>
                          )}
                          {message.contextual_data?.service_name && (
                            <div className="flex items-center gap-2">
                              <i className="fas fa-building text-blue-600 w-4"></i>
                              <span className="text-blue-800">{message.contextual_data.service_name}</span>
                            </div>
                          )}
                          {(message.contextual_data?.scheduled_date || message.contextual_data?.scheduled_time) && (
                            <div className="flex items-center gap-2">
                              <i className="fas fa-calendar-alt text-blue-600 w-4"></i>
                              <span className="text-blue-800">
                                {message.contextual_data.scheduled_date || 'Date non définie'}
                                {message.contextual_data.scheduled_time && ` à ${message.contextual_data.scheduled_time}`}
                              </span>
                            </div>
                          )}
                          {message.contextual_data?.verification_code && (
                            <div className="flex items-center gap-2">
                              <i className="fas fa-key text-blue-600 w-4"></i>
                              <span className="font-mono font-semibold text-blue-900">Code: {message.contextual_data.verification_code}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    <div className={`text-xs sm:text-sm font-medium mb-1 ${isOwnMessage ? 'text-primary-100' : isContextual ? 'text-blue-700' : 'text-gray-500'}`}>
                      {isOwnMessage ? 'Vous' : isContextual ? 'Assistant VPM' : message.sender?.full_name || 'Expéditeur'}
                    </div>
                    <div className={`text-sm sm:text-base whitespace-pre-wrap leading-relaxed ${isContextual ? 'text-gray-800' : ''}`}>
                      {message.message}
                    </div>
                    <div className={`text-[10px] sm:text-xs mt-1 text-right ${isOwnMessage ? 'text-primary-100' : isContextual ? 'text-blue-600' : 'text-gray-400'}`}>
                      {formatDate(message.created_at)}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Zone de saisie */}
      <div className="p-2 sm:p-6 bg-white border-t">
        <form onSubmit={handleSendMessage} className="flex gap-2 sm:gap-3 items-end">
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Tapez votre message..."
            rows="1"
            className="flex-1 px-4 py-3 text-sm sm:text-base border border-gray-300 rounded-2xl focus:ring-2 focus:ring-primary focus:border-primary outline-none resize-none min-h-[44px] max-h-32"
            disabled={sending}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            className="w-11 h-11 sm:w-auto sm:h-auto sm:px-6 sm:py-3 bg-primary text-white rounded-full sm:rounded-xl hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-sm"
          >
            {sending ? (
              <i className="fas fa-spinner fa-spin"></i>
            ) : (
              <i className="fas fa-paper-plane text-sm sm:text-base"></i>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default VPMAssistantChat;

