# 🗄️ Configuration Supabase Storage pour le Module de Suivi de Projets

Ce guide explique comment configurer Supabase Storage pour stocker les preuves (photos/vidéos/documents) des projets.

## 📋 Prérequis

- Accès à votre projet Supabase
- Droits administrateur sur le projet

## 🚀 Étapes de Configuration

### 1. Créer le Bucket `project-evidences`

#### Méthode 1 : Via l'Interface Supabase (Recommandée)

1. **Connectez-vous à Supabase**
   - Allez sur https://app.supabase.com
   - Sélectionnez votre projet

2. **Accédez à Storage**
   - Dans le menu de gauche, cliquez sur **"Storage"**
   - Cliquez sur **"New bucket"** (Nouveau bucket)

3. **Configurez le Bucket**
   - **Nom du bucket** : `project-evidences`
   - **Publique** : ❌ **DÉSACTIVÉE** (privé pour sécurité)
   - **File size limit** : `10485760` (10 MB) - ou selon vos besoins
   - **Allowed MIME types** : 
     ```
     image/*,video/*,audio/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document
     ```
     Ou laissez vide pour autoriser tous les types

4. **Créer le bucket**
   - Cliquez sur **"Create bucket"**

#### Méthode 2 : Via SQL (Alternative)

```sql
-- Créer le bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-evidences',
  'project-evidences',
  false, -- Privé
  10485760, -- 10 MB
  ARRAY['image/*', 'video/*', 'audio/*', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']::text[]
);
```

### 2. Configurer les Politiques RLS (Row Level Security)

Les politiques RLS contrôlent qui peut lire, uploader et supprimer les fichiers dans le bucket.

#### Politiques à Créer

Allez dans **Storage** → **Policies** pour le bucket `project-evidences`, ou exécutez ces commandes SQL :

```sql
-- ============================================
-- POLITIQUES RLS POUR project-evidences
-- ============================================

-- 1. Politique de LECTURE : Les utilisateurs authentifiés peuvent voir les preuves de leurs projets
CREATE POLICY "Users can view evidences from their projects"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'project-evidences' 
  AND auth.role() = 'authenticated'
  AND (
    -- Vérifier si l'utilisateur a accès au projet via project_evidences
    EXISTS (
      SELECT 1 FROM project_evidences pe
      JOIN projects p ON pe.project_id = p.id
      WHERE pe.file_path LIKE '%' || (storage.objects.name) || '%'
      AND (
        p.created_by = auth.uid()
        OR p.project_manager_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM project_team_members ptm
          WHERE ptm.project_id = p.id
          AND ptm.user_id = auth.uid()
          AND ptm.is_active = true
        )
        OR EXISTS (
          SELECT 1 FROM profiles pr
          WHERE pr.id = auth.uid()
          AND pr.role IN ('admin_national', 'admin_provincial')
        )
      )
    )
  )
);

-- 2. Politique d'UPLOAD : Les utilisateurs authentifiés peuvent uploader des preuves
CREATE POLICY "Authenticated users can upload evidences"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'project-evidences'
  AND auth.role() = 'authenticated'
  AND (
    -- Vérifier que l'utilisateur a accès au projet
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM projects
      WHERE created_by = auth.uid()
      OR project_manager_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM project_team_members ptm
        WHERE ptm.project_id = projects.id
        AND ptm.user_id = auth.uid()
        AND ptm.is_active = true
      )
      OR EXISTS (
        SELECT 1 FROM profiles pr
        WHERE pr.id = auth.uid()
        AND pr.role IN ('admin_national', 'admin_provincial')
      )
    )
  )
);

-- 3. Politique de MODIFICATION : Les utilisateurs peuvent modifier leurs propres uploads
CREATE POLICY "Users can update their own evidences"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'project-evidences'
  AND auth.role() = 'authenticated'
  AND (
    -- Vérifier que c'est leur propre upload
    owner = auth.uid()
    OR EXISTS (
      SELECT 1 FROM project_evidences pe
      JOIN projects p ON pe.project_id = p.id
      WHERE pe.file_path LIKE '%' || (storage.objects.name) || '%'
      AND (
        pe.uploaded_by = auth.uid()
        OR p.created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM profiles pr
          WHERE pr.id = auth.uid()
          AND pr.role IN ('admin_national', 'admin_provincial')
        )
      )
    )
  )
);

-- 4. Politique de SUPPRESSION : Les utilisateurs peuvent supprimer leurs propres uploads
CREATE POLICY "Users can delete their own evidences"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'project-evidences'
  AND auth.role() = 'authenticated'
  AND (
    owner = auth.uid()
    OR EXISTS (
      SELECT 1 FROM project_evidences pe
      JOIN projects p ON pe.project_id = p.id
      WHERE pe.file_path LIKE '%' || (storage.objects.name) || '%'
      AND (
        pe.uploaded_by = auth.uid()
        OR p.created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM profiles pr
          WHERE pr.id = auth.uid()
          AND pr.role IN ('admin_national', 'admin_provincial')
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
CREATE POLICY "Authenticated users can access project-evidences"
ON storage.objects
FOR ALL
USING (
  bucket_id = 'project-evidences'
  AND auth.role() = 'authenticated'
)
WITH CHECK (
  bucket_id = 'project-evidences'
  AND auth.role() = 'authenticated'
);
```

