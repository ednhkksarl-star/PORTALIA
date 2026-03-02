# 🔧 Solution pour l'Erreur 403 (Forbidden)

## 🐛 Problème

Erreur : `Failed to load resource: the server responded with a status of 403`

**Causes possibles** :
1. **Politiques RLS trop restrictives** : Les politiques bloquent l'accès même pour les requêtes publiques
2. **Ordre des politiques** : L'ordre des politiques RLS peut affecter l'accès
3. **RLS activé sans politique publique** : RLS est activé mais aucune politique ne permet l'accès public

## ✅ Solution

### Étape 1: Exécuter le Script SQL

1. Ouvrez **Supabase Dashboard** → **SQL Editor**
2. Copiez-collez le contenu de `FIX_403_ENTITIES.sql`
3. Cliquez sur **"Run"**

Ce script va :
- ✅ Vérifier les politiques existantes
- ✅ Supprimer les anciennes politiques problématiques
- ✅ Créer des politiques corrigées avec l'ordre correct
- ✅ Ajouter une politique publique pour les services
- ✅ Vérifier que tout fonctionne

### Étape 2: Vérifier les Politiques

Après avoir exécuté le script, vérifiez que les politiques sont correctement créées :

```sql
SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'entities'
ORDER BY policyname;
```

Vous devriez voir :
- `Public can view services` (SELECT) - Permet l'accès public aux services
- `Authenticated users can view entities` (SELECT) - Permet l'accès authentifié à toutes les entités
- `Authenticated users can insert entities` (INSERT)
- `Authenticated users can update entities` (UPDATE)
- `Authenticated users can delete entities` (DELETE)

### Étape 3: Tester l'Accès Public

Testez que les services sont accessibles publiquement :

```sql
-- Cette requête devrait fonctionner même sans authentification
SELECT id, name, type 
FROM entities 
WHERE type = 'service' 
ORDER BY name;
```

### Étape 4: Tester l'API

Testez l'API directement :

```bash
curl https://votre-domaine.vercel.app/api/entities/services
```

Vous devriez recevoir une réponse JSON avec la liste des services.

## 🔍 Dépannage

### L'erreur 403 persiste

**Vérifications** :
1. Les politiques sont-elles créées ?
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'entities';
   ```

2. RLS est-il activé ?
   ```sql
   SELECT rowsecurity FROM pg_tables WHERE tablename = 'entities';
   ```
   Doit retourner `true`.

3. Les services existent-ils ?
   ```sql
   SELECT * FROM entities WHERE type = 'service';
   ```

### Erreur: "permission denied for table entities"

**Solution** : Vérifiez que la politique publique a été créée. Si nécessaire, exécutez à nouveau le script.

### Les services ne s'affichent toujours pas

**Vérifications** :
1. Les services existent-ils avec `type = 'service'` ?
2. L'API utilise-t-elle `supabaseAdmin` (service_role) ?
3. Vérifiez les logs de l'API dans Vercel

## 📝 Notes Techniques

### Pourquoi l'ordre des politiques est important ?

PostgreSQL évalue les politiques RLS dans l'ordre de création. Si une politique restrictive est créée avant une politique permissive, elle peut bloquer l'accès même si une politique plus permissive existe.

### Politique Publique vs Service Role

- **Politique publique** : Permet l'accès direct depuis le frontend sans authentification
- **Service Role** : Contourne RLS mais nécessite la clé `service_role` (utilisée dans les API serverless)

Les deux approches sont valides, mais avoir une politique publique est plus explicite et permet l'accès direct depuis le frontend si nécessaire.

### Sécurité

La politique publique permet **uniquement** la lecture (`SELECT`) des entités de type `service`. Les autres opérations (INSERT, UPDATE, DELETE) restent protégées par les politiques d'authentification.

---

**Date**: 2025-01-XX  
**Version**: 1.0

