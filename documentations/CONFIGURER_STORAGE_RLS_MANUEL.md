# 🔧 Configuration Manuelle des Politiques RLS pour Storage identity-documents

## ⚠️ Problème

Si vous obtenez l'erreur `must be owner of relation objects` lors de l'exécution de la migration SQL, vous devez configurer les politiques RLS via l'interface Supabase Dashboard.

## 📋 Étapes pour Configurer les Politiques via l'Interface

### 1. Accéder aux Politiques Storage

1. **Connectez-vous à Supabase Dashboard**
   - Allez sur https://app.supabase.com
   - Sélectionnez votre projet

2. **Accédez à Storage**
   - Dans le menu de gauche, cliquez sur **"Storage"**
   - Cliquez sur le bucket **"identity-documents"**

3. **Ouvrir les Politiques**
   - Cliquez sur l'onglet **"Policies"** (ou "Politiques")

### 2. Supprimer les Anciennes Politiques (si elles existent)

Pour chaque politique existante liée à `identity-documents`, cliquez sur le bouton **"Delete"** (Supprimer) :
- "Users can view identity documents from their visitors"
- "Authenticated users can upload identity documents"
- "Users can update their own identity documents"
- "Users can delete their own identity documents"
- "Authenticated users can access identity-documents"

### 3. Créer les Nouvelles Politiques

#### Politique 1 : LECTURE (SELECT)

1. Cliquez sur **"New Policy"** (Nouvelle Politique)
2. Sélectionnez **"For full customization"** (Pour personnalisation complète)
3. Configurez :
   - **Policy name** : `Authorized roles can view identity documents storage`
   - **Allowed operation** : `SELECT`
   - **Target roles** : `authenticated`
   - **USING expression** : Copiez-collez ce code :
   ```sql
   bucket_id = 'identity-documents'
   AND EXISTS (
     SELECT 1 FROM profiles 
     WHERE profiles.id = auth.uid() 
     AND profiles.role IN (
       'admin_national',
       'admin_provincial',
       'admin_district',
       'agent_accueil',
       'chef_service',
       'chef_protocole',
       'protocole_orientation',
       'reception_centrale',
       'securite'
     )
   )
   ```
4. Cliquez sur **"Review"** puis **"Save policy"**

#### Politique 2 : UPLOAD (INSERT)

1. Cliquez sur **"New Policy"**
2. Sélectionnez **"For full customization"**
3. Configurez :
   - **Policy name** : `Authorized roles can upload identity documents storage`
   - **Allowed operation** : `INSERT`
   - **Target roles** : `authenticated`
   - **WITH CHECK expression** : Copiez-collez ce code :
   ```sql
   bucket_id = 'identity-documents'
   AND (
     (storage.foldername(name))[1] LIKE 'visitor_%'
     OR (storage.foldername(name))[2] LIKE 'visitor_%'
   )
   AND EXISTS (
     SELECT 1 FROM profiles 
     WHERE profiles.id = auth.uid() 
     AND profiles.role IN (
       'admin_national',
       'admin_provincial',
       'admin_district',
       'agent_accueil',
       'chef_service',
       'chef_protocole',
       'protocole_orientation',
       'reception_centrale',
       'securite'
     )
   )
   ```
4. Cliquez sur **"Review"** puis **"Save policy"**

#### Politique 3 : MISE À JOUR (UPDATE)

1. Cliquez sur **"New Policy"**
2. Sélectionnez **"For full customization"**
3. Configurez :
   - **Policy name** : `Authorized roles can update identity documents storage`
   - **Allowed operation** : `UPDATE`
   - **Target roles** : `authenticated`
   - **USING expression** : Copiez-collez ce code :
   ```sql
   bucket_id = 'identity-documents'
   AND (
     owner = auth.uid()
     OR EXISTS (
       SELECT 1 FROM profiles 
       WHERE profiles.id = auth.uid() 
       AND profiles.role IN (
         'admin_national',
         'admin_provincial',
         'admin_district',
         'agent_accueil',
         'chef_service',
         'chef_protocole',
         'protocole_orientation',
         'reception_centrale',
         'securite'
       )
     )
   )
   ```
4. Cliquez sur **"Review"** puis **"Save policy"**

#### Politique 4 : SUPPRESSION (DELETE)

1. Cliquez sur **"New Policy"**
2. Sélectionnez **"For full customization"**
3. Configurez :
   - **Policy name** : `Admins can delete identity documents storage`
   - **Allowed operation** : `DELETE`
   - **Target roles** : `authenticated`
   - **USING expression** : Copiez-collez ce code :
   ```sql
   bucket_id = 'identity-documents'
   AND EXISTS (
     SELECT 1 FROM profiles 
     WHERE profiles.id = auth.uid() 
     AND profiles.role IN (
       'admin_national',
       'admin_provincial',
       'admin_district'
     )
   )
   ```
4. Cliquez sur **"Review"** puis **"Save policy"**

## ✅ Vérification

Après avoir créé toutes les politiques :

1. **Testez l'upload** depuis l'application
2. **Vérifiez les logs** dans Supabase Dashboard → Logs → API
3. L'erreur "new row violates row-level security policy" devrait disparaître

## 🔍 Rôles Autorisés

Les rôles suivants peuvent maintenant uploader des documents d'identité :
- ✅ `admin_national`, `admin_provincial`, `admin_district`
- ✅ `agent_accueil`
- ✅ `chef_service`
- ✅ `chef_protocole`
- ✅ `protocole_orientation`
- ✅ `reception_centrale` ← **Inclus !**
- ✅ `securite`

## 📝 Note

Si vous préférez utiliser SQL, vous devez être connecté en tant qu'administrateur du projet Supabase ou utiliser un compte avec les privilèges `postgres` (superuser).

