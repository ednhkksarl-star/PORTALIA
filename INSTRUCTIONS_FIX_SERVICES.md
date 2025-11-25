# 🔧 Instructions pour Corriger l'Affichage des Services

## Problème
Les services ne s'affichent pas dans les dropdowns "Service concerné" des formulaires de visiteurs et courriers.

## Cause
La table `entities` n'a probablement pas de politiques RLS (Row Level Security) configurées, ce qui empêche la lecture des données.

## Solution

### Étape 1 : Appliquer la Migration RLS pour Entities

1. **Ouvrir Supabase Dashboard**
   - Allez sur https://supabase.com/dashboard
   - Sélectionnez votre projet
   - Cliquez sur **SQL Editor**
   - Cliquez sur **+ New query**

2. **Copier et Exécuter la Migration**
   - Ouvrez le fichier **`backend/supabase/migration_add_entities_rls.sql`**
   - Copiez **TOUT** le contenu (Ctrl+A puis Ctrl+C)
   - Collez dans l'éditeur SQL (Ctrl+V)
   - Cliquez sur **Run** ou appuyez sur **Ctrl+Enter**

3. **Vérifier le Résultat**
   - Vous devriez voir "Success. No rows returned"
   - Pas d'erreur

### Étape 2 : Vérifier que des Services Existent

1. **Aller dans la Section "Services"**
   - Dans votre application, cliquez sur **"Services"** dans le menu de gauche
   - Vérifiez qu'il y a au moins un service créé

2. **Créer un Service si Nécessaire**
   - Cliquez sur **"+ Nouveau Service"**
   - Remplissez le formulaire :
     - **Nom** : Ex: "Service Informatique"
     - **Type** : Sélectionnez "Service"
     - **Service parent** : Optionnel
   - Cliquez sur **"Enregistrer"**

### Étape 3 : Tester les Formulaires

1. **Tester le Formulaire de Visiteurs**
   - Allez dans **"Visiteurs"**
   - Cliquez sur **"+ Nouveau Visiteur"**
   - Vérifiez que le dropdown **"Service concerné"** affiche maintenant les services

2. **Tester le Formulaire de Courriers**
   - Allez dans **"Courriers"**
   - Cliquez sur **"+ Nouveau Courrier"**
   - Vérifiez que le dropdown **"Service concerné"** affiche maintenant les services

## Vérification SQL

Si vous voulez vérifier que les politiques RLS sont bien créées, exécutez cette requête dans Supabase SQL Editor :

```sql
SELECT tablename, policyname, cmd 
FROM pg_policies 
WHERE tablename = 'entities'
ORDER BY policyname;
```

Vous devriez voir 4 politiques :
- `Authenticated users can view entities` (SELECT)
- `Authenticated users can insert entities` (INSERT)
- `Authenticated users can update entities` (UPDATE)
- `Authenticated users can delete entities` (DELETE)

## Vérifier les Services dans la Base de Données

Pour vérifier qu'il y a des services dans la base de données :

```sql
SELECT id, name, type 
FROM entities 
WHERE type = 'service'
ORDER BY name;
```

Si cette requête ne retourne aucun résultat, vous devez créer des services via l'interface "Services" de l'application.

## Améliorations Apportées

1. ✅ **Migration RLS** : Ajout de politiques RLS pour la table `entities`
2. ✅ **Gestion d'erreurs** : Affichage des erreurs dans les formulaires
3. ✅ **Messages informatifs** : Message d'avertissement si aucun service n'est disponible
4. ✅ **Enregistrement du service** : Le champ `service_concerné_id` est maintenant enregistré lors de la création d'un visiteur

## Si le Problème Persiste

1. **Vérifier la Console du Navigateur**
   - Ouvrez les outils de développement (F12)
   - Allez dans l'onglet **Console**
   - Cherchez les erreurs liées à `entities` ou `fetchEntities`

2. **Vérifier les Erreurs RLS**
   - Si vous voyez des erreurs 403 ou 500, vérifiez que la migration RLS a bien été appliquée

3. **Vérifier que RLS est Activé**
   ```sql
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE schemaname = 'public' 
   AND tablename = 'entities';
   ```
   - `rowsecurity` doit être `true`

