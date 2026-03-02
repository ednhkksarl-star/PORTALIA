# Ordre d'exécution des migrations - Synchronisation Audiences → Visiteurs

## ⚠️ IMPORTANT : Ordre d'exécution

Les migrations suivantes doivent être exécutées dans cet ordre précis :

### 1. `migration_fix_visitors_updated_at.sql`
**À exécuter en premier**
- Ajoute la colonne `updated_at` à la table `visitors`
- Crée le trigger automatique pour mettre à jour `updated_at`

### 2. `migration_improve_audience_visitor_sync.sql`
**À exécuter en deuxième**
- Crée/modifie la fonction `create_or_update_visitor_from_audience()`
- Crée les triggers `trigger_create_or_update_visitor_from_audience` et `trigger_create_visitor_on_audience_insert`
- Crée/modifie la fonction `sync_audiences_to_visitors_daily()`
- Synchronise les audiences existantes vers les visiteurs

### 3. `migration_add_visitor_whatsapp_notifications.sql`
**À exécuter en dernier**
- Remplace la fonction `create_or_update_visitor_from_audience()` avec la logique de notifications
- Crée la fonction `is_vpm_team_member_for_visitors()`
- Crée les politiques RLS pour l'équipe VPM et protocole
- Crée la fonction `notify_visitors_without_whatsapp()`
- Crée le trigger `trigger_mark_whatsapp_notifications_sent`

## 🔧 Si vous avez des erreurs

### Erreur : "trigger already exists"
Si vous obtenez cette erreur, c'est que vous avez déjà exécuté `migration_improve_audience_visitor_sync.sql`. 
Dans ce cas, vous pouvez :
1. Soit exécuter uniquement `migration_add_visitor_whatsapp_notifications.sql` (elle remplace juste la fonction)
2. Soit supprimer le trigger manuellement avant de réexécuter :
   ```sql
   DROP TRIGGER IF EXISTS trigger_create_or_update_visitor_from_audience ON audience_requests;
   DROP TRIGGER IF EXISTS trigger_create_visitor_on_audience_insert ON audience_requests;
   ```

### Erreur : "column updated_at does not exist"
Exécutez d'abord `migration_fix_visitors_updated_at.sql`.

## ✅ Vérification

Après avoir exécuté toutes les migrations, vérifiez que :
- La colonne `updated_at` existe dans `visitors`
- La fonction `create_or_update_visitor_from_visitor()` existe et contient la logique de notifications
- Les triggers existent sur `audience_requests`
- Les politiques RLS existent sur `visitors`