⚠️ **Note** : Cette politique simplifiée permet à tous les utilisateurs authentifiés d'accéder à tous les fichiers. Utilisez-la uniquement pour le développement ou si tous vos utilisateurs ont confiance mutuelle.

### 4. Vérifier la Configuration

Pour vérifier que tout fonctionne :

1. **Vérifier le bucket**
   ```sql
   SELECT * FROM storage.buckets WHERE id = 'project-evidences';
   ```

2. **Vérifier les politiques**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'objects' 
   AND schemaname = 'storage'
   AND policyname LIKE '%project-evidences%';
   ```

3. **Tester l'upload**
   - Essayez d'uploader une image depuis l'interface de votre application
   - Vérifiez dans Supabase Storage que le fichier apparaît

## 🔧 Configuration dans le Code

Le code dans `EvidenceUpload.js` utilise déjà la bonne structure :

```javascript
const { data: uploadData, error: uploadError } = await supabase.storage
  .from('project-evidences')
  .upload(fileName, formData.file);
```

Assurez-vous que :
- Le nom du bucket correspond : `'project-evidences'`
- L'utilisateur est authentifié avant l'upload
- Le chemin du fichier suit la structure : `{projectId}/{timestamp}_{random}.{ext}`

## 📝 Structure des Fichiers dans le Bucket

Les fichiers seront organisés ainsi :
```
project-evidences/
├── {project-id-1}/
│   ├── 1234567890_abc123.jpg
│   ├── 1234567891_def456.mp4
│   └── ...
├── {project-id-2}/
│   └── ...
└── ...
```

## 🔐 Sécurité Recommandée

1. **Bucket privé** : Ne jamais rendre le bucket public
2. **Politiques strictes** : Utiliser les politiques RLS détaillées
3. **Limite de taille** : Configurer une limite de taille de fichier raisonnable
4. **Types MIME** : Restreindre les types de fichiers autorisés
5. **Validation côté serveur** : Toujours valider les fichiers côté backend

## 🆘 Dépannage

### Erreur : "Bucket not found"
- Vérifiez que le bucket existe : `SELECT * FROM storage.buckets WHERE id = 'project-evidences';`
- Vérifiez l'orthographe du nom du bucket

### Erreur : "new row violates row-level security policy"
- Vérifiez que les politiques RLS sont correctement configurées
- Vérifiez que l'utilisateur est authentifié : `SELECT auth.uid();`
- Vérifiez les logs Supabase pour plus de détails

### Erreur : "File size exceeds the maximum allowed size"
- Augmentez la limite dans les paramètres du bucket
- Ou réduisez la taille du fichier avant l'upload

### Les fichiers n'apparaissent pas
- Vérifiez les politiques de lecture
- Vérifiez que le chemin du fichier dans `project_evidences.file_path` correspond au nom dans Storage

## 📚 Ressources

- [Documentation Supabase Storage](https://supabase.com/docs/guides/storage)
- [Politiques RLS Storage](https://supabase.com/docs/guides/storage/security/access-control)

