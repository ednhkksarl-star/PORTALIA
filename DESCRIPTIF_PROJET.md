# 📋 DESCRIPTIF COMPLET DU PROJET IDTRACK

## 🎯 Vue d'Ensemble

**IdTrack** est une application web complète développée pour le **Ministère Provincial du Transport et Mobilité Urbaine de Kinshasa (MPTMU)**. Elle permet l'enregistrement, la gestion et l'identification des agents terrain du ministère.

### Informations Générales
- **Nom du projet** : IdTrack - Identification Agents Terrain
- **Client** : Ministère Provincial du Transport et Mobilité Urbaine - Kinshasa
- **Version** : 1.0.0
- **Date de création** : Janvier 2025
- **Architecture** : Application full-stack (Frontend React + Backend Node.js)

---

## 🏗️ Architecture Technique

### Stack Technologique

#### **Backend (Node.js + Express)**
- **Framework** : Express.js 4.18.2
- **Base de données** : MySQL 8.0+ (via mysql2)
- **Authentification** : JWT (jsonwebtoken)
- **Génération PDF** : pdf-lib 1.17.1
- **QR Codes** : qrcode 1.5.3
- **Cryptographie** : crypto-js 4.2.0
- **Upload de fichiers** : multer 2.0.2
- **Gestion des variables d'environnement** : dotenv 16.3.1
- **Port par défaut** : 5003

#### **Frontend (React.js)**
- **Framework** : React 18.2.0
- **Routing** : React Router DOM 6.20.0
- **Styling** : Tailwind CSS 3.4.1
- **Requêtes HTTP** : Axios 1.13.2
- **Parsing CSV** : PapaParse 5.5.3
- **Sélection avancée** : React Select 5.10.2
- **Port par défaut** : 3000

---

## 📁 Structure du Projet

```
IdTrack_Desk/
├── assets/                          # Ressources statiques
│   ├── carte-arriere.jpg            # Modèle de carte (verso)
│   ├── carte-avant.jpg              # Modèle de carte (recto)
│   └── logo-kinshasa.png            # Logo du ministère
│
├── backend/                         # Application serveur Node.js
│   ├── config.js                    # Configuration centralisée
│   ├── config.json                  # Fichier de configuration JSON
│   ├── server.js                    # Point d'entrée du serveur
│   │
│   ├── database/                    # Gestion de la base de données
│   │   └── database.js              # Module de connexion et opérations DB
│   │
│   ├── middleware/                  # Middlewares Express
│   │   └── auth.js                 # Middleware d'authentification JWT
│   │
│   ├── routes/                      # Routes API REST
│   │   ├── auth.js                 # Routes d'authentification
│   │   ├── agents.js               # Routes CRUD agents
│   │   ├── bureaux.js              # Routes gestion bureaux
│   │   ├── cellules.js             # Routes gestion cellules
│   │   ├── export.js               # Routes d'export (CSV, PDF, DB)
│   │   └── utilisateurs.js         # Routes gestion utilisateurs
│   │
│   ├── utils/                       # Utilitaires
│   │   ├── file-helper.js          # Gestion des fichiers uploadés
│   │   ├── pdf-generator.js        # Génération de cartes PDF
│   │   └── qrcode.js               # Génération de QR codes sécurisés
│   │
│   ├── migrations/                  # Migrations SQL
│   │   ├── 001_create_migrations_table.sql
│   │   ├── 002_create_agents_table.sql
│   │   ├── 003_create_bureaux_table.sql
│   │   ├── 004_create_cellules_table.sql
│   │   ├── 005_create_categories_table.sql
│   │   ├── 006_create_audit_logs_table.sql
│   │   ├── 007_create_exports_table.sql
│   │   ├── 008_create_sessions_table.sql
│   │   ├── 009_create_utilisateurs_table.sql
│   │   ├── 010_change_photo_to_file_path.sql
│   │   ├── migrate.js              # Script d'exécution des migrations
│   │   ├── seed_admin_user.js      # Script de création utilisateur admin
│   │   └── seed_demo_data.js       # Script de données de démonstration
│   │
│   ├── exports/                     # Fichiers exportés
│   │   ├── backup/                 # Sauvegardes de base de données
│   │   ├── cartes/                 # Cartes PDF générées
│   │   └── csv/                    # Exports CSV
│   │
│   └── uploads/                     # Fichiers uploadés
│       ├── documents/              # Documents d'identité (CNI, carte électeur)
│       └── photos/                # Photos d'identité
│
├── frontend/                        # Application React
│   ├── public/                     # Fichiers statiques publics
│   │   ├── index.html
│   │   └── favicon.ico
│   │
│   └── src/                        # Code source React
│       ├── App.js                  # Composant principal
│       ├── App.css                 # Styles globaux
│       ├── index.js                # Point d'entrée React
│       │
│       ├── components/             # Composants React
│       │   ├── Login.js           # Page de connexion
│       │   ├── Dashboard.js       # Tableau de bord principal
│       │   ├── Sidebar.js         # Menu latéral
│       │   ├── Enrolement.js      # Formulaire d'enrôlement
│       │   ├── Recherche.js       # Recherche d'agents
│       │   ├── Statistiques.js    # Tableau de statistiques
│       │   ├── Export.js          # Interface d'export
│       │   ├── Import.js          # Interface d'import CSV
│       │   ├── Bureaux.js         # Gestion des bureaux
│       │   ├── Cellules.js        # Gestion des cellules
│       │   ├── Utilisateurs.js    # Gestion des utilisateurs
│       │   └── Profil.js          # Profil utilisateur
│       │
│       └── services/              # Services API
│           └── api.js             # Client Axios configuré
│
└── batch/                          # Fichiers batch
    └── modele_import.csv          # Modèle CSV pour import
```

