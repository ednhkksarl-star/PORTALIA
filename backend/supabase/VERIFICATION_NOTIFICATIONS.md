# 🔔 Vérification du Système de Notifications

## ✅ Checklist de Vérification

### 1. Activation de Supabase Realtime

**IMPORTANT** : Supabase Realtime doit être activé pour que les notifications fonctionnent en temps réel.

#### Vérification dans Supabase Dashboard :
1. Allez dans **Database** → **Replication**
2. Vérifiez que la table `system_notifications` est activée pour la réplication
3. Si ce n'est pas le cas, activez-la en cliquant sur le bouton "Enable"

#### Activation via SQL :
```sql
-- Activer Realtime pour system_notifications
ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;
```

**Script disponible** : `ACTIVER_REALTIME_SIMPLE.sql`

---

### 2. Vérification des Triggers

Les triggers suivants doivent être créés dans la base de données :

#### ✅ Trigger 1 : Notification à l'assistant VPM lors de l'assignation
- **Fonction** : `notify_assistant_on_audience_assignment()`
- **Trigger** : `trigger_notify_assistant_on_assignment`
- **Table** : `audience_requests`
- **Événement** : `AFTER UPDATE` quand `assigned_to` change

#### ✅ Trigger 2 : Notification au Secab lors de la programmation
- **Fonction** : `notify_secab_on_audience_programmed()`
- **Trigger** : `trigger_notify_secab_on_programmed`
- **Table** : `audience_requests`
- **Événement** : `AFTER UPDATE` quand `status` devient `'programmee'`

#### ✅ Trigger 3 : Notification au Dircab lors de la rédaction de la lettre
- **Fonction** : `notify_dircab_on_letter_ready()`
- **Trigger** : `trigger_notify_dircab_on_letter_ready`
- **Table** : `audience_requests`
- **Événement** : `AFTER UPDATE` quand `letter_status` devient `'redigee'`

#### Vérification SQL :
```sql
-- Vérifier que les triggers existent
SELECT 
  trigger_name, 
  event_object_table, 
  action_statement 
FROM information_schema.triggers 
WHERE trigger_name LIKE '%notify%' 
  AND event_object_schema = 'public';
```

---

### 3. Vérification de la Table `system_notifications`

#### Structure de la table :
```sql
-- Vérifier la structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'system_notifications'
ORDER BY ordinal_position;
```

#### Colonnes requises :
- ✅ `id` (UUID, PRIMARY KEY)
- ✅ `recipient_id` (UUID, FK vers profiles)
- ✅ `notification_type` (TEXT)
- ✅ `title` (TEXT)
- ✅ `message` (TEXT)
- ✅ `is_read` (BOOLEAN, DEFAULT FALSE)
- ✅ `read_at` (TIMESTAMP)
- ✅ `created_at` (TIMESTAMP)
- ✅ `related_entity_type` (TEXT)
- ✅ `related_entity_id` (UUID)
- ✅ `metadata` (JSONB)
- ✅ `priority` (TEXT)

---

### 4. Vérification des RLS Policies

Les policies RLS doivent permettre aux utilisateurs de voir leurs propres notifications :

```sql
-- Vérifier les policies
SELECT 
  schemaname, 
  tablename, 
  policyname, 
  permissive, 
  roles, 
  cmd, 
  qual 
FROM pg_policies 
WHERE tablename = 'system_notifications';
```

#### Policies requises :
1. **"Users can view their own notifications"** : SELECT pour `recipient_id = auth.uid()`
2. **"Users can update their own notifications"** : UPDATE pour `recipient_id = auth.uid()`
3. **"Users can delete their own notifications"** : DELETE pour `recipient_id = auth.uid()`

---

### 5. Vérification du Hook Frontend

Le hook `useRealtimeNotifications` doit être utilisé dans les composants qui nécessitent des notifications :

