# 🔔 Guide Étape par Étape : Activation de Supabase Realtime

## ⚠️ IMPORTANT : Clarification

D'après votre capture d'écran, vous êtes sur la page **"Replication"** qui est pour :
- ❌ Répliquer vers des data warehouses externes (BigQuery, Iceberg)
- ❌ Créer des read replicas

**Ce n'est PAS la bonne page pour activer Realtime !**

---

## ✅ Méthode Correcte : Via SQL Editor

### Étape 1 : Aller dans SQL Editor

1. Dans le menu de gauche de Supabase Dashboard
2. Cliquez sur **"SQL Editor"** (pas "Replication")
3. Vous verrez une interface avec un éditeur de code SQL

### Étape 2 : Exécuter la commande

Dans l'éditeur SQL, copiez-collez et exécutez cette commande :

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;
```

### Étape 3 : Vérifier que ça fonctionne

Exécutez cette requête de vérification :

```sql
SELECT * FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' 
AND tablename = 'system_notifications';
```

**Résultat attendu** : Si vous voyez une ligne avec `system_notifications`, c'est activé ✅

---

## 🎯 Alternative : Vérifier si c'est déjà activé

Par défaut, Supabase peut déjà avoir activé Realtime. Vérifiez d'abord :

```sql
-- Voir toutes les tables dans Realtime
SELECT tablename 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime'
ORDER BY tablename;
```

Si `system_notifications` apparaît dans la liste, **c'est déjà activé** ✅

---

## 🧪 Test Complet

### 1. Créer une notification de test

```sql
-- Remplacez 'VOTRE_EMAIL@example.com' par votre email
SELECT create_notification(
  (SELECT id FROM profiles WHERE email = 'VOTRE_EMAIL@example.com'),
  'system_alert',
  'Test Realtime',
  'Si vous voyez cette notification instantanément dans l''application, Realtime fonctionne !',
  NULL,
  NULL,
  '{}'::jsonb,
  'normal'
);
```

### 2. Vérifier dans l'application

1. Ouvrez votre application TriGest dans un autre onglet
2. Allez dans **"Notifications"**
3. La notification devrait apparaître **instantanément** (sans rafraîchir la page)

Si la notification apparaît instantanément → Realtime fonctionne ✅

---

## 🐛 Erreur : "publication does not exist"

Si vous obtenez cette erreur :

```sql
ERROR: publication "supabase_realtime" does not exist
```

**Solution** : Realtime n'est peut-être pas activé pour votre projet. Dans ce cas :

1. Vérifiez votre plan Supabase (Realtime est normalement disponible sur tous les plans)
2. Contactez le support Supabase
3. Ou testez directement dans l'application - Realtime peut fonctionner même sans cette commande

---

## ✅ Résumé Rapide

1. ✅ Allez dans **SQL Editor** (menu de gauche)
2. ✅ Exécutez : `ALTER PUBLICATION supabase_realtime ADD TABLE system_notifications;`
3. ✅ Vérifiez avec la requête de vérification
4. ✅ Testez avec une notification de test

**C'est tout !** Pas besoin d'aller dans "Replication" - utilisez SQL Editor directement.

