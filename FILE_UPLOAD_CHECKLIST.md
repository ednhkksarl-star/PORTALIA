# Checklist - Vérification du Système d'Upload de Fichiers

## ✅ Corrections apportées

### 1. Frontend - `frontend/src/services/api.js`
- **Problème identifié** : L'instance axios avait un header par défaut `Content-Type: application/json` qui empêchait l'envoi correct de FormData
- **Solution** : Modification de la fonction `addAgent` pour détecter FormData et ne pas définir de Content-Type (le navigateur le fera automatiquement avec le boundary)

### 2. Backend - `backend/routes/agents.js`
- **Vérification** : Multer est correctement configuré avec `diskStorage`
- **Vérification** : Les fichiers sont sauvegardés dans `uploads/photos/` et `uploads/documents/`
- **Vérification** : Les chemins relatifs sont correctement construits (`/uploads/photos/filename.jpg`)
- **Ajout** : Logs de débogage pour tracer le flux d'upload

### 3. Backend - `backend/database/database.js`
- **Vérification** : Les chemins de fichiers sont bien stockés dans les colonnes VARCHAR(500)
- **Ajout** : Logs de débogage pour vérifier la sauvegarde en base de données

### 4. Frontend - `frontend/src/components/Enrolement.js`
- **Vérification** : Les fichiers sont correctement ajoutés au FormData
- **Vérification** : Gestion correcte des Blobs (photos capturées) et Files (fichiers sélectionnés)
- **Ajout** : Logs de débogage pour vérifier l'envoi

## 🔍 Points de vérification

### Structure des dossiers
```
backend/
  uploads/
    photos/          ✅ Créé automatiquement
    documents/       ✅ Créé automatiquement
```

### Flux d'upload

1. **Frontend (`Enrolement.js`)**
   - ✅ Création du FormData
   - ✅ Ajout des champs du formulaire (tous convertis en strings)
   - ✅ Ajout des fichiers (photo, document_cni, document_carte_electeur)
   - ✅ Envoi via `addAgent(data)`

2. **API Service (`api.js`)**
   - ✅ Détection de FormData
   - ✅ Suppression du header Content-Type pour FormData
   - ✅ Envoi de la requête POST à `/api/agents`

3. **Backend Route (`routes/agents.js`)**
   - ✅ Middleware `authenticate` pour vérifier le token
   - ✅ Middleware `upload.fields()` pour recevoir les fichiers
   - ✅ Multer sauvegarde les fichiers sur le disque
   - ✅ Construction des chemins relatifs
   - ✅ Passage des données à `Database.addAgent()`

4. **Database (`database/database.js`)**
   - ✅ Insertion des chemins dans la table `agents`
   - ✅ Colonnes : `photo`, `document_cni`, `document_carte_electeur` (VARCHAR(500))

5. **Serving Static Files (`server.js`)**
   - ✅ `app.use('/uploads', express.static(path.join(__dirname, 'uploads')))`
   - ✅ Les fichiers sont accessibles via `http://localhost:5003/uploads/photos/filename.jpg`

## 🧪 Tests à effectuer

### Test 1 : Upload d'une photo
1. Aller sur la page d'enrôlement
2. Remplir le formulaire
3. Sélectionner ou capturer une photo
4. Cliquer sur "Enregistrer l'Agent"
5. **Vérifier** :
   - Console backend : Les logs montrent le fichier reçu
   - Dossier `backend/uploads/photos/` : Le fichier existe
   - Base de données : La colonne `photo` contient `/uploads/photos/filename.jpg`

### Test 2 : Upload d'un document CNI
1. Même processus avec un fichier PDF ou image
2. **Vérifier** :
   - Dossier `backend/uploads/documents/` : Le fichier existe
   - Base de données : La colonne `document_cni` contient `/uploads/documents/filename.pdf`

### Test 3 : Affichage de l'image
1. Aller sur la page de recherche
2. Cliquer sur "Détails" d'un agent avec photo
3. **Vérifier** :
   - L'image s'affiche correctement
   - L'URL est `http://localhost:5003/uploads/photos/filename.jpg`

## 🐛 Dépannage

### Les fichiers ne sont pas sauvegardés
1. Vérifier les logs du backend (console)
2. Vérifier que les dossiers `uploads/photos/` et `uploads/documents/` existent
3. Vérifier les permissions d'écriture sur ces dossiers

### Les chemins ne sont pas sauvegardés en base de données
1. Vérifier les logs dans `database.js`
2. Vérifier que les colonnes sont bien de type VARCHAR(500)
3. Vérifier la requête SQL dans les logs

### Les images ne s'affichent pas
1. Vérifier que le serveur backend est démarré
2. Vérifier que les fichiers existent physiquement
3. Vérifier l'URL dans la console du navigateur (Network tab)
4. Vérifier que le serveur sert bien les fichiers statiques

### Erreur "Content-Type" dans la console
1. Vérifier que `api.js` détecte bien FormData
2. Vérifier que le header Content-Type est bien supprimé pour FormData

## 📝 Logs de débogage

Les logs suivants sont maintenant disponibles :

**Frontend (Console navigateur)** :
- `📤 Envoi des données:` - Affiche les fichiers envoyés
- `FormData keys:` - Liste les clés du FormData

**Backend (Console serveur)** :
- `📤 Nouvel agent en cours d'enregistrement...` - Début de l'enregistrement
- `📁 Fichiers reçus:` - Liste des fichiers reçus par multer
- `💾 Chemins de fichiers à sauvegarder:` - Chemins construits
- `💾 Sauvegarde dans la base de données:` - Données avant insertion
- `✅ Données sauvegardées avec succès` - Confirmation de sauvegarde
- `✅ Agent enregistré avec succès` - Fin du processus

## ✅ Résultat attendu

Après un upload réussi :
1. Les fichiers sont physiquement présents dans `backend/uploads/`
2. Les chemins sont sauvegardés dans la table `agents`
3. Les images s'affichent correctement dans le frontend
4. Les documents sont accessibles via les liens dans le modal de détails

