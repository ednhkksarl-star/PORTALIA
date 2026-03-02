# Migrations SQL Complètes pour le Module Audiences

## 📋 Ordre d'exécution recommandé

Exécutez ces migrations dans l'ordre suivant dans Supabase SQL Editor :

1. **`migration_create_audiences_module.sql`** (si pas déjà fait)
   - Crée la table `audience_requests` de base

2. **`migration_add_code_unique_audiences.sql`**
   - Ajoute `requester_title`
   - Ajoute `accompanying_persons_count` et `accompanying_persons_names`
   - Ajoute `verification_code`
   - Crée la fonction `generate_verification_code()`

3. **`add_accompanied_by_count.sql`** (compatibilité)
   - Ajoute `accompanied_by_count` (alias de `accompanying_persons_count`)

4. **`add_audience_enhancements.sql`** (compatibilité)
   - Ajoute `accompanied_by_names` (alias de `accompanying_persons_names`)

5. **`add_verification_code.sql`** (compatibilité/standalone)
   - Assure que `verification_code` et ses index existent
   - Recrée la fonction de génération

6. **`migration_sync_accompanied_fields.sql`** (synchronisation)
   - Synchronise automatiquement les colonnes `accompanied_by_*` avec `accompanying_persons_*`
   - Crée des triggers pour maintenir la cohérence

## 📊 Structure finale de la table `audience_requests`

### Colonnes principales (utilisées par l'application)
- `requester_title` TEXT (Mr/Mme/Mlle)
- `accompanying_persons_count` INTEGER (nombre d'accompagnants)
- `accompanying_persons_names` TEXT[] (tableau des noms)
- `verification_code` TEXT UNIQUE (code à 5 caractères)

### Colonnes de compatibilité (synchro automatique)
- `accompanied_by_count` INTEGER (alias de `accompanying_persons_count`)
- `accompanied_by_names` TEXT (alias de `accompanying_persons_names`)

## 🔄 Synchronisation automatique

Les triggers créés par `migration_sync_accompanied_fields.sql` garantissent que :

1. **`accompanied_by_count` ↔ `accompanying_persons_count`**
   - Quand vous mettez à jour l'un, l'autre est automatiquement synchronisé

2. **`accompanied_by_names` ↔ `accompanying_persons_names`**
   - `accompanied_by_names` (TEXT) est converti en `accompanying_persons_names` (TEXT[])
   - Les noms sont séparés par `, ` (virgule + espace)

## 💡 Utilisation dans l'application

L'application TriGest utilise principalement :
- `accompanying_persons_count`
- `accompanying_persons_names` (TEXT[])

Les colonnes `accompanied_by_*` sont maintenues pour compatibilité avec d'autres systèmes qui pourraient les référencer.

## ⚠️ Notes importantes

- Toutes les migrations utilisent `DO $$ ... IF NOT EXISTS ... $$` pour éviter les erreurs si elles sont exécutées plusieurs fois
- Les triggers de synchronisation peuvent être désactivés si nécessaire
- Les colonnes `qr_code_data` et `qr_code_image_url` sont conservées pour compatibilité mais ne sont plus utilisées

## 🔧 Désactiver la synchronisation (si nécessaire)

Si vous voulez désactiver les triggers de synchronisation :

```sql
DROP TRIGGER IF EXISTS sync_accompanied_count ON audience_requests;
DROP TRIGGER IF EXISTS sync_accompanied_names ON audience_requests;
```

Pour les réactiver, réexécutez `migration_sync_accompanied_fields.sql`.

