# 🗄️ Configuration Supabase Storage pour les Documents d'Identité

Ce guide explique comment configurer Supabase Storage pour stocker les documents d'identité des visiteurs (recto/verso de CNI, passeports, etc.).

## 📋 Prérequis

- Accès à votre projet Supabase
- Droits administrateur sur le projet

## 🚀 Étapes de Configuration

### 1. Créer le Bucket `identity-documents`

#### Méthode 1 : Via l'Interface Supabase (Recommandée)

1. **Connectez-vous à Supabase**
   - Allez sur https://app.supabase.com
   - Sélectionnez votre projet

2. **Accédez à Storage**
   - Dans le menu de gauche, cliquez sur **"Storage"**
   - Cliquez sur **"New bucket"** (Nouveau bucket)

3. **Configurez le Bucket**
   - **Nom du bucket** : `identity-documents`
   - **Publique** : ❌ **DÉSACTIVÉE** (privé pour sécurité - données sensibles)
   - **File size limit** : `5242880` (5 MB) - taille recommandée pour les images de documents
   - **Allowed MIME types** : 
     ```
     image/jpeg,image/png,image/jpg,image/webp
     ```
     Ou laissez vide pour autoriser tous les types d'images

4. **Créer le bucket**
   - Cliquez sur **"Create bucket"**

#### Méthode 2 : Via SQL (Alternative)

```sql
-- Créer le bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'identity-documents',
  'identity-documents',
  false, -- Privé (données sensibles)
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/jpg', 'image/webp']::text[]
);
```

### 2. Configurer les Politiques RLS (Row Level Security)

Les politiques RLS contrôlent qui peut lire, uploader et supprimer les fichiers dans le bucket. Pour les documents d'identité, la sécurité est cruciale.

#### Politiques à Créer

Allez dans **Storage** → **Policies** pour le bucket `identity-documents`, ou exécutez ces commandes SQL :

```sql
-- ============================================
-- POLITIQUES RLS POUR identity-documents
-- ============================================

-- 1. Politique de LECTURE : Les utilisateurs authentifiés peuvent voir les documents des visiteurs qu'ils gèrent
CREATE POLICY "Users can view identity documents from their visitors"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'identity-documents' 
  AND auth.role() = 'authenticated'
  AND (
    -- Vérifier si l'utilisateur a accès au visiteur via identity_documents
    EXISTS (
      SELECT 1 FROM identity_documents id
      JOIN visitors v ON id.visitor_id = v.id
      WHERE id.front_image_url LIKE '%' || (storage.objects.name) || '%'
      OR id.back_image_url LIKE '%' || (storage.objects.name) || '%'
      AND (
        -- L'utilisateur a créé le visiteur
        v.created_by = auth.uid()
        -- Ou l'utilisateur est admin
        OR EXISTS (
          SELECT 1 FROM profiles pr
          WHERE pr.id = auth.uid()
          AND pr.role IN ('admin_national', 'admin_provincial', 'admin_district')
        )
        -- Ou l'utilisateur a accès via une audience
        OR EXISTS (
          SELECT 1 FROM vpm_audiences va
          JOIN vpm_audience_visitors vav ON va.id = vav.audience_id
          WHERE vav.visitor_id = v.id
          AND (
            va.created_by = auth.uid()
            OR va.organizer_id = auth.uid()
            OR EXISTS (
              SELECT 1 FROM vpm_audience_team_members vatm
              WHERE vatm.audience_id = va.id
              AND vatm.user_id = auth.uid()
              AND vatm.is_active = true
            )
          )
        )
      )
    )
  )
);

-- 2. Politique d'UPLOAD : Les utilisateurs authentifiés peuvent uploader des documents pour leurs visiteurs
CREATE POLICY "Authenticated users can upload identity documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND (
    -- Vérifier que le chemin contient un visitor_id valide
    (storage.foldername(name))[1] LIKE 'visitor_%'
    AND (
      -- L'utilisateur est authentifié (peut uploader pour n'importe quel visiteur qu'il gère)
      -- La vérification d'accès se fait au niveau de l'application
      true
      -- OU restreindre aux visiteurs créés par l'utilisateur :
      -- EXISTS (
      --   SELECT 1 FROM visitors v
      --   WHERE v.id::text = REPLACE((storage.foldername(name))[1], 'visitor_', '')
      --   AND v.created_by = auth.uid()
      -- )
    )
  )
);

-- 3. Politique de MODIFICATION : Les utilisateurs peuvent modifier leurs propres uploads
CREATE POLICY "Users can update their own identity documents"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND (
    owner = auth.uid()
    OR EXISTS (
      SELECT 1 FROM identity_documents id
      JOIN visitors v ON id.visitor_id = v.id
      WHERE (id.front_image_url LIKE '%' || (storage.objects.name) || '%'
      OR id.back_image_url LIKE '%' || (storage.objects.name) || '%')
      AND (
        id.uploaded_by = auth.uid()
        OR v.created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM profiles pr
          WHERE pr.id = auth.uid()
          AND pr.role IN ('admin_national', 'admin_provincial', 'admin_district')
        )
      )
    )
  )
);

-- 4. Politique de SUPPRESSION : Les utilisateurs peuvent supprimer leurs propres uploads
CREATE POLICY "Users can delete their own identity documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
  AND (
    owner = auth.uid()
    OR EXISTS (
      SELECT 1 FROM identity_documents id
      JOIN visitors v ON id.visitor_id = v.id
      WHERE (id.front_image_url LIKE '%' || (storage.objects.name) || '%'
      OR id.back_image_url LIKE '%' || (storage.objects.name) || '%')
      AND (
        id.uploaded_by = auth.uid()
        OR v.created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM profiles pr
          WHERE pr.id = auth.uid()
          AND pr.role IN ('admin_national', 'admin_provincial', 'admin_district')
        )
      )
    )
  )
);
```

