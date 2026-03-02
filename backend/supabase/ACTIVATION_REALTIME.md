# 🔔 Guide d'Activation de Supabase Realtime

## ⚠️ IMPORTANT

La migration SQL **ne peut pas** activer automatiquement Supabase Realtime. Vous devez le faire **manuellement** dans le Supabase Dashboard.

## 📋 Étapes pour Activer Realtime

### Méthode 1 : Via l'Interface Supabase Dashboard (Recommandé)

1. **Connectez-vous** à votre projet Supabase : https://supabase.com/dashboard

2. **Naviguez vers** : `Database` > `Replication` (dans le menu de gauche)

3. **Trouvez la table** `system_notifications` dans la liste

4. **Activez la réplication** :
   - Cliquez sur le toggle à côté de `system_notifications`
   - Assurez-vous que les événements suivants sont activés :
     - ✅ **INSERT** (nouvelles notifications)
     - ✅ **UPDATE** (mise à jour des notifications)
     - ✅ **DELETE** (suppression des notifications)

5. **Vérifiez** que le statut affiche "Active" ou "Enabled"

### Méthode 2 : Via SQL (Alternative)

Si vous préférez utiliser SQL, exécutez cette commande dans le **SQL Editor** de Supabase :

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;
```

**Note** : Cette commande peut échouer si Realtime n'est pas activé pour votre projet Supabase. Dans ce cas, utilisez la Méthode 1.

## ✅ Vérification

Pour vérifier que Realtime est activé :

```sql
SELECT * FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' 
AND tablename = 'system_notifications';
```

Si la requête retourne une ligne, Realtime est activé ✅

## 🔍 Dépannage

### Problème : La table n'apparaît pas dans Replication

**Solution** : 
- Vérifiez que la migration `migration_add_realtime_notifications.sql` a été exécutée
- Vérifiez que la table `system_notifications` existe :
  ```sql
  SELECT * FROM information_schema.tables 
  WHERE table_name = 'system_notifications';
  ```

### Problème : Realtime ne fonctionne pas

**Solutions** :
1. Vérifiez que votre projet Supabase a Realtime activé (disponible sur tous les plans)
2. Vérifiez la console du navigateur pour les erreurs de connexion
3. Vérifiez que vous utilisez la bonne URL Supabase dans votre configuration

### Problème : Les notifications ne s'affichent pas en temps réel

**Solutions** :
1. Vérifiez que Realtime est activé (voir ci-dessus)
2. Vérifiez la console du navigateur pour les erreurs
3. Vérifiez que le hook `useRealtimeNotifications` est bien utilisé
4. Vérifiez que l'utilisateur est bien authentifié

## 📝 Notes

- **Realtime est gratuit** sur tous les plans Supabase
- Les notifications en temps réel fonctionnent pour **tous les utilisateurs** (admins et non-admins)
- Le système utilise des **canaux privés** par utilisateur pour la sécurité
- Les notifications sont **persistées** dans la base de données même si Realtime n'est pas activé (mais sans mise à jour en temps réel)

## 🚀 Après Activation

Une fois Realtime activé :
1. Les nouvelles notifications apparaîtront **instantanément** dans l'interface
2. Le badge de notifications se mettra à jour **automatiquement**
3. Les notifications toast du navigateur s'afficheront (si autorisées)

