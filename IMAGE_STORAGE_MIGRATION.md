# Migration du Stockage des Images - Documentation

## Vue d'ensemble

Ce document décrit la migration du système de stockage des images et documents des agents, passant d'un stockage BLOB dans la base de données MySQL à un stockage basé sur des fichiers dans le système de fichiers.

## Changements effectués

### 1. Structure de la base de données

**Avant :**
- Les colonnes `photo`, `document_cni`, et `document_carte_electeur` étaient de type `LONGBLOB`
- Les images étaient stockées directement dans la base de données

**Après :**
- Les colonnes sont maintenant de type `VARCHAR(500)`
- Les images sont stockées comme fichiers dans le système de fichiers
- Les colonnes contiennent des chemins relatifs (ex: `/uploads/photos/photo-1234567890.jpg`)

**Migration SQL :**
- Fichier : `backend/migrations/010_change_photo_to_file_path.sql`
- Exécuté via : `npm run migrate`

### 2. Structure des dossiers

Les fichiers sont maintenant stockés dans :
```
backend/
  uploads/
    photos/          # Photos des agents
    documents/       # Documents CNI et cartes d'électeur
```

### 3. Backend - Configuration

#### 3.1. Serveur Express (`backend/server.js`)
- Ajout de la configuration pour servir les fichiers statiques :
  ```javascript
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
  ```
- Création automatique des dossiers nécessaires au démarrage

#### 3.2. Routes Agents (`backend/routes/agents.js`)
- **Multer** configuré avec `diskStorage` pour sauvegarder les fichiers sur le disque
- Les fichiers uploadés sont sauvegardés avec des noms uniques (timestamp + random)
- Les chemins relatifs sont stockés dans la base de données
- Tous les endpoints qui retournent des agents convertissent automatiquement les chemins en URLs complètes

#### 3.3. Utilitaire de fichiers (`backend/utils/file-helper.js`)
Nouveau module avec les fonctions suivantes :
- `getFileUrl(filePath, req)` : Convertit un chemin relatif en URL complète
- `bufferToDataUrl(buffer, mimeType)` : Convertit un Buffer en data URL base64
- `processFileField(field, req)` : Traite un champ photo/document et retourne l'URL appropriée
  - Gère les chemins de fichiers → URLs complètes
  - Gère les anciens BLOBs → data URLs base64
  - Gère les URLs déjà complètes → retourne tel quel

### 4. Frontend - Affichage

#### 4.1. Composant Recherche (`frontend/src/components/Recherche.js`)
- Affichage amélioré de la photo dans le modal de détails
- Gestion des erreurs de chargement avec fallback (avatar avec initiales)
- Affichage des documents CNI et carte d'électeur avec liens de téléchargement

### 5. Migration des données existantes

#### Script de migration (`backend/migrations/migrate_blobs_to_files.js`)
Script pour migrer les anciennes données BLOB vers des fichiers :
```bash
npm run migrate:blobs
```

**Fonctionnalités :**
- Détecte les agents avec des BLOBs dans la base de données
- Extrait les BLOBs et les sauvegarde comme fichiers
- Met à jour la base de données avec les nouveaux chemins
- Affiche un rapport de migration

**Note :** Si aucune donnée BLOB n'est trouvée, le script s'exécute sans erreur.

## Utilisation

### Upload d'une nouvelle image

1. L'utilisateur sélectionne une photo dans le formulaire d'enrôlement
2. Le fichier est uploadé via `multipart/form-data`
3. Multer sauvegarde le fichier dans `uploads/photos/`
4. Le chemin relatif est stocké dans la base de données
5. Lors de la récupération, le backend convertit automatiquement le chemin en URL complète

### Affichage d'une image

1. Le frontend reçoit une URL complète (ex: `http://localhost:5003/uploads/photos/photo-123.jpg`)
2. L'image est chargée depuis le serveur statique
3. En cas d'erreur, un avatar avec initiales est affiché

## Avantages de cette approche

1. **Performance** : Les fichiers ne sont plus chargés depuis la base de données
2. **Scalabilité** : Plus facile de gérer de grandes quantités de fichiers
3. **Maintenance** : Plus simple de sauvegarder et restaurer les fichiers
4. **Compatibilité** : Support des anciennes données BLOB via conversion automatique
5. **Flexibilité** : Possibilité d'utiliser un CDN ou un service de stockage externe

## Compatibilité

Le système est rétrocompatible :
- Les anciennes données BLOB sont automatiquement converties en data URLs base64
- Les nouvelles données utilisent des chemins de fichiers
- Le frontend gère les deux formats de manière transparente

## Dépannage

### Les images ne s'affichent pas

1. Vérifier que le serveur backend est démarré
2. Vérifier que les dossiers `uploads/photos` et `uploads/documents` existent
3. Vérifier que les fichiers existent physiquement sur le disque
4. Vérifier la console du navigateur pour les erreurs CORS ou 404
5. Vérifier que le serveur sert bien les fichiers statiques sur `/uploads`

### Migration des anciennes données

Si vous avez des données BLOB existantes :
```bash
cd backend
npm run migrate:blobs
```

## Fichiers modifiés

### Backend
- `backend/server.js` - Configuration du serveur de fichiers statiques
- `backend/routes/agents.js` - Gestion des uploads et conversion des URLs
- `backend/database/database.js` - Stockage des chemins au lieu de BLOBs
- `backend/utils/file-helper.js` - **NOUVEAU** - Utilitaires pour les fichiers
- `backend/utils/pdf-generator.js` - Lecture des fichiers depuis le système de fichiers
- `backend/migrations/010_change_photo_to_file_path.sql` - Migration SQL
- `backend/migrations/migrate_blobs_to_files.js` - **NOUVEAU** - Script de migration

### Frontend
- `frontend/src/components/Recherche.js` - Affichage amélioré des images et documents

## Commandes utiles

```bash
# Exécuter les migrations de base de données
cd backend && npm run migrate

# Migrer les BLOBs vers fichiers
cd backend && npm run migrate:blobs

# Vérifier le statut des migrations
cd backend && npm run migrate:status
```

