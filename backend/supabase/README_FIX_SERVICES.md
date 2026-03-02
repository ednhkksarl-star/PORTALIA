# 🔧 Solution pour l'Affichage des Services dans /public

## 🐛 Problème

Les services créés ne s'affichent pas dans la route `/public` (formulaire public de demande d'audience).

## 🔍 Causes Possibles

1. **Politiques RLS trop restrictives** : Même si l'API utilise `service_role`, il est préférable d'avoir une politique publique
2. **Services non créés** : Les services n'existent pas dans la table `entities`
3. **Type incorrect** : Les services ne sont pas créés avec `type = 'service'`

## ✅ Solution

### Étape 1: Exécuter le Script SQL

1. Ouvrez **Supabase Dashboard** → **SQL Editor**
2. Copiez-collez le contenu de `FIX_SERVICES_PUBLIC.sql`
3. Cliquez sur **"Run"**

Ce script va :
- ✅ Ajouter une politique publique pour permettre la lecture des services
- ✅ Vérifier que les services existent
- ✅ Créer des services par défaut s'ils n'existent pas

### Étape 2: Vérifier les Services

Après avoir exécuté le script, vérifiez que les services sont bien créés :

```sql
SELECT id, name, type FROM entities WHERE type = 'service' ORDER BY name;
```

Vous devriez voir au moins :
- VPM (Vice-Premier Ministre)
- Cabinet VPM
- Conseiller financier
- Conseiller juridique

### Étape 3: Tester l'API

Testez l'API directement dans votre navigateur ou avec curl :

```bash
curl https://votre-domaine.vercel.app/api/entities/services
```

Vous devriez recevoir une réponse JSON avec la liste des services :

```json
{
  "success": true,
  "data": [
    { "id": "...", "name": "VPM (Vice-Premier Ministre)" },
    { "id": "...", "name": "Cabinet VPM" },
    ...
  ]
}
```

### Étape 4: Vérifier dans l'Application

1. Ouvrez la route `/public` dans votre application
2. Les services devraient maintenant apparaître dans le dropdown
3. Si ce n'est pas le cas, vérifiez la console du navigateur pour les erreurs

## 🔍 Dépannage

### Les services ne s'affichent toujours pas

**Vérifications** :
1. Les services existent-ils dans la base de données ?
   ```sql
   SELECT * FROM entities WHERE type = 'service';
   ```

2. La politique publique est-elle créée ?
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'entities' AND policyname = 'Public can view services';
   ```

3. L'API fonctionne-t-elle ?
   - Ouvrez la console du navigateur (F12)
   - Allez sur `/public`
   - Vérifiez les requêtes réseau vers `/api/entities/services`
   - Vérifiez la réponse de l'API

### Erreur: "permission denied"

**Solution** : Vérifiez que la politique publique a été créée. Si nécessaire, exécutez à nouveau le script.

### L'API retourne les services par défaut

**Cause** : L'API retourne les services par défaut en cas d'erreur. Vérifiez :
1. Que `SUPABASE_SERVICE_ROLE_KEY` est bien configuré dans Vercel
2. Que les services existent dans la base de données
3. Les logs de l'API dans Vercel pour voir les erreurs

## 📝 Créer de Nouveaux Services

Pour créer de nouveaux services, utilisez le dashboard Supabase ou exécutez :

```sql
INSERT INTO entities (name, type, parent_id, created_at)
VALUES ('Nom du Service', 'service', NULL, now());
```

**Important** : Assurez-vous que `type = 'service'` pour que les services apparaissent dans la route `/public`.

## 🎯 Notes Techniques

### Pourquoi une politique publique ?

Même si l'API utilise `service_role` qui contourne RLS, avoir une politique publique est une bonne pratique car :
- ✅ Plus explicite et clair
- ✅ Fonctionne même si l'API change
- ✅ Permet l'accès direct depuis le frontend si nécessaire

### Sécurité

La politique publique permet **uniquement** la lecture (`SELECT`) des entités de type `service`. Les autres opérations (INSERT, UPDATE, DELETE) restent protégées par les politiques d'authentification.

---

**Date**: 2025-01-XX  
**Version**: 1.0

