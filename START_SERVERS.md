# Guide de Démarrage des Serveurs

## 🚀 Démarrage Rapide

### Terminal 1 - Backend (Port 5000)

```bash
cd backend
npm start
```

Vous devriez voir :
```
✓ Serveur backend démarré sur le port 5000
✓ API disponible sur http://localhost:5000/api
✓ Health check: http://localhost:5000/api/health
```

### Terminal 2 - Frontend (Port 3000)

```bash
cd frontend
npm start
```

Vous devriez voir :
```
Compiled successfully!

You can now view idtrack-frontend in the browser.

  Local:            http://localhost:3000
```

## ✅ Vérification

### 1. Vérifier le Backend

Ouvrez un navigateur ou utilisez curl :
```bash
curl http://localhost:5000/api/health
```

Réponse attendue :
```json
{"status":"ok","message":"IdTrack API is running"}
```

### 2. Vérifier le Frontend

Ouvrez votre navigateur :
```
http://localhost:3000
```

Vous devriez voir la page de connexion.

## 🔧 Dépannage

### Le backend ne démarre pas

1. Vérifiez MySQL :
   ```bash
   mysql -u root -pLisolo123. -e "SELECT 1"
   ```

2. Vérifiez le fichier `.env` :
   ```bash
   cd backend
   cat .env
   ```

3. Vérifiez les migrations :
   ```bash
   cd backend
   npm run migrate:status
   ```

### Le frontend ne démarre pas

1. Vérifiez le port 3000 :
   ```bash
   lsof -ti:3000
   # Si un processus est trouvé, tuez-le :
   lsof -ti:3000 | xargs kill -9
   ```

2. Nettoyez et réinstallez :
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   npm start
   ```

3. Vérifiez le fichier `.env` :
   ```bash
   cd frontend
   cat .env
   ```

### Page blanche

1. Ouvrez la console du navigateur (F12)
2. Regardez les erreurs dans l'onglet Console
3. Regardez les requêtes dans l'onglet Network
4. Vérifiez que le backend répond

## 📝 Commandes Utiles

```bash
# Vérifier les ports utilisés
lsof -ti:3000  # Frontend
lsof -ti:5000  # Backend

# Tuer un processus sur un port
lsof -ti:3000 | xargs kill -9

# Vérifier les variables d'environnement
cd backend && cat .env
cd frontend && cat .env

# Tester l'API
curl http://localhost:5000/api/health
```

## 🎯 Ordre de Démarrage Recommandé

1. **D'abord le backend** (port 5000)
2. **Ensuite le frontend** (port 3000)

Cela permet au frontend de se connecter immédiatement au backend au démarrage.