---

## 🗄️ Structure de la Base de Données

### Tables Principales

#### 1. **agents** (Table principale)
Contient toutes les informations des agents terrain.

**Colonnes clés :**
- `id` : Identifiant unique auto-incrémenté
- `matricule` : Matricule unique (format: MPTMU-KIN-XXXXXX)
- `nom`, `prenom` : Nom et prénom
- `sexe` : Genre (M/F)
- `date_naissance`, `lieu_naissance`, `nationalite` : Informations personnelles
- `telephone`, `email`, `adresse` : Coordonnées
- `photo` : Chemin vers la photo (migré depuis BLOB)
- `categorie` : Catégorie professionnelle
- `bureau`, `cellule` : Affectation géographique
- `grade` : Grade professionnel
- `empreinte_digitale` : Empreinte biométrique (texte)
- `document_cni`, `document_carte_electeur` : Chemins vers documents
- `qr_code` : Code QR sécurisé (JSON signé HMAC)
- `uuid` : Identifiant unique universel (UUID v4)
- `statut` : Statut (actif/inactif)
- `date_enregistrement` : Timestamp d'enregistrement

**Index :** matricule, uuid, nom+prenom, bureau, cellule, statut

#### 2. **bureaux**
Normalisation des bureaux régionaux.

**Colonnes :**
- `id`, `nom` (unique), `code` (unique), `description`
- `adresse`, `telephone`, `email`, `responsable`
- `statut`, `date_creation`, `date_modification`

#### 3. **cellules**
Normalisation des cellules locales (liées aux bureaux).

**Colonnes :**
- `id`, `nom`, `code`, `bureau_id` (FK vers bureaux)
- `description`, `adresse`, `telephone`, `email`, `responsable`
- `statut`, `date_creation`, `date_modification`

**Contrainte :** Une cellule ne peut avoir le même nom dans un même bureau

#### 4. **categories**
Catégories d'agents normalisées.

**Catégories par défaut :**
- Chef de bureau (niveau 1)
- Chef de cellule (niveau 2)
- Superviseur (niveau 3)
- Inspecteur (niveau 3)
- Relais terrain (niveau 4)
- Taxateur (niveau 5)
- Contrôleur (niveau 5)

#### 5. **utilisateurs**
Gestion des utilisateurs de l'application.

**Colonnes :**
- `id`, `username` (unique), `email` (unique)
- `password` (hashé avec PBKDF2)
- `nom`, `prenom`, `role` (admin/user)
- `telephone`, `statut`
- `date_creation`, `date_modification`, `derniere_connexion`

#### 6. **audit_logs**
Journalisation des actions pour audit.

**Colonnes :**
- `id`, `action`, `table_name`, `record_id`
- `user_ip`, `user_agent`
- `old_values`, `new_values` (JSON)
- `description`, `created_at`

#### 7. **exports**
Suivi des exports effectués.

**Colonnes :**
- `id`, `type_export`, `format`, `file_path`
- `file_size`, `nombre_enregistrements`
- `statut`, `message_erreur`
- `created_by`, `created_at`, `completed_at`

#### 8. **sessions**
Gestion des sessions utilisateurs.

**Colonnes :**
- `id`, `session_token` (unique)
- `user_ip`, `user_agent`
- `is_active`, `expires_at`
- `created_at`, `last_activity`

