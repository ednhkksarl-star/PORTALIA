# 🔍 Diagnostic Erreur 500 - /api/audiences/create

## 📋 Étapes de Diagnostic

### Étape 1 : Vérifier les Logs Vercel

1. Allez sur : https://vercel.com/jaspoirs-projects/trigest/logs
2. Cliquez sur le dernier déploiement
3. Cherchez les erreurs dans les logs "Functions" ou "Runtime Logs"
4. Recherchez les lignes contenant "Error" ou "500"

### Étape 2 : Vérifier les Variables d'Environnement

Dans Vercel Dashboard → Settings → Environment Variables, vérifiez :

```
✅ SUPABASE_URL=https://xxx.supabase.co
✅ SUPABASE_ANON_KEY=eyJhbGc...
✅ SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

**Si manquantes** :
1. Récupérez-les depuis Supabase Dashboard → Settings → API
2. Ajoutez-les dans Vercel (Production, Preview, Development)
3. Redéployez : `vercel --prod --yes`

### Étape 3 : Vérifier la Table dans Supabase

1. Allez dans **Supabase Dashboard** → **Table Editor**
2. Cherchez la table `audience_requests`
3. Si elle n'existe pas :
   - Allez dans **SQL Editor**
   - Exécutez le contenu de `backend/supabase/migration_create_audiences_module.sql`

### Étape 4 : Tester l'API Directement

Ouvrez la console du navigateur (F12) et exécutez :

```javascript
fetch('https://trigest.vercel.app/api/audiences/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    requester_name: 'Test',
    requester_email: 'test@test.com',
    requester_phone: '+243999999999',
    requester_whatsapp: '+243999999999',
    service_id: 'test',
    service_name: 'VPM',
    subject: 'Test'
  })
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
```

Cela vous donnera le message d'erreur exact.

## 🔧 Solutions par Type d'Erreur

### Erreur : "Service non disponible"
**Cause** : `SUPABASE_SERVICE_ROLE_KEY` manquante
**Solution** : Ajoutez la variable dans Vercel

### Erreur : "relation 'audience_requests' does not exist"
**Cause** : Table non créée
**Solution** : Exécutez la migration SQL

### Erreur : "permission denied"
**Cause** : Problème RLS
**Solution** : Vérifiez les politiques dans Supabase

### Erreur : "Cannot find module 'sharp'"
**Cause** : Dépendance manquante
**Solution** : Vérifiez que `sharp` est dans `package.json`

## 🚀 Solution Rapide

1. **Vérifiez les variables** dans Vercel Dashboard
2. **Exécutez la migration SQL** dans Supabase
3. **Redéployez** : `vercel --prod --yes`
4. **Testez à nouveau**

Si l'erreur persiste, partagez le message d'erreur exact depuis les logs Vercel.

