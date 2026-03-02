import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../services/supabase';

/**
 * Hook pour gérer les notifications en temps réel
 * Utilise Supabase Realtime pour recevoir les notifications instantanément
 */
const useRealtimeNotifications = (profile, supabaseClient = null) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const client = supabaseClient || supabase;

  // Charger les notifications initiales
  const fetchNotifications = useCallback(async () => {
    if (!profile?.id) return;

    try {
      setLoading(true);
      const { data, error: fetchError } = await client
        .from('system_notifications')
        .select('*')
        .eq('recipient_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(50); // Limiter à 50 dernières notifications

      if (fetchError) throw fetchError;

      setNotifications(data || []);
      
      // Compter les non lues
      const unread = (data || []).filter(n => !n.is_read).length;
      setUnreadCount(unread);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [profile?.id, client]);

  // Compter les notifications non lues
  const fetchUnreadCount = useCallback(async () => {
    if (!profile?.id) return;

    try {
      const { data, error: countError } = await client
        .rpc('count_unread_notifications');

      if (countError) throw countError;

      setUnreadCount(data || 0);
    } catch (err) {
      console.error('Error counting unread notifications:', err);
    }
  }, [profile?.id, client]);

  // Marquer une notification comme lue
  const markAsRead = useCallback(async (notificationId) => {
    try {
      const { error: updateError } = await client
        .from('system_notifications')
        .update({ 
          is_read: true, 
          read_at: new Date().toISOString() 
        })
        .eq('id', notificationId)
        .eq('recipient_id', profile.id);

      if (updateError) throw updateError;

      // Mettre à jour l'état local
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId 
            ? { ...n, is_read: true, read_at: new Date().toISOString() }
            : n
        )
      );

      // Mettre à jour le compteur
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking notification as read:', err);
      throw err;
    }
  }, [profile?.id, client]);

  // Marquer toutes les notifications comme lues
  const markAllAsRead = useCallback(async () => {
    try {
      const { data, error: updateError } = await client
        .rpc('mark_all_notifications_as_read');

      if (updateError) throw updateError;

      // Mettre à jour l'état local
      setNotifications(prev => 
        prev.map(n => ({ ...n, is_read: true, read_at: new Date().toISOString() }))
      );

      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      throw err;
    }
  }, [client]);

  // Supprimer une notification
  const deleteNotification = useCallback(async (notificationId) => {
    try {
      const { error: deleteError } = await client
        .from('system_notifications')
        .delete()
        .eq('id', notificationId)
        .eq('recipient_id', profile.id);

      if (deleteError) throw deleteError;

      // Mettre à jour l'état local
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      // Mettre à jour le compteur si la notification n'était pas lue
      const notification = notifications.find(n => n.id === notificationId);
      if (notification && !notification.is_read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Error deleting notification:', err);
      throw err;
    }
  }, [profile?.id, client, notifications]);

  const fetchNotificationsRef = useRef(fetchNotifications);
  const fetchUnreadCountRef = useRef(fetchUnreadCount);
  fetchNotificationsRef.current = fetchNotifications;
  fetchUnreadCountRef.current = fetchUnreadCount;

  // Écouter les nouvelles notifications en temps réel (deps: profile?.id, client uniquement pour limiter les cycles)
  useEffect(() => {
    if (!profile?.id) return;

    fetchNotificationsRef.current();
    fetchUnreadCountRef.current();

    // Créer le canal Realtime
    const channel = client
      .channel(`notifications:${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'system_notifications',
          filter: `recipient_id=eq.${profile.id}`
        },
        (payload) => {
          console.log('New notification received:', payload.new);
          
          // Ajouter la nouvelle notification en haut de la liste
          setNotifications(prev => [payload.new, ...prev]);
          
          // Incrémenter le compteur si non lue
          if (!payload.new.is_read) {
            setUnreadCount(prev => prev + 1);
            
            // Afficher une notification toast (optionnel)
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(payload.new.title, {
                body: payload.new.message,
                icon: '/logo-kinshasa.png',
                tag: payload.new.id
              });
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'system_notifications',
          filter: `recipient_id=eq.${profile.id}`
        },
        (payload) => {
          console.log('Notification updated:', payload.new);
          
          // Mettre à jour la notification dans la liste
          setNotifications(prev => 
            prev.map(n => n.id === payload.new.id ? payload.new : n)
          );
          
          // Mettre à jour le compteur
          if (payload.new.is_read && !payload.old.is_read) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'system_notifications',
          filter: `recipient_id=eq.${profile.id}`
        },
        (payload) => {
          console.log('Notification deleted:', payload.old);
          
          // Retirer la notification de la liste
          setNotifications(prev => prev.filter(n => n.id !== payload.old.id));
          
          // Mettre à jour le compteur si la notification n'était pas lue
          if (!payload.old.is_read) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('Subscribed to realtime notifications');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('Error subscribing to notifications');
          setError('Erreur de connexion aux notifications en temps réel');
        }
      });

    // Nettoyer la souscription au démontage. Délai court pour limiter
    // l'avertissement "WebSocket closed before connection established".
    return () => {
      const ch = channel;
      setTimeout(() => {
        try {
          client.removeChannel(ch);
        } catch (_) {
          // ignore
        }
      }, 100);
    };
  }, [profile?.id, client]);

  // Demander la permission pour les notifications du navigateur
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh: fetchNotifications,
    refreshUnreadCount: fetchUnreadCount,
  };
};

export default useRealtimeNotifications;