#### 9. **migrations**
Suivi des migrations SQL exécutées.

**Colonnes :**
- `id`, `name` (unique), `executed_at`

---

## 🎨 Interface Utilisateur

### Charte Graphique

| Élément | Couleur | Code Hex |
|---------|---------|----------|
| Primaire (boutons, accents) | Vert turquoise | `#00A896` |
| Arrière-plan écran | Gris très clair | `#F0F0F0` |
| Cartes/modales | Blanc | `#FFFFFF` |
| Éléments inactifs | Gris clair | `#E0E0E0` |
| Texte | Gris foncé | `#333333` |

### Composants Principaux

1. **Login** : Authentification par mot de passe
2. **Dashboard** : Vue d'ensemble avec sidebar de navigation
3. **Enrôlement** : Formulaire complet d'enregistrement d'agent
   - Capture photo via webcam
   - Upload de documents (CNI, carte électeur)
   - Formulaire multi-sections
4. **Recherche** : Recherche avancée avec filtres
5. **Statistiques** : Graphiques et métriques
6. **Export** : Export CSV, PDF, base de données
7. **Import** : Import CSV en masse
8. **Bureaux/Cellules** : Gestion des structures organisationnelles
9. **Utilisateurs** : Gestion des comptes utilisateurs

---

## 🔐 Sécurité

### Authentification
- **Méthode** : JWT (JSON Web Tokens)
- **Mot de passe par défaut** : `Transport2024!` (configurable)
- **Hashage** : PBKDF2 avec salt (1000 itérations, SHA-512)

### QR Codes Sécurisés
- **Signature** : HMAC-SHA256
- **Contenu** : JSON avec matricule, UUID, nom, prénom, catégorie, timestamp, signature
- **Protection** : Contrefaçon impossible sans la clé secrète

### Base de Données
- **Chiffrement des exports** : AES-256
- **Clé de chiffrement** : Configurable dans `config.json`

### Stockage des Fichiers
- **Photos** : Stockées dans `uploads/photos/`
- **Documents** : Stockés dans `uploads/documents/`
- **Migration** : Les BLOB ont été migrés vers des chemins de fichiers

---

## 📊 Fonctionnalités Principales

### 1. Enrôlement des Agents
- ✅ Capture photo via webcam intégrée
- ✅ Upload de documents d'identité (CNI, carte électeur)
- ✅ Formulaire complet avec validation
- ✅ Génération automatique de matricule (MPTMU-KIN-XXXXXX)
- ✅ Génération d'UUID unique
- ✅ Génération de QR code sécurisé
- ✅ Génération automatique de carte PDF

### 2. Recherche et Consultation
- ✅ Recherche par nom, prénom, matricule
- ✅ Filtres par bureau, cellule, statut
- ✅ Affichage en tableau interactif
- ✅ Visualisation des détails complets
- ✅ Visualisation des cartes PDF

### 3. Gestion
- ✅ Modification des informations agents
- ✅ Changement de statut (actif/inactif)
- ✅ Suppression d'agents
- ✅ Gestion des bureaux et cellules
- ✅ Gestion des utilisateurs

### 4. Statistiques
- ✅ Nombre total d'agents
- ✅ Répartition par sexe
- ✅ Nombre de bureaux et cellules
- ✅ Graphiques visuels

### 5. Import/Export
- ✅ **Import CSV** : Import en masse depuis fichier CSV
- ✅ **Export CSV** : Export pour Excel
- ✅ **Export Base de données** : Sauvegarde cryptée (AES-256)
- ✅ **Génération de cartes PDF** : Génération en masse de toutes les cartes

