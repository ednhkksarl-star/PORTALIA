# 🔔 Guide Visuel : Activation de Supabase Realtime

## 📍 Où se trouve la page Replication ?

D'après votre capture d'écran, vous êtes déjà sur la bonne page ! 

**Chemin** : `Database` > `Replication` (dans le menu de gauche sous "Platform")

---

## ⚠️ IMPORTANT : Ce que vous voyez actuellement

Sur votre capture d'écran, vous voyez la page **"Replication"** qui parle de :
- "Stream database changes to external destinations"
- "Request alpha access"
- "Create a read replica"

**⚠️ Ce n'est PAS la bonne section pour activer Realtime !**

Cette page est pour la **réplication vers des destinations externes** (BigQuery, Iceberg, etc.), pas pour activer Realtime dans Supabase.

---

## ✅ Où activer Realtime pour les notifications ?

Supabase Realtime est **activé par défaut** pour toutes les tables, mais vous devez l'activer **explicitement** pour la table `system_notifications`.

### Méthode 1 : Via SQL Editor (Recommandé)

1. **Allez dans** : `SQL Editor` (dans le menu de gauche)
2. **Créez une nouvelle requête**
3. **Exécutez cette commande** :

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;
```

4. **Vérifiez** que ça fonctionne :

```sql
SELECT * FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' 
AND tablename = 'system_notifications';
```

Si la requête retourne une ligne, c'est activé ✅

### Méthode 2 : Via l'API Supabase (Alternative)

Si la méthode SQL ne fonctionne pas, Realtime est probablement déjà activé par défaut. Testez directement dans votre application.

---

## 🔍 Vérification que Realtime fonctionne

### Test 1 : Vérifier dans la base de données

```sql
-- Vérifier que la table est dans la publication Realtime
SELECT 
  schemaname,
  tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND tablename = 'system_notifications';
```

### Test 2 : Créer une notification de test

```sql
-- Créer une notification de test pour votre utilisateur
SELECT create_notification(
  auth.uid(),  -- Votre ID utilisateur
  'system_alert',
  'Test Realtime',
  'Si vous voyez cette notification instantanément, Realtime fonctionne !',
  NULL,
  NULL,
  '{}'::jsonb,
  'normal'
);
```

### Test 3 : Vérifier dans l'application

1. Ouvrez votre application TriGest
2. Allez dans "Notifications"
3. La notification de test devrait apparaître **instantanément** (sans rafraîchir la page)

---

## 🐛 Dépannage

### Erreur : "publication does not exist"

Si vous obtenez cette erreur, Realtime n'est peut-être pas activé pour votre projet. Dans ce cas :

1. Vérifiez votre plan Supabase (Realtime est disponible sur tous les plans)
2. Contactez le support Supabase si nécessaire
3. Utilisez la méthode alternative ci-dessous

### Alternative : Vérifier si Realtime est déjà activé

Par défaut, Supabase active Realtime pour toutes les nouvelles tables. Vérifiez :

```sql
-- Voir toutes les tables dans Realtime
SELECT tablename 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime';
```

Si `system_notifications` apparaît dans la liste, c'est déjà activé ✅

---

## 📝 Note importante

La page "Replication" que vous voyez dans votre capture d'écran est pour :
- ❌ Répliquer vers des data warehouses externes (BigQuery, etc.)
- ❌ Créer des read replicas

Ce n'est **PAS** pour activer Realtime. Realtime est une fonctionnalité **séparée** qui fonctionne automatiquement une fois que vous ajoutez la table à la publication.

---

## ✅ Résumé des étapes

1. ✅ Allez dans **SQL Editor** (pas Replication)
2. ✅ Exécutez : `ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;`
3. ✅ Vérifiez avec la requête de vérification
4. ✅ Testez en créant une notification de test
5. ✅ Vérifiez dans l'application que ça fonctionne en temps réel

---

## 🎯 Après activation

Une fois Realtime activé :
- ✅ Les nouvelles notifications apparaîtront **instantanément** dans l'interface
- ✅ Le badge de notifications se mettra à jour **automatiquement**
- ✅ Les notifications toast du navigateur s'afficheront (si autorisées)
- ✅ Fonctionne pour **tous les utilisateurs** (admins et non-admins)

