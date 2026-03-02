import React from 'react';
import useRealtimeNotifications from '../../hooks/useRealtimeNotifications';

/**
 * Composant badge pour afficher le nombre de notifications non lues
 * Utilisé dans la navigation
 */
const NotificationBadge = ({ profile, supabaseClient, className = '' }) => {
  const { unreadCount } = useRealtimeNotifications(profile, supabaseClient);

  if (unreadCount === 0) return null;

  return (
    <span className={`absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center ${className}`}>
      {unreadCount > 9 ? '9+' : unreadCount}
    </span>
  );
};

export default NotificationBadge;

