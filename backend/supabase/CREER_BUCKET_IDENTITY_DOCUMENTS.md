# Créer le bucket Storage « identity-documents »

L’erreur **« Bucket not found »** apparaît tant que le bucket Storage n’existe pas dans votre projet Supabase.

## Option 1 : Supabase Dashboard (recommandé)

1. Ouvrez [Supabase Dashboard](https://supabase.com/dashboard) et sélectionnez le projet **Portalia** (`bsnfffujddriryzecbjr`).
2. Dans le menu de gauche : **Storage**.
3. Cliquez sur **New bucket**.
4. Renseignez :
   - **Name :** `identity-documents` (exactement ce nom, sans espace).
   - **Public bucket :** **désactivé** (privé, accès via RLS).
   - **File size limit** et **Allowed MIME types** : optionnels (ex. `image/*`, 5 MB si vous voulez limiter).
5. Validez avec **Create bucket**.

Les politiques RLS du Storage (si vous avez exécuté `migration_update_storage_identity_documents_rls.sql`) s’appliquent ensuite à ce bucket.

## Option 2 : Script Node (une seule fois)

Depuis la racine du projet (avec `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` dans `.env` ou `.env.local`) :

```bash
node backend/scripts/create-identity-documents-bucket.js
```

Ou en passant les variables à la main :

```bash
SUPABASE_URL=https://bsnfffujddriryzecbjr.supabase.co SUPABASE_SERVICE_ROLE_KEY=votre_cle node backend/scripts/create-identity-documents-bucket.js
```

La clé **service_role** se récupère dans Supabase Dashboard → Settings → API.

## Vérification

Après création du bucket, réessayez « Ajouter une pièce d’identité » pour un visiteur : l’upload doit fonctionner (sous réserve que les politiques RLS Storage soient bien en place).
