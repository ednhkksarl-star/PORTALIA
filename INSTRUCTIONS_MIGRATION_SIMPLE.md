# 📋 Instructions pour Appliquer la Migration RLS

## ⚠️ Erreur de Syntaxe SQL

Si vous avez eu une erreur de syntaxe, c'est probablement parce que :
1. Plusieurs fichiers SQL ont été copiés ensemble
2. Il y a du texte en dehors des commentaires SQL

## ✅ Solution : Utiliser le Fichier Propre

J'ai créé un fichier **propre et simplifié** : `migration_fix_rls_clean.sql`

### Étapes :

1. **Ouvrir Supabase Dashboard**
   - Allez sur https://supabase.com/dashboard
   - Sélectionnez votre projet
   - Cliquez sur **SQL Editor**
   - Cliquez sur **+ New query**

2. **Copier UNIQUEMENT le fichier propre**
   - Ouvrez **`backend/supabase/migration_fix_rls_clean.sql`**
   - Copiez **TOUT** le contenu (Ctrl+A puis Ctrl+C)
   - **Ne copiez PAS plusieurs fichiers en même temps**

3. **Coller et Exécuter**
   - Collez dans l'éditeur SQL (Ctrl+V)
   - Cliquez sur **Run** ou appuyez sur **Ctrl+Enter**

4. **Vérifier le Résultat**
   - Vous devriez voir "Success. No rows returned"
   - Pas d'erreur de syntaxe

## 🔍 Vérification

Après l'exécution, vérifiez que les politiques sont créées :

```sql
SELECT tablename, policyname, cmd 
FROM pg_policies 
WHERE tablename IN ('profiles', 'visitors', 'mail_entries')
ORDER BY tablename, policyname;
```

Vous devriez voir plusieurs politiques pour chaque table.

## ⚠️ Important

- **Copiez UNIQUEMENT** le contenu de `migration_fix_rls_clean.sql`
- **Ne mélangez PAS** plusieurs fichiers SQL
- **Assurez-vous** qu'il n'y a pas de texte en dehors des commentaires (lignes commençant par `--`)

## 🧪 Test

Après avoir appliqué la migration :

1. Rechargez votre application
2. Les erreurs 500 devraient disparaître
3. Les requêtes vers `profiles`, `visitors`, et `mail_entries` devraient fonctionner