### 3. Politiques Simplifiées (Alternative Plus Simple)

Si les politiques ci-dessus sont trop complexes, vous pouvez utiliser cette version simplifiée :

```sql
-- Politique simplifiée : Tous les utilisateurs authentifiés peuvent lire/uploader
-- ⚠️ ATTENTION : Moins sécurisé, à utiliser uniquement en développement
CREATE POLICY "Authenticated users can access identity-documents"
ON storage.objects
FOR ALL
USING (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
)
WITH CHECK (
  bucket_id = 'identity-documents'
  AND auth.role() = 'authenticated'
);
```

⚠️ **Note de Sécurité** : Cette politique simplifiée permet à tous les utilisateurs authentifiés d'accéder à tous les documents d'identité. **Utilisez-la uniquement pour le développement**. En production, utilisez les politiques détaillées ci-dessus pour protéger les données sensibles.

### 4. Vérifier la Configuration

Pour vérifier que tout fonctionne :

1. **Vérifier le bucket**
   ```sql
   SELECT * FROM storage.buckets WHERE id = 'identity-documents';
   ```

2. **Vérifier les politiques**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'objects' 
   AND schemaname = 'storage'
   AND policyname LIKE '%identity-documents%';
   ```

3. **Tester l'upload**
   - Essayez d'uploader un document depuis l'interface de votre application
   - Vérifiez dans Supabase Storage que le fichier apparaît dans la structure `visitor_{id}/front/` ou `visitor_{id}/back/`

## 🔧 Configuration dans le Code

Le code dans `IdentityDocumentUpload.js` utilise déjà la bonne structure :

```115:134:frontend/src/components/Visitors/IdentityDocumentUpload.js
  // Upload vers Supabase Storage
  const uploadToStorage = async (file, path) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${path}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from('identity-documents')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) throw error;

    // Obtenir l'URL publique
    const { data: urlData } = supabase.storage
      .from('identity-documents')
      .getPublicUrl(fileName);

    return urlData.publicUrl;
  };
```

Assurez-vous que :
- Le nom du bucket correspond : `'identity-documents'`
- L'utilisateur est authentifié avant l'upload
- Le chemin du fichier suit la structure : `visitor_{visitorId}/front/` ou `visitor_{visitorId}/back/`

## 📝 Structure des Fichiers dans le Bucket

Les fichiers seront organisés ainsi :
```
identity-documents/
├── visitor_{visitor-id-1}/
│   ├── front/
│   │   ├── 1234567890_abc123.jpg
│   │   └── ...
│   └── back/
│       ├── 1234567891_def456.jpg
│       └── ...
├── visitor_{visitor-id-2}/
│   ├── front/
│   │   └── ...
│   └── back/
│       └── ...
└── ...
```

## 🔐 Sécurité Recommandée

1. **Bucket privé** : Ne jamais rendre le bucket public (données sensibles)
2. **Politiques strictes** : Utiliser les politiques RLS détaillées pour limiter l'accès
3. **Limite de taille** : 5 MB maximum par fichier (suffisant pour des images de documents)
4. **Types MIME** : Restreindre aux types d'images uniquement (JPEG, PNG, WebP)
5. **Validation côté serveur** : Toujours valider les fichiers côté backend
6. **Chiffrement** : Les données sont automatiquement chiffrées par Supabase
7. **Accès limité** : Seuls les utilisateurs autorisés peuvent voir les documents

## 🆘 Dépannage

### Erreur : "Bucket not found"
- Vérifiez que le bucket existe : `SELECT * FROM storage.buckets WHERE id = 'identity-documents';`
- Vérifiez l'orthographe du nom du bucket dans le code

### Erreur : "new row violates row-level security policy"
- Vérifiez que les politiques RLS sont correctement configurées
- Vérifiez que l'utilisateur est authentifié : `SELECT auth.uid();`
- Vérifiez les logs Supabase pour plus de détails
- Assurez-vous que l'utilisateur a les droits nécessaires pour accéder au visiteur

### Erreur : "File size exceeds the maximum allowed size"
- Augmentez la limite dans les paramètres du bucket (si nécessaire)
- Ou réduisez la taille du fichier avant l'upload (compression d'image)

### Les fichiers n'apparaissent pas
- Vérifiez les politiques de lecture
- Vérifiez que le chemin du fichier dans `identity_documents.front_image_url` ou `back_image_url` correspond au nom dans Storage
- Vérifiez que l'utilisateur a accès au visiteur associé

### Erreur : "Storage bucket not found" dans l'application
- Vérifiez que le bucket a été créé dans Supabase
- Vérifiez que le nom du bucket dans le code correspond exactement : `'identity-documents'`
- Vérifiez que vous êtes connecté à Supabase avec les bonnes credentials

## 📚 Ressources

- [Documentation Supabase Storage](https://supabase.com/docs/guides/storage)
- [Politiques RLS Storage](https://supabase.com/docs/guides/storage/security/access-control)
- [Sécurité des données sensibles](https://supabase.com/docs/guides/storage/security)