#### Composants utilisant le hook :
- ✅ `OfficialAudiencesList.js` (pour l'assistant VPM)
- ✅ `NotificationCenter.js` (pour afficher les notifications)
- ✅ `NotificationBadge.js` (pour le compteur)

#### Vérification du hook :
```javascript
// Le hook doit :
// 1. Charger les notifications initiales
// 2. S'abonner aux changements en temps réel
// 3. Mettre à jour le compteur de non lues
// 4. Gérer les marquages comme lues
```

---

### 6. Test des Notifications

#### Test 1 : Assignation d'une audience
1. Connectez-vous en tant que **Dircab**
2. Assignez une audience officielle à l'**Assistant VPM**
3. **Vérification** : L'assistant VPM doit recevoir une notification en temps réel

#### Test 2 : Programmation d'une audience
1. Connectez-vous en tant qu'**Assistant VPM**
2. Programmez une audience officielle assignée
3. **Vérification** : Le Secab doit recevoir une notification en temps réel

#### Test 3 : Rédaction d'une lettre
1. Connectez-vous en tant que **Secab**
2. Marquez une lettre comme "rédigée"
3. **Vérification** : Le Dircab doit recevoir une notification en temps réel

---

### 7. Dépannage

#### Problème : Les notifications ne s'affichent pas en temps réel

**Solutions** :
1. Vérifier que Realtime est activé pour `system_notifications`
2. Vérifier la console du navigateur pour les erreurs
3. Vérifier que le hook `useRealtimeNotifications` est bien utilisé
4. Vérifier que les triggers sont bien créés et actifs

#### Problème : Les notifications ne sont pas créées

**Solutions** :
1. Vérifier que les triggers existent et sont actifs
2. Vérifier les logs Supabase pour les erreurs SQL
3. Tester manuellement la fonction `create_notification()`

#### Problème : Le compteur de notifications ne se met pas à jour

**Solutions** :
1. Vérifier que le hook `useRealtimeNotifications` est utilisé
2. Vérifier que `unreadCount` est bien passé au composant `NotificationBadge`
3. Vérifier la console pour les erreurs JavaScript

---

### 8. Logs et Debugging

#### Activer les logs dans le hook :
```javascript
// Dans useRealtimeNotifications.js
console.log('New notification received:', payload.new);
console.log('Subscribed to realtime notifications');
```

#### Vérifier les notifications dans la base :
```sql
-- Voir toutes les notifications récentes
SELECT 
  id,
  recipient_id,
  title,
  message,
  is_read,
  created_at
FROM system_notifications
ORDER BY created_at DESC
LIMIT 10;
```

#### Vérifier les notifications pour un utilisateur spécifique :
```sql
-- Remplacer USER_ID par l'UUID de l'utilisateur
SELECT 
  id,
  title,
  message,
  is_read,
  created_at
FROM system_notifications
WHERE recipient_id = 'USER_ID'
ORDER BY created_at DESC;
```

---

## 📝 Notes Importantes

1. **Realtime est requis** : Sans activation de Realtime, les notifications ne seront pas reçues en temps réel (seulement au rechargement de la page)

2. **Permissions** : Les utilisateurs ne peuvent voir que leurs propres notifications grâce aux RLS policies

3. **Performance** : Le hook limite les notifications à 50 dernières pour éviter la surcharge

4. **Notifications du navigateur** : Les notifications du navigateur (browser notifications) nécessitent la permission de l'utilisateur

---

## ✅ Checklist Finale

- [ ] Realtime activé pour `system_notifications`
- [ ] Tous les triggers créés et actifs
- [ ] RLS policies configurées
- [ ] Hook `useRealtimeNotifications` utilisé dans les composants
- [ ] Tests de notifications réussis
- [ ] Compteur de notifications fonctionnel
- [ ] Notifications affichées dans le centre de notifications

---

## 🔗 Fichiers Associés

- `backend/supabase/migration_add_realtime_notifications.sql` : Migration complète
- `frontend/src/hooks/useRealtimeNotifications.js` : Hook React
- `frontend/src/components/Notifications/NotificationCenter.js` : Centre de notifications
- `frontend/src/components/Common/NotificationBadge.js` : Badge de compteur
- `backend/supabase/ACTIVER_REALTIME_SIMPLE.sql` : Script d'activation Realtime

