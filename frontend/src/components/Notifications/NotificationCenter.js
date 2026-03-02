import React, { useState } from 'react';
import useRealtimeNotifications from '../../hooks/useRealtimeNotifications';
import StatusModal from '../Common/StatusModal';

const NotificationCenter = ({ profile, supabaseClient }) => {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh,
  } = useRealtimeNotifications(profile, supabaseClient);

  const [statusModal, setStatusModal] = useState({ 
    isOpen: false, 
    type: 'success', 
    title: '', 
    message: '' 
  });

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markAsRead(notificationId);
    } catch (err) {
      setStatusModal({
        isOpen: true,
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de marquer la notification comme lue.'
      });
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      setStatusModal({
        isOpen: true,
        type: 'success',
        title: 'Succès',
        message: 'Toutes les notifications ont été marquées comme lues.'
      });
    } catch (err) {
      setStatusModal({
        isOpen: true,
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de marquer toutes les notifications comme lues.'
      });
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      await deleteNotification(notificationId);
    } catch (err) {
      setStatusModal({
        isOpen: true,
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de supprimer la notification.'
      });
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      official_audience_assigned: 'fa-user-check',
      official_audience_programmed: 'fa-calendar-check',
      official_audience_letter_ready: 'fa-envelope',
      audience_decision_made: 'fa-gavel',
      audience_message_ready: 'fa-comments',
      audience_message_sent: 'fa-paper-plane',
      visitor_registered: 'fa-user-plus',
      visitor_checked_in: 'fa-check-circle',
      system_alert: 'fa-exclamation-triangle',
      task_assigned: 'fa-tasks',
      document_shared: 'fa-file-alt',
    };
    return icons[type] || 'fa-bell';
  };

  const getNotificationColor = (type, priority) => {
    if (priority === 'urgent') return 'text-red-600 bg-red-50 border-red-200';
    if (priority === 'high') return 'text-orange-600 bg-orange-50 border-orange-200';
    if (priority === 'normal') return 'text-blue-600 bg-blue-50 border-blue-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes} minute${minutes > 1 ? 's' : ''}`;
    if (hours < 24) return `Il y a ${hours} heure${hours > 1 ? 's' : ''}`;
    if (days < 7) return `Il y a ${days} jour${days > 1 ? 's' : ''}`;
    
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          <i className="fas fa-bell mr-2 text-primary"></i>
          Centre de Notifications
          {unreadCount > 0 && (
            <span className="ml-3 bg-red-500 text-white text-sm px-3 py-1 rounded-full">
              {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
            </span>
          )}
        </h1>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors flex items-center"
          >
            <i className="fas fa-check-double mr-2"></i>
            Tout marquer comme lu
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des notifications...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <i className="fas fa-bell-slash text-4xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Aucune notification</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`bg-white rounded-lg shadow p-4 border-l-4 ${
                notification.is_read 
                  ? 'border-gray-300 opacity-75' 
                  : getNotificationColor(notification.notification_type, notification.priority)
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <i className={`fas ${getNotificationIcon(notification.notification_type)} text-lg ${
                      notification.is_read ? 'text-gray-400' : 'text-primary'
                    }`}></i>
                    <h3 className={`font-semibold ${notification.is_read ? 'text-gray-600' : 'text-gray-900'}`}>
                      {notification.title}
                    </h3>
                    {!notification.is_read && (
                      <span className="bg-primary text-white text-xs px-2 py-1 rounded-full">
                        Nouveau
                      </span>
                    )}
                    {notification.priority === 'urgent' && (
                      <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                        Urgent
                      </span>
                    )}
                  </div>
                  <p className="text-gray-700 mb-2 ml-8">{notification.message}</p>
                  <div className="flex items-center gap-4 text-sm text-gray-500 ml-8">
                    <span>{formatDate(notification.created_at)}</span>
                    {notification.related_entity_id && (
                      <button
                        onClick={() => {
                          // Naviguer vers l'entité concernée si nécessaire
                          if (notification.related_entity_type === 'audience_request') {
                            // TODO: Naviguer vers l'audience
                            console.log('Navigate to audience:', notification.related_entity_id);
                          }
                        }}
                        className="text-primary hover:underline"
                      >
                        <i className="fas fa-external-link-alt mr-1"></i>
                        Voir les détails
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  {!notification.is_read && (
                    <button
                      onClick={() => handleMarkAsRead(notification.id)}
                      className="text-gray-400 hover:text-primary"
                      title="Marquer comme lu"
                    >
                      <i className="fas fa-check"></i>
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(notification.id)}
                    className="text-gray-400 hover:text-red-600"
                    title="Supprimer"
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <StatusModal
        isOpen={statusModal.isOpen}
        type={statusModal.type}
        title={statusModal.title}
        message={statusModal.message}
        onClose={() => setStatusModal({ ...statusModal, isOpen: false })}
      />
    </div>
  );
};

export default NotificationCenter;
