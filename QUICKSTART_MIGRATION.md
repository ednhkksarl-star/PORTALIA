# Guide de Démarrage Rapide - Migration React.js + Node.js

## 🚀 Démarrage Rapide

### 1. Configuration MySQL

Assurez-vous que MySQL est installé et en cours d'exécution.

Créez la base de données :
```sql
CREATE DATABASE idtrack_db;
```

### 2. Configuration Backend

1. Allez dans le dossier backend :
```bash
cd backend
```

2. Installez les dépendances :
```bash
npm install
```

3. Modifiez `backend/config.json` avec vos paramètres MySQL :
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

4. Démarrez le serveur backend :
```bash
npm start
# ou pour le développement
npm run dev
```

Le backend sera accessible sur `http://localhost:3001`

### 3. Configuration Frontend

1. Ouvrez un nouveau terminal et allez dans le dossier frontend :
```bash
cd frontend
```

2. Installez les dépendances :
```bash
npm install
```

3. Le fichier `.env` est déjà configuré avec l'URL de l'API.

4. Démarrez l'application React :
```bash
npm start
```

L'application sera accessible sur `http://localhost:3000`

### 4. Connexion

- **URL** : http://localhost:3000
- **Mot de passe par défaut** : `Transport2024!` (configurable dans `backend/config.json`)

## 📁 Structure des Dossiers

```
IdTrack_Desk/
├── backend/                 # Backend Node.js
│   ├── database/           # Configuration MySQL
│   ├── routes/             # Routes API
│   │   ├── auth.js        # Authentification
│   │   ├── agents.js      # Gestion des agents
│   │   └── export.js      # Export/Import
│   ├── utils/              # Utilitaires
│   │   ├── pdf-generator.js
│   │   └── qrcode.js
│   ├── config.json         # Configuration
│   └── server.js           # Serveur Express
│
├── frontend/                # Frontend React
│   ├── src/
│   │   ├── components/    # Composants React
│   │   │   ├── Login.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Sidebar.js
│   │   │   ├── Enrolement.js
│   │   │   ├── Recherche.js
│   │   │   ├── Import.js
│   │   │   ├── Export.js
│   │   │   └── Statistiques.js
│   │   ├── services/      # Services API
│   │   │   └── api.js
│   │   ├── assets/        # Assets (logo)
│   │   ├── App.js
│   │   └── index.js
│   ├── public/
│   ├── tailwind.config.js
│   └── package.json
│
└── assets/                  # Assets originaux
```

## 🔧 Technologies

### Backend
- **Node.js** + **Express.js** : Serveur API REST
- **MySQL2** : Base de données
- **pdf-lib** : Génération de PDF
- **qrcode** : Génération de QR codes
- **crypto-js** : Chiffrement

### Frontend
- **React.js** : Framework UI
- **React Router** : Navigation
- **Tailwind CSS** : Styling
- **Axios** : Requêtes HTTP
- **PapaParse** : Parsing CSV
- **Poppins** : Police de caractères

## 📝 Notes Importantes

1. **MySQL doit être en cours d'exécution** avant de démarrer le backend
2. **Ports** :
   - Backend : 3001
   - Frontend : 3000
3. **Base de données** : Créée automatiquement au premier démarrage si elle n'existe pas
4. **CORS** : Configuré pour accepter les requêtes depuis le frontend

## 🐛 Dépannage

### Erreur de connexion MySQL
- Vérifiez que MySQL est en cours d'exécution
- Vérifiez les paramètres dans `backend/config.json`
- Vérifiez que la base de données existe

### Erreur CORS
- Vérifiez que le backend est démarré sur le port 3001
- Vérifiez l'URL dans `frontend/.env`

### Erreur d'import du logo
- Vérifiez que le fichier `logo-kinshasa.png` existe dans `frontend/src/assets/`

## 📚 Documentation Complète

Voir `README_MIGRATION.md` pour plus de détails.

