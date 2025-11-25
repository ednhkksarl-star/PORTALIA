# Dépannage Frontend - ERR_EMPTY_RESPONSE

## 🔍 Problème

L'erreur `ERR_EMPTY_RESPONSE` signifie que le frontend ne peut pas se connecter au backend.

## ✅ Solutions

### 1. Vérifier que le backend est démarré

Le backend doit être en cours d'exécution sur le port 3001.

**Démarrer le backend :**
```bash
cd backend
npm start
# ou pour le développement
npm run dev
```

Vous devriez voir :
```
✓ Serveur backend démarré sur le port 3001
✓ API disponible sur http://localhost:3001/api
```

### 2. Vérifier la configuration

**Fichier `.env` dans le frontend :**
```env
REACT_APP_API_URL=http://localhost:3001/api
```

**Important :** Après avoir modifié `.env`, vous devez **redémarrer** le serveur React :
```bash
# Arrêter le serveur (Ctrl+C)
# Puis redémarrer
npm start
```

### 3. Tester la connexion au backend

Testez si le backend répond :
```bash
curl http://localhost:3001/api/health
```

Vous devriez recevoir :
```json
{"status":"ok","message":"IdTrack API is running"}
```

### 4. Vérifier les ports

- **Backend** : Port 3001 (configuré dans `backend/.env` ou `backend/config.json`)
- **Frontend** : Port 3000 (par défaut avec Create React App)

### 5. Vérifier CORS

Le backend doit avoir CORS activé (déjà configuré dans `server.js`).

### 6. Vérifier la console du navigateur

Ouvrez les outils de développement (F12) et vérifiez :
- **Console** : Messages d'erreur
- **Network** : Requêtes HTTP et leurs statuts

### 7. Redémarrer les serveurs

Si le problème persiste :

1. **Arrêter tous les serveurs** (Ctrl+C dans chaque terminal)
2. **Redémarrer le backend** :
   ```bash
   cd backend
   npm start
   ```
3. **Redémarrer le frontend** :
   ```bash
   cd frontend
   npm start
   ```

### 8. Vérifier les logs du backend

Regardez les logs du serveur backend pour voir s'il y a des erreurs :
- Erreurs de connexion MySQL
- Erreurs de routes
- Erreurs de middleware

## 🔧 Commandes utiles

### Vérifier si le port 3001 est utilisé
```bash
lsof -ti:3001
```

### Tester l'API directement
```bash
# Health check
curl http://localhost:3001/api/health

# Test de login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"password":"Transport2024!"}'
```

### Vérifier les variables d'environnement
```bash
# Backend
cd backend
cat .env

# Frontend
cd frontend
cat .env
```

## 📝 Checklist

- [ ] Backend démarré sur le port 3001
- [ ] Frontend démarré sur le port 3000
- [ ] Fichier `.env` existe dans `frontend/`
- [ ] `REACT_APP_API_URL=http://localhost:3001/api` dans `.env`
- [ ] Serveur React redémarré après modification de `.env`
- [ ] Backend répond à `http://localhost:3001/api/health`
- [ ] Pas d'erreurs dans la console du navigateur
- [ ] Pas d'erreurs dans les logs du backend

## 🆘 Si le problème persiste

1. Vérifiez les logs du backend pour des erreurs spécifiques
2. Vérifiez la console du navigateur (F12)
3. Vérifiez que MySQL est en cours d'exécution
4. Vérifiez que les migrations ont été exécutées : `npm run migrate` dans le backend

