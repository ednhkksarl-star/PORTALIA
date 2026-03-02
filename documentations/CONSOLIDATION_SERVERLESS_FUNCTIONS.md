# 🔧 Consolidation des Serverless Functions pour Vercel Hobby Plan

## 🐛 Problème

Vercel Hobby Plan limite à **12 Serverless Functions** par déploiement. Le projet avait **13+ fonctions**, ce qui causait l'erreur :

```
Error: No more than 12 Serverless Functions can be added to a Deployment on the Hobby plan.
```

## ✅ Solution : Consolidation

Les fonctions liées aux audiences ont été consolidées dans un seul fichier `api/audiences/index.js` avec un système d'actions.

### Avant (13 fonctions)
1. `api/auth/login.js`
2. `api/users/create.js`
3. `api/users/index.js`
4. `api/entities/services.js`
5. `api/audiences/index.js`
6. `api/audiences/create.js` ❌
7. `api/audiences/validate.js` ❌
8. `api/audiences/checkin.js` ❌
9. `api/audiences/decline.js` ❌
10. `api/audiences/verify.js` ❌
11. `api/audiences/[id].js`
12. `api/audiences/verify/[id].js`
13. `api/audiences/qrcode/[id].js`

### Après (9 fonctions) ✅
1. `api/auth/login.js`
2. `api/users/create.js`
3. `api/users/index.js`
4. `api/entities/services.js`
5. `api/audiences/index.js` (consolidé avec toutes les actions)
6. `api/audiences/[id].js`
7. `api/audiences/verify/[id].js`
8. `api/audiences/qrcode/[id].js`

**Résultat : 9 fonctions (sous la limite de 12)** ✅

## 📝 Changements dans l'API

### Anciennes Routes (supprimées)
- `POST /api/audiences/create` → `POST /api/audiences` avec `action: 'create'`
- `POST /api/audiences/validate` → `POST /api/audiences` avec `action: 'validate'`
- `POST /api/audiences/checkin` → `POST /api/audiences` avec `action: 'checkin'`
- `POST /api/audiences/decline` → `POST /api/audiences` avec `action: 'decline'`
- `GET /api/audiences/verify` → `POST /api/audiences` avec `action: 'verify-qr'`

### Nouvelles Routes (consolidées)
Toutes les actions passent maintenant par `POST /api/audiences` avec un paramètre `action` :

```javascript
// Créer une audience
POST /api/audiences
{
  "action": "create",
  "requester_name": "...",
  // ... autres champs
}

// Valider une audience
POST /api/audiences
{
  "action": "validate",
  "id": "...",
  "scheduled_date": "...",
  "scheduled_time": "..."
}

// Check-in
POST /api/audiences
{
  "action": "checkin",
  "id": "...",
  "method": "manual"
}

// Décliner
POST /api/audiences
{
  "action": "decline",
  "id": "...",
  "reason": "..."
}

// Vérifier par code
POST /api/audiences
{
  "action": "verify-code",
  "code": "ABC12"
}

// Vérifier par QR code
POST /api/audiences
{
  "action": "verify-qr"
}
// + query param: ?data=...
```

## 🔄 Migration du Code Frontend

Si vous avez du code qui utilise les anciennes routes, mettez à jour :

### Avant
```javascript
// Créer une audience
await fetch('/api/audiences/create', {
  method: 'POST',
  body: JSON.stringify({ requester_name: '...' })
});

// Valider
await fetch('/api/audiences/validate', {
  method: 'POST',
  body: JSON.stringify({ id: '...', scheduled_date: '...' })
});
```

### Après
```javascript
// Créer une audience
await fetch('/api/audiences', {
  method: 'POST',
  body: JSON.stringify({ 
    action: 'create',
    requester_name: '...' 
  })
});

// Valider
await fetch('/api/audiences', {
  method: 'POST',
  body: JSON.stringify({ 
    action: 'validate',
    id: '...', 
    scheduled_date: '...' 
  })
});
```

## ✅ Routes Conservées (Dynamiques)

Les routes dynamiques sont conservées car elles nécessitent des paramètres dans l'URL :
- `GET /api/audiences/[id]` - Détails d'une audience
- `GET /api/audiences/verify/[id]` - Vérification par ID
- `GET /api/audiences/qrcode/[id]` - Génération QR code

## 🚀 Déploiement

Après ces changements, vous pouvez déployer sans erreur :

```bash
cd frontend
vercel --prod
```

## 📊 Statistiques

- **Fonctions supprimées** : 5
- **Fonctions consolidées** : 1 (index.js)
- **Fonctions totales** : 9 (sous la limite de 12)
- **Économie** : 4 fonctions en moins

## 🔍 Vérification

Pour vérifier le nombre de fonctions serverless :

```bash
cd frontend
find api -name "*.js" -not -path "*/_helpers/*" | wc -l
```

Vous devriez voir **9 fonctions** (ou moins).

## 📚 Ressources

- [Limites Vercel Hobby Plan](https://vercel.com/docs/limits)
- [Serverless Functions](https://vercel.com/docs/functions)

