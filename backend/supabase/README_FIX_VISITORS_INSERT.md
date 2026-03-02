# 🔧 Solution pour l'Erreur RLS sur Visitors (INSERT)

## 🐛 Problème

Erreur : `new row violates row-level security policy for table "visitors"`

**Cause** : Les politiques RLS sur la table `visitors` n'incluent pas de politique `INSERT`, ce qui empêche la création de nouveaux visiteurs.

## ✅ Solution

### Étape 1: Exécuter le Script SQL

1. Ouvrez **Supabase Dashboard** → **SQL Editor**
2. Copiez-collez le contenu de `FIX_VISITORS_INSERT.sql`
3. Cliquez sur **"Run"**

Ce script va :
- ✅ Vérifier les politiques existantes
- ✅ Supprimer les anciennes politiques INSERT si elles existent
- ✅ Créer une politique INSERT pour les utilisateurs authentifiés
- ✅ Vérifier que RLS est activé
- ✅ Afficher toutes les politiques pour vérification

### Étape 2: Vérifier les Politiques

Après avoir exécuté le script, vérifiez que la politique INSERT a été créée :

```sql
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'visitors'
ORDER BY 
  CASE cmd
    WHEN 'SELECT' THEN 1
    WHEN 'INSERT' THEN 2
    WHEN 'UPDATE' THEN 3
    WHEN 'DELETE' THEN 4
  END;
```

Vous devriez voir :
- `Authenticated users can view visitors` (SELECT)
- `Users can view visitors for their service` (SELECT)
- **`Authenticated users can insert visitors` (INSERT)** ← Nouvelle politique
- `Users can update visitors for their service` (UPDATE)

### Étape 3: Tester la Création

1. Retournez dans votre application
2. Essayez de créer un nouveau visiteur
3. L'erreur devrait avoir disparu !

## 🔍 Dépannage

### L'erreur persiste

**Vérifications** :
1. La politique INSERT a-t-elle été créée ?
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'visitors' 
   AND cmd = 'INSERT';
   ```

2. RLS est-il activé ?
   ```sql
   SELECT rowsecurity FROM pg_tables WHERE tablename = 'visitors';
   ```
   Doit retourner `true`.

3. Êtes-vous bien authentifié ?
   - Vérifiez que vous êtes connecté
   - Vérifiez que votre profil existe dans la table `profiles`

### Erreur: "permission denied"

**Solution** : Vérifiez que vous êtes bien authentifié et que votre profil existe. Si nécessaire, exécutez `FIX_PROFIL_ADMIN.sql` pour créer votre profil.

### Vous voulez restreindre qui peut créer des visiteurs

Si vous voulez que seuls certains rôles (par exemple, `agent_accueil` et `admin_national`) puissent créer des visiteurs, modifiez la politique :

```sql
DROP POLICY IF EXISTS "Authenticated users can insert visitors" ON visitors;

CREATE POLICY "Agents and admins can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial', 'chef_service')
    )
  );
```

⚠️ **Attention** : Cette politique utilise `EXISTS (SELECT ... FROM profiles)` qui peut créer une récursion si les politiques sur `profiles` ont des problèmes. Si vous avez des erreurs de récursion, utilisez la fonction `get_user_role()` créée dans `FIX_RLS_RECURSION.sql`.

## 📝 Notes Techniques

### Pourquoi cette erreur se produit ?

Quand RLS est activé sur une table, **toutes** les opérations (SELECT, INSERT, UPDATE, DELETE) nécessitent une politique correspondante. Si une politique n'existe pas pour une opération, cette opération est bloquée.

Dans le script `SCRIPT_COMPLET_CREATION_BD.sql`, seules les politiques SELECT et UPDATE ont été créées pour `visitors`, mais pas INSERT, d'où l'erreur.

### Sécurité

La politique créée permet à **tous les utilisateurs authentifiés** de créer des visiteurs. C'est une approche permissive qui fonctionne bien pour la plupart des cas d'usage. Si vous avez besoin de plus de restrictions, modifiez la politique comme indiqué dans la section "Dépannage".

---

**Date**: 2025-01-XX  
**Version**: 1.0

