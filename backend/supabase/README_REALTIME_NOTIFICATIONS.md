# 🔔 Système de Notifications en Temps Réel

## 📋 Vue d'ensemble

Ce système implémente des notifications en temps réel pour tout le système TriGest-VPM en utilisant Supabase Realtime. Les notifications sont automatiquement envoyées lors d'événements importants, notamment pour les audiences officielles.

## 🚀 Installation

### 1. Exécuter la migration SQL

```bash
# Dans Supabase Dashboard > SQL Editor
# Exécuter le fichier: migration_add_realtime_notifications.sql
```

### 2. Activer Supabase Realtime

Dans le Supabase Dashboard :

1. Aller dans **Database** > **Replication**
2. Trouver la table `system_notifications`
3. Activer la réplication (toggle ON)
4. Vérifier que les événements `INSERT`, `UPDATE`, `DELETE` sont activés

**OU** via SQL :

```sql
-- Activer Realtime pour la table system_notifications
ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;
```

### 3. Vérifier la configuration

```sql
-- Vérifier que Realtime est activé
SELECT * FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' 
AND tablename = 'system_notifications';
```

## 📊 Structure

### Table `system_notifications`

- `id` : UUID unique
- `recipient_id` : ID du destinataire (profile)
- `notification_type` : Type de notification
- `title` : Titre de la notification
- `message` : Message de la notification
- `related_entity_type` : Type d'entité liée (ex: 'audience_request')
- `related_entity_id` : ID de l'entité liée
- `metadata` : Métadonnées JSONB
- `priority` : Priorité (low, normal, high, urgent)
- `is_read` : Statut de lecture
- `read_at` : Date de lecture
- `created_at` : Date de création

### Types de notifications

#### Audiences officielles
- `official_audience_assigned` : Audience assignée à l'assistant VPM
- `official_audience_programmed` : Audience programmée (notifie le secab)
- `official_audience_letter_ready` : Lettre rédigée (notifie le dircab)

#### Audiences normales
- `audience_decision_made` : Décision prise par le VPM
- `audience_message_ready` : Message prêt pour l'assistant
- `audience_message_sent` : Message envoyé

#### Autres
- `visitor_registered` : Visiteur enregistré
- `visitor_checked_in` : Visiteur arrivé
- `system_alert` : Alerte système
- `task_assigned` : Tâche assignée
- `document_shared` : Document partagé

## 🔄 Workflow des notifications automatiques

### 1. Audience officielle assignée

**Déclencheur** : Quand le dircab assigne une audience à l'assistant VPM

**Notification** :
- **Destinataire** : Assistant VPM assigné
- **Type** : `official_audience_assigned`
- **Priorité** : `high`
- **Message** : "Une audience officielle vous a été assignée par le Directeur de Cabinet..."

### 2. Audience officielle programmée

**Déclencheur** : Quand l'assistant VPM programme une audience

**Notification** :
- **Destinataire** : Secab (celui qui a enregistré l'audience)
- **Type** : `official_audience_programmed`
- **Priorité** : `high`
- **Message** : "L'audience officielle de [nom] a été programmée pour le [date] à [heure]. Veuillez rédiger la lettre de réponse."

### 3. Lettre rédigée

**Déclencheur** : Quand le secab marque la lettre comme "rédigée"

**Notification** :
- **Destinataire** : Tous les dircabs
- **Type** : `official_audience_letter_ready`
- **Priorité** : `normal`
- **Message** : "La lettre de réponse pour l'audience de [nom] a été rédigée par [secab]."

## 💻 Utilisation dans le frontend

### Hook React

```javascript
import useRealtimeNotifications from '../hooks/useRealtimeNotifications';

const MyComponent = ({ profile }) => {
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useRealtimeNotifications(profile);

  // Utiliser les notifications...
};
```

### Badge de notifications

```javascript
import NotificationBadge from '../components/Common/NotificationBadge';

<NotificationBadge profile={user} />
```

### Centre de notifications

Le composant `NotificationCenter` utilise automatiquement le hook et affiche les notifications en temps réel.

## 🔧 Fonctions SQL disponibles

### Créer une notification

```sql
SELECT create_notification(
  'recipient_id'::uuid,
  'notification_type'::text,
  'Titre'::text,
  'Message'::text,
  'related_entity_type'::text,  -- optionnel
  'related_entity_id'::uuid,     -- optionnel
  '{}'::jsonb,                   -- metadata optionnel
  'normal'::text                 -- priority optionnel
);
```

### Marquer comme lu

```sql
SELECT mark_notification_as_read('notification_id'::uuid);
```

### Marquer toutes comme lues

```sql
SELECT mark_all_notifications_as_read();
```

### Compter les non lues

```sql
SELECT count_unread_notifications();
```

## 🧪 Tests

### Tester manuellement

1. **Créer une notification de test** :
```sql
SELECT create_notification(
  (SELECT id FROM profiles WHERE email = 'test@example.com'),
  'system_alert',
  'Test Notification',
  'Ceci est une notification de test',
  NULL,
  NULL,
  '{}'::jsonb,
  'normal'
);
```

2. **Vérifier dans le frontend** : La notification devrait apparaître instantanément

3. **Tester le workflow complet** :
   - Secab enregistre une audience officielle
   - Dircab assigne à l'assistant VPM → Notification à l'assistant
   - Assistant programme → Notification au secab
   - Secab marque lettre comme rédigée → Notification au dircab

## 📱 Notifications du navigateur

Le système demande automatiquement la permission pour les notifications du navigateur. Les utilisateurs recevront des notifications toast même si l'application n'est pas au premier plan.

## 🔒 Sécurité

- **RLS activé** : Les utilisateurs ne voient que leurs propres notifications
- **Fonctions sécurisées** : Les fonctions utilisent `SECURITY DEFINER` pour les opérations système
- **Validation** : Les types de notifications sont validés par CHECK constraints

## 🐛 Dépannage

### Les notifications ne s'affichent pas en temps réel

1. Vérifier que Realtime est activé dans Supabase Dashboard
2. Vérifier la console du navigateur pour les erreurs
3. Vérifier que le canal est bien souscrit :
```javascript
// Dans la console du navigateur
supabase.channel('notifications:user_id').subscribe()
```

### Les triggers ne se déclenchent pas

1. Vérifier que les triggers existent :
```sql
SELECT * FROM pg_trigger WHERE tgname LIKE '%notify%';
```

2. Vérifier les logs Supabase pour les erreurs de triggers

### Erreurs de permissions

1. Vérifier les politiques RLS :
```sql
SELECT * FROM pg_policies WHERE tablename = 'system_notifications';
```

2. Vérifier que l'utilisateur a les bonnes permissions

## 📝 Notes importantes

- Les notifications sont conservées dans la base de données
- Les notifications non lues sont comptées en temps réel
- Le système supporte jusqu'à 50 notifications affichées (limite configurable)
- Les notifications plus anciennes peuvent être archivées automatiquement (à implémenter)

## 🔮 Améliorations futures

- [ ] Notifications par email (optionnel)
- [ ] Notifications par SMS (optionnel)
- [ ] Préférences de notification par utilisateur
- [ ] Groupement de notifications similaires
- [ ] Archive automatique des anciennes notifications
- [ ] Statistiques de notifications