### 6. Génération de Cartes d'Identification
- ✅ **Format** : PDF recto-verso professionnel
- ✅ **Page avant** : Photo, informations essentielles, QR code
- ✅ **Page arrière** : Informations complémentaires, instructions
- ✅ **Design** : Respect de la charte graphique (#00A896)
- ✅ **QR Code** : Intégré et scannable

---

## 🔧 Configuration

### Fichier `backend/config.json`

```json
{
  "security": {
    "adminPassword": "Transport2024!",
    "dbEncryptionKey": "IdTrackTransportKinshasa2024SecretKey"
  },
  "database": {
    "host": "localhost",
    "user": "root",
    "password": "",
    "database": "idtrack_db",
    "port": 3306
  },
  "idFormat": {
    "prefix": "MPTMU-KIN",
    "startNumber": 1,
    "padding": 6
  }
}
```

### Variables d'Environnement (`.env`)

Le projet supporte également les variables d'environnement (priorité sur `config.json`) :
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`
- `ADMIN_PASSWORD`
- `DB_ENCRYPTION_KEY`
- `ID_PREFIX`, `ID_START_NUMBER`, `ID_PADDING`
- `PORT` (port du serveur backend)

---

## 🚀 Installation et Démarrage

### Prérequis
- Node.js 16+
- MySQL 8.0+
- npm ou yarn

### Installation Backend

```bash
cd backend
npm install
```

### Installation Frontend

```bash
cd frontend
npm install
```

### Configuration Base de Données

1. Créer la base de données MySQL
2. Configurer les identifiants dans `backend/config.json` ou `.env`
3. Exécuter les migrations :

```bash
cd backend
npm run migrate
```

### Démarrage

**Backend :**
```bash
cd backend
npm start
# ou pour le développement
npm run dev
```

**Frontend :**
```bash
cd frontend
npm start
```

---

## 📝 Scripts Disponibles

### Backend
- `npm start` : Démarrer le serveur en production
- `npm run dev` : Démarrer avec nodemon (développement)
- `npm run migrate` : Exécuter les migrations
- `npm run migrate:status` : Vérifier l'état des migrations
- `npm run migrate:blobs` : Migrer les BLOB vers fichiers
- `npm run seed:admin` : Créer un utilisateur admin
- `npm run seed:demo` : Charger des données de démonstration

### Frontend
- `npm start` : Démarrer le serveur de développement
- `npm run build` : Construire pour la production
- `npm test` : Lancer les tests

---

## 🔄 Format d'Import CSV

Le fichier CSV doit contenir les colonnes suivantes :

```csv
Nom,Prenom,Sexe,DateNaissance,LieuNaissance,Nationalite,Telephone,Email,Adresse,Categorie,Bureau,Cellule,Grade,Statut
```

Un modèle est disponible dans `batch/modele_import.csv`.

---

## 📄 Format du QR Code

Le QR code généré contient un JSON signé avec HMAC-SHA256 :

```json
{
  "matricule": "MPTMU-KIN-000001",
  "uuid": "unique-uuid-v4",
  "nom": "KABILA",
  "prenom": "Joseph",
  "categorie": "Taxateur",
  "timestamp": 1234567890,
  "signature": "hmac-signature"
}
```

---

## 🎯 Catégories d'Agents

- **Chef de bureau** : Responsable d'un bureau régional
- **Chef de cellule** : Responsable d'une cellule locale
- **Superviseur** : Superviseur régional
- **Relais terrain** : Agent de liaison terrain
- **Taxateur** : Agent chargé de la taxation
- **Contrôleur** : Agent de contrôle terrain
- **Inspecteur** : Inspecteur général

---

## 📚 Documentation Additionnelle

Le projet contient plusieurs fichiers de documentation :
- `README.md` : Documentation principale
- `README_MIGRATION.md` : Documentation de migration
- `QUICKSTART_MIGRATION.md` : Guide de démarrage rapide
- `AUTHENTICATION.md` : Documentation d'authentification
- `UTILISATEURS_API.md` : Documentation API utilisateurs
- `TABLES_DOCUMENTATION.md` : Documentation détaillée des tables
- `FILE_UPLOAD_CHECKLIST.md` : Checklist upload de fichiers
- `FRONTEND_TROUBLESHOOTING.md` : Dépannage frontend
- `IMAGE_STORAGE_MIGRATION.md` : Migration du stockage d'images

---

## 🔍 Points Techniques Importants

### Migration BLOB vers Fichiers
Le projet a migré le stockage des photos et documents depuis des BLOB MySQL vers des fichiers sur le système de fichiers. Les chemins sont stockés dans la base de données.

### Système de Migrations
Le projet utilise un système de migrations SQL versionnées pour gérer l'évolution du schéma de base de données.

### Authentification JWT
L'authentification utilise JWT avec stockage dans le localStorage côté frontend.

### Génération de Matricules
Les matricules sont générés automatiquement au format `MPTMU-KIN-XXXXXX` où XXXXXX est un numéro séquentiel avec padding.

---

## 📞 Support

**Ministère Provincial de Transport et Mobilité Urbaine - Kinshasa**
- Email: info@mptmu-kinshasa.cd
- Adresse: Kinshasa, RDC

---

## 📄 Licence

© 2025 MPTMU Kinshasa - Tous droits réservés

---

**Version** : 1.0.0  
**Dernière mise à jour** : Janvier 2025  
**Développé pour** : Ministère Provincial de Transport et Mobilité Urbaine de Kinshasa

