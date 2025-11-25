# Migration Electron vers React.js + Node.js + MySQL

Ce projet a été migré d'une application Electron vers une architecture web avec React.js (frontend) et Node.js (backend) utilisant MySQL comme base de données.

## Structure du Projet

```
IdTrack_Desk/
├── backend/              # Backend Node.js + Express
│   ├── database/         # Configuration MySQL
│   ├── routes/           # Routes API
│   ├── utils/            # Utilitaires (PDF, QR Code)
│   └── server.js         # Serveur Express
├── frontend/             # Frontend React.js
│   ├── src/
│   │   ├── components/   # Composants React
│   │   ├── services/    # Services API
│   │   └── App.js       # Application principale
│   └── public/          # Fichiers statiques
└── assets/              # Assets (logo, images)
```

## Installation

### Prérequis
- Node.js (v16 ou supérieur)
- MySQL (v8.0 ou supérieur)
- npm ou yarn

### Backend

1. Naviguer vers le dossier backend :
```bash
cd backend
```

2. Installer les dépendances :
```bash
npm install
```

3. Configurer MySQL dans `backend/config.json` :
```json
{
  "database": {
    "host": "localhost",
    "user": "root",
    "password": "votre_mot_de_passe",
    "database": "idtrack_db",
    "port": 3306
  }
}
```

4. Créer la base de données MySQL :
```sql
CREATE DATABASE idtrack_db;
```

5. Démarrer le serveur backend :
```bash
npm start
# ou pour le développement avec nodemon
npm run dev
```

Le serveur backend sera accessible sur `http://localhost:3001`

### Frontend

1. Naviguer vers le dossier frontend :
```bash
cd frontend
```

2. Installer les dépendances :
```bash
npm install
```

3. Configurer l'URL de l'API dans `frontend/.env` :
```
REACT_APP_API_URL=http://localhost:3001/api
```

4. Démarrer l'application React :
```bash
npm start
```

L'application frontend sera accessible sur `http://localhost:3000`

## Fonctionnalités

- ✅ Authentification par mot de passe
- ✅ Enrôlement d'agents avec photo, documents et empreinte digitale
- ✅ Recherche d'agents
- ✅ Import CSV
- ✅ Export base de données et CSV
- ✅ Génération de cartes PDF avec QR codes
- ✅ Statistiques

## Technologies Utilisées

### Backend
- Node.js
- Express.js
- MySQL2
- pdf-lib (génération PDF)
- qrcode (génération QR codes)
- crypto-js (chiffrement)

### Frontend
- React.js
- React Router
- Tailwind CSS
- Axios
- PapaParse (parsing CSV)
- Font Awesome (icônes)
- Poppins (police)

## Migration de SQLite vers MySQL

La base de données a été migrée de SQLite vers MySQL. Le schéma est identique, mais utilise maintenant les types MySQL appropriés :
- `BLOB` → `LONGBLOB` pour les images
- `TEXT` → `VARCHAR` ou `TEXT` selon la taille
- `INTEGER PRIMARY KEY AUTOINCREMENT` → `INT AUTO_INCREMENT PRIMARY KEY`

## Notes Importantes

1. **Configuration MySQL** : Assurez-vous que MySQL est installé et en cours d'exécution avant de démarrer le backend.

2. **Ports** : 
   - Backend : 3001
   - Frontend : 3000

3. **CORS** : Le backend est configuré pour accepter les requêtes depuis le frontend.

4. **Assets** : Les images (logo) doivent être copiées dans `frontend/public/assets/` ou `frontend/src/assets/` selon votre configuration.

5. **Base de données** : La base de données sera créée automatiquement au premier démarrage si elle n'existe pas.

## Scripts Disponibles

### Backend
- `npm start` : Démarrer le serveur en production
- `npm run dev` : Démarrer le serveur en mode développement (avec nodemon)

### Frontend
- `npm start` : Démarrer l'application en mode développement
- `npm run build` : Construire l'application pour la production
- `npm test` : Lancer les tests

## Support

Pour toute question ou problème, veuillez consulter la documentation ou contacter l'équipe de développement.

