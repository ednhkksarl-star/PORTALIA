# CorviaX - Système de Gestion Administrative

Système de gestion administrative pour le Ministère de l'Intérieur, Sécurité, Décentralisation et Affaires Coutumières (MISDAC).

## 🚀 Fonctionnalités

### Gestion des Visiteurs
- Enregistrement des visiteurs avec informations complètes
- Suivi des statuts (Présent, Départi, Attendu)
- Gestion par service concerné
- Recherche et filtres avancés

### Gestion des Courriers
- Gestion des courriers entrants et sortants
- Suivi des statuts (Enregistré, Assigné, En cours, Traité, Rejeté)
- Classification (Public, Confidentiel, Secret)
- Recherche et filtres avancés

### Ordres de Mission
- Création et gestion des ordres de mission
- Génération de PDF avec QR code sécurisé
- Suivi des statuts et approbations
- Gestion des agents et localisations

### Statistiques
- Tableau de bord avec statistiques dynamiques
- Graphiques de répartition
- Activité récente
- Aperçu rapide

### Recherche Avancée
- Recherche multi-critères (Visiteurs, Courriers, Missions)
- Filtres avancés par statut, dates, services
- Tri personnalisable
- Affichage en cartes colorées

### Export de Données
- Export CSV (Visiteurs, Courriers, Missions)
- Export base de données (JSON)
- Génération en masse des ordres de mission PDF

### Gestion des Utilisateurs
- CRUD complet des utilisateurs
- Gestion des rôles et permissions
- Gestion des services/entités

## 🛠️ Technologies

- **Frontend**: React.js, Tailwind CSS
- **Backend**: Node.js, Express.js
- **Base de données**: Supabase (PostgreSQL)
- **Authentification**: Supabase Auth
- **PDF**: html2pdf.js, jsPDF
- **QR Code**: qrcode

## 📋 Prérequis

- Node.js (v14 ou supérieur)
- npm ou yarn
- Compte Supabase

## 🔧 Installation

### 1. Cloner le dépôt
```bash
git clone https://github.com/votre-username/corviax.git
cd corviax
```

### 2. Installer les dépendances

#### Frontend
```bash
cd frontend
npm install
```

#### Backend
```bash
cd ../backend
npm install
```

### 3. Configuration

#### Frontend (.env)
```env
REACT_APP_SUPABASE_URL=votre_url_supabase
REACT_APP_SUPABASE_ANON_KEY=votre_anon_key
```

#### Backend (.env)
```env
SUPABASE_URL=votre_url_supabase
SUPABASE_SERVICE_ROLE_KEY=votre_service_role_key
PORT=5000
```

### 4. Configuration Supabase

1. Créer un projet sur [Supabase](https://supabase.com)
2. Exécuter les migrations SQL dans `backend/supabase/` :
   - `schema.sql`
   - `migration_add_entities_rls.sql`
   - `migration_fix_rls_clean.sql`
   - `migration_add_service_status.sql`

3. Configurer l'authentification :
   - Activer "Enable email signup"
   - Activer "Auto Confirm User"

### 5. Lancer l'application

#### Frontend
```bash
cd frontend
npm start
```

#### Backend
```bash
cd backend
npm start
```

L'application sera accessible sur `http://localhost:3000`

## 📁 Structure du Projet

```
CorviaX/
├── frontend/          # Application React
│   ├── src/
│   │   ├── components/    # Composants React
│   │   ├── services/      # Services API
│   │   ├── templates/      # Templates PDF
│   │   └── assets/        # Assets statiques
│   └── public/
├── backend/           # API Node.js/Express
│   ├── routes/       # Routes API
│   ├── supabase/     # Migrations SQL
│   └── server.js     # Serveur Express
└── README.md
```

## 🚀 Déploiement

### Vercel (Frontend)

1. Installer Vercel CLI :
```bash
npm i -g vercel
```

2. Se connecter :
```bash
vercel login
```

3. Déployer :
```bash
cd frontend
vercel
```

4. Configurer les variables d'environnement dans le dashboard Vercel

### Backend

Le backend peut être déployé sur :
- Railway
- Render
- Heroku
- VPS

## 📝 Scripts Disponibles

### Frontend
- `npm start` - Démarrer le serveur de développement
- `npm run build` - Construire pour la production
- `npm test` - Lancer les tests

### Backend
- `npm start` - Démarrer le serveur
- `npm run dev` - Mode développement avec nodemon

## 🔐 Sécurité

- Row Level Security (RLS) activé sur Supabase
- Authentification via Supabase Auth
- QR codes sécurisés pour les ordres de mission
- Variables d'environnement pour les secrets

## 📄 Licence

© 2025 MISDAC - RD Congo

## 👥 Auteurs

Ministère de l'Intérieur, Sécurité, Décentralisation et Affaires Coutumières
