# 🔧 Dépannage - Erreur "Unexpected token '<'"

## Symptôme
Erreur dans la console du navigateur : `Uncaught SyntaxError: Unexpected token '<'`

## Causes possibles

### 1. Routes API non disponibles en local
**Problème** : Les routes `/api/*` ne fonctionnent qu'avec `vercel dev` ou en production.

**Solution** : Utilisez `vercel dev` pour tester localement :
```bash
cd frontend
vercel dev
```

### 2. Cache du navigateur
**Problème** : Le navigateur a mis en cache une ancienne version.

**Solution** :
- Videz le cache : `Ctrl+Shift+Delete` (Chrome) ou `Ctrl+F5` (rechargement forcé)
- Ou utilisez le mode navigation privée

### 3. Service Worker
**Problème** : Un service worker cache une mauvaise réponse.

**Solution** :
1. Ouvrez les DevTools (F12)
2. Allez dans "Application" → "Service Workers"
3. Cliquez sur "Unregister"
4. Rechargez la page

### 4. Build React
**Problème** : Le build React n'est pas à jour.

**Solution** :
```bash
cd frontend
rm -rf node_modules/.cache
npm start
```

### 5. Routes mal configurées
**Problème** : Une route pointe vers un fichier qui n'existe pas.

**Vérification** : Vérifiez la console du navigateur pour voir quel fichier cause l'erreur.

## Solution rapide

1. **Arrêtez le serveur** (Ctrl+C)
2. **Videz le cache** :
   ```bash
   cd frontend
   rm -rf node_modules/.cache
   rm -rf build
   ```
3. **Redémarrez** :
   ```bash
   npm start
   ```
4. **Videz le cache du navigateur** : `Ctrl+Shift+Delete`
5. **Rechargez** : `Ctrl+F5`

## En cas d'erreur persistante

Vérifiez dans la console du navigateur :
- Quelle URL cause l'erreur
- Quelle est la réponse (Network tab dans DevTools)
- Si c'est du HTML au lieu de JS

Si vous voyez du HTML dans la réponse, c'est probablement une route API qui retourne la page d'erreur React au lieu de JSON.

