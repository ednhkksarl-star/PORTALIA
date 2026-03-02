# 📱 Guide PWA - TriGest

## 🎯 Vue d'ensemble

TriGest est maintenant disponible en **Progressive Web App (PWA)**, permettant l'installation sur smartphones et tablettes.

## 🔗 Routes PWA disponibles

### 1. `/public` - Formulaire Public de Demande d'Audience
- **URL**: https://trigest.vercel.app/public
- **Public**: Oui (pas de connexion requise)
- **Usage**: Permet au grand public de faire des demandes d'audience

### 2. `/audience` - Gestion des Audiences (Standalone)
- **URL**: https://trigest.vercel.app/audience
- **Public**: Non (connexion requise)
- **Usage**: Pour les hôtes et protocoles pour gérer les audiences sans sidebar complète
- **Accès autorisé**: 
  - Admin National
  - Admin Provincial
  - Chef de Service
  - Agent d'Accueil (Protocole)

## 📲 Installation sur Smartphone

### Android (Chrome)
1. Ouvrir https://trigest.vercel.app/public ou https://trigest.vercel.app/audience
2. Appuyer sur le menu (3 points) en haut à droite
3. Sélectionner **"Ajouter à l'écran d'accueil"** ou **"Installer l'application"**
4. Confirmer l'installation
5. L'application apparaîtra sur l'écran d'accueil avec l'icône TriGest

### iOS (Safari)
1. Ouvrir https://trigest.vercel.app/public ou https://trigest.vercel.app/audience
2. Appuyer sur le bouton **Partager** (icône carré avec flèche)
3. Faire défiler et sélectionner **"Sur l'écran d'accueil"**
4. Personnaliser le nom si nécessaire
5. Appuyer sur **"Ajouter"**
6. L'application apparaîtra sur l'écran d'accueil

## ✨ Fonctionnalités PWA

### Service Worker
- **Cache intelligent**: Les ressources statiques sont mises en cache
- **Mode hors ligne**: L'application fonctionne partiellement sans connexion
- **Performance**: Chargement plus rapide grâce au cache

### Manifest
- **Icônes**: Logo TriGest comme icône de l'application
- **Thème**: Couleur primaire #00A896
- **Affichage**: Mode standalone (sans barre d'adresse du navigateur)
- **Orientation**: Portrait principalement

### Shortcuts (Raccourcis)
L'application propose des raccourcis rapides :
- **Demander une audience**: Accès direct à `/public`
- **Gérer les audiences**: Accès direct à `/audience`

## 🔧 Configuration Technique

### Fichiers créés/modifiés

1. **`frontend/public/manifest.json`**
   - Configuration PWA avec icônes, thème, shortcuts

2. **`frontend/public/sw.js`**
   - Service Worker pour le cache et le mode hors ligne

3. **`frontend/src/index.js`**
   - Enregistrement automatique du Service Worker

4. **`frontend/public/index.html`**
   - Meta tags PWA (Apple Touch Icons, theme-color, etc.)

5. **`frontend/src/components/Audiences/AudienceStandalone.js`**
   - Nouveau composant pour la route `/audience` (sans sidebar)

6. **`frontend/src/App.js`**
   - Ajout de la route `/audience`

## 🎨 Personnalisation

### Changer les icônes
Remplacer les fichiers dans `frontend/public/`:
- `logo192.png` - 192x192px (icône Android)
- `logo512.png` - 512x512px (icône iOS et haute résolution)
- `favicon.ico` - 16x16 à 64x64px

### Modifier les couleurs
Dans `frontend/public/manifest.json`:
- `theme_color`: Couleur de la barre de statut
- `background_color`: Couleur de fond au démarrage

## 🔐 Sécurité

- Les routes `/public` sont publiques (pas d'authentification)
- La route `/audience` nécessite une authentification Supabase
- Le Service Worker ne cache pas les requêtes API (`/api/*`)
- Les données sensibles restent sécurisées via Supabase Auth

## 📝 Notes importantes

1. **HTTPS requis**: Les PWA nécessitent HTTPS (automatique sur Vercel)
2. **Service Worker**: S'active automatiquement au premier chargement
3. **Mise à jour**: Le Service Worker se met à jour automatiquement lors des déploiements
4. **Cache**: Le cache est vidé lors de la mise à jour du Service Worker

## 🚀 Déploiement

Les fonctionnalités PWA sont automatiquement incluses lors du déploiement sur Vercel.

Pour tester localement:
```bash
cd frontend
npm run build
npm install -g serve
serve -s build
```

Puis ouvrir http://localhost:3000 dans un navigateur mobile ou avec les DevTools en mode mobile.

