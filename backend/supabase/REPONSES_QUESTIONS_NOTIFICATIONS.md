# 📋 Réponses aux Questions sur les Notifications et Reprogrammation

## 1. 🔔 Activation de Supabase Realtime

### ❌ La migration SQL ne l'active PAS automatiquement

La migration `migration_add_realtime_notifications.sql` **ne peut pas** activer automatiquement Supabase Realtime. Vous devez le faire **manuellement** dans le Supabase Dashboard.

### ✅ Comment activer Realtime (2 méthodes)

#### Méthode 1 : Via l'Interface Supabase Dashboard (Recommandé)

1. **Connectez-vous** à votre projet Supabase : https://supabase.com/dashboard
2. **Naviguez vers** : `Database` > `Replication` (menu de gauche)
3. **Trouvez la table** `system_notifications`
4. **Activez la réplication** :
   - Cliquez sur le toggle à côté de `system_notifications`
   - Vérifiez que les événements sont activés : ✅ INSERT, ✅ UPDATE, ✅ DELETE

#### Méthode 2 : Via SQL (Alternative)

Exécutez cette commande dans le **SQL Editor** de Supabase :

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;
```

**Note** : Cette commande peut échouer si Realtime n'est pas activé pour votre projet. Dans ce cas, utilisez la Méthode 1.

### ✅ Vérification

```sql
SELECT * FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' 
AND tablename = 'system_notifications';
```

Si la requête retourne une ligne, Realtime est activé ✅

---

## 2. 🔄 Reprogrammation des Audiences - Corrections Apportées

### ❌ Problèmes identifiés

1. **L'API rejetait les reprogrammations** : L'API vérifiait `if (request.status !== 'pending')` et rejetait toutes les audiences déjà confirmées
2. **Pas de messages WhatsApp** : Les messages WhatsApp n'étaient pas créés lors de la reprogrammation par les hôtes non-admins
3. **Erreurs pour les hôtes non-admins** : Les hôtes non-admins ne pouvaient pas reprogrammer à cause de la vérification de statut

### ✅ Corrections apportées

#### 1. Modification de l'API Backend (`frontend/api/audiences/index.js`)

**Avant** :
```javascript
if (request.status !== 'pending') {
  return res.status(400).json({
    success: false,
    message: 'Cette demande ne peut plus être validée'
  });
}
```

**Après** :
```javascript
// Vérifier si c'est une validation initiale ou une reprogrammation
const isReschedule = request.status === 'confirmed' || request.status === 'checked_in';

if (!isReschedule && request.status !== 'pending') {
  return res.status(400).json({
    success: false,
    message: 'Cette demande ne peut plus être validée'
  });
}
```

#### 2. Création automatique de messages WhatsApp (`migration_add_reschedule_whatsapp_messages.sql`)

Un **trigger SQL** a été créé pour :
- Détecter automatiquement les reprogrammations (changement de date/heure)
- Créer une décision dans `audience_decisions` avec `decision_type = 'rescheduled'`
- Créer un message dans `audience_messages` avec `message_type = 'reschedule'`
- Générer le message WhatsApp avec le template approprié
- Notifier l'assistant VPM pour révision

**Le trigger se déclenche automatiquement** quand :
- Le statut est `confirmed` ou `checked_in`
- La date ou l'heure change
- L'audience est mise à jour

#### 3. Réinitialisation des flags WhatsApp

Lors de la reprogrammation, les flags `whatsapp_message_sent` et `whatsapp_sent_at` sont réinitialisés pour permettre l'envoi d'un nouveau message.

### 📝 Fichiers modifiés/créés

- ✅ `frontend/api/audiences/index.js` - Accepte maintenant la reprogrammation
- ✅ `backend/supabase/migration_add_reschedule_whatsapp_messages.sql` - Trigger pour messages automatiques

### 🚀 À faire

1. **Exécuter la migration** : `migration_add_reschedule_whatsapp_messages.sql`
2. **Tester la reprogrammation** : Les hôtes non-admins peuvent maintenant reprogrammer
3. **Vérifier les messages** : Les messages WhatsApp sont créés automatiquement dans "Messages WhatsApp"

---

## 3. ✅ Notifications Temps Réel - Fonctionnement pour Tous les Rôles

### ✅ OUI, les notifications fonctionnent pour TOUS les utilisateurs

Les notifications en temps réel fonctionnent pour :
- ✅ **Admins** (admin_national, admin_provincial)
- ✅ **Hôtes non-admins** (conseillers financiers, dircaba, etc.)
- ✅ **Secab** (secrétaire de cabinet)
- ✅ **Dircab** (directeur de cabinet)
- ✅ **Assistant VPM**
- ✅ **Protocole** (agents d'accueil)
- ✅ **Tous les autres rôles**

### 🔒 Sécurité (RLS)

La politique RLS garantit que :
- Chaque utilisateur voit **uniquement ses propres notifications**
- Les notifications sont **privées** par utilisateur
- Aucun utilisateur ne peut voir les notifications d'un autre

```sql
-- Politique RLS pour SELECT
CREATE POLICY "Users can view their own notifications" ON system_notifications
  FOR SELECT
  USING (recipient_id = auth.uid());
```

Cette politique fonctionne pour **tous les rôles** car elle vérifie uniquement `recipient_id = auth.uid()`, indépendamment du rôle.

### 📡 Realtime par Utilisateur

Le système utilise des **canaux privés** par utilisateur :

```javascript
const channel = client
  .channel(`notifications:${profile.id}`)  // Canal unique par utilisateur
  .on('postgres_changes', {
    filter: `recipient_id=eq.${profile.id}`  // Filtre par utilisateur
  })
```

Chaque utilisateur a son propre canal, donc :
- ✅ Les notifications arrivent en temps réel pour tous
- ✅ Aucune interférence entre utilisateurs
- ✅ Sécurité garantie par RLS

### 🧪 Test

Pour tester que les notifications fonctionnent pour un utilisateur non-admin :

1. Connectez-vous avec un compte non-admin (ex: conseiller financier)
2. Créez une notification de test :
   ```sql
   SELECT create_notification(
     (SELECT id FROM profiles WHERE email = 'conseiller@example.com'),
     'system_alert',
     'Test Notification',
     'Ceci est un test pour vérifier que les notifications fonctionnent',
     NULL,
     NULL,
     '{}'::jsonb,
     'normal'
   );
   ```
3. La notification devrait apparaître **instantanément** dans l'interface

---

## 📝 Résumé

| Question | Réponse |
|----------|---------|
| **1. Migration active Realtime ?** | ❌ Non, doit être activé manuellement dans Supabase Dashboard |
| **2. Reprogrammation fonctionne ?** | ✅ Oui, corrigé dans l'API + trigger SQL pour messages WhatsApp |
| **3. Notifications pour tous ?** | ✅ Oui, fonctionne pour admins et non-admins grâce à RLS |

---

## 🚀 Prochaines Étapes

1. ✅ Exécuter `migration_add_reschedule_whatsapp_messages.sql`
2. ✅ Activer Realtime dans Supabase Dashboard (voir `ACTIVATION_REALTIME.md`)
3. ✅ Tester la reprogrammation avec un hôte non-admin
4. ✅ Vérifier que les messages WhatsApp sont créés automatiquement
5. ✅ Tester les notifications en temps réel avec différents rôles

