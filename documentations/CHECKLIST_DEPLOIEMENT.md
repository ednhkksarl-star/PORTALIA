# ✅ Checklist de Déploiement - Module Audiences

## ⚠️ Erreur 500 : Checklist de Vérification

Si vous obtenez une erreur 500 sur `/api/audiences/create`, vérifiez ces points :

### 1. ✅ Variables d'Environnement dans Vercel

Dans **Vercel Dashboard** → **Settings** → **Environment Variables**, assurez-vous d'avoir :

```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

**Important** :
- Ajoutez pour **Production**, **Preview**, et **Development**
- Pas de préfixe `REACT_APP_` pour ces variables (c'est pour les Serverless Functions)
- Redéployez après avoir ajouté les variables : `vercel --prod --yes`

### 2. ✅ Migration SQL Exécutée

La table `audience_requests` doit exister dans Supabase :

1. Allez dans **Supabase Dashboard** → **SQL Editor**
2. Exécutez le fichier : `backend/supabase/migration_create_audiences_module.sql`
3. Vérifiez que la table existe : **Table Editor** → Cherchez `audience_requests`

### 3. ✅ Vérifier les Logs Vercel

1. Allez dans **Vercel Dashboard** → Votre projet → **Logs**
2. Ou utilisez la CLI :
   ```bash
   vercel logs [deployment-url]
   ```
3. Cherchez les erreurs récentes

### 4. ✅ Tester l'API directement

Testez l'endpoint directement avec curl ou Postman :

```bash
curl -X POST https://trigest.vercel.app/api/audiences/create \
  -H "Content-Type: application/json" \
  -d '{
    "requester_name": "Test User",
    "requester_email": "test@example.com",
    "requester_phone": "+243 999 999 999",
    "requester_whatsapp": "+243 999 999 999",
    "service_id": "test-service",
    "service_name": "VPM",
    "subject": "Test demande"
  }'
```

### 5. ✅ Vérifier les Permissions RLS

Dans Supabase, vérifiez que la politique RLS permet l'insertion :

```sql
-- Vérifier les politiques
SELECT * FROM pg_policies WHERE tablename = 'audience_requests';

-- Si nécessaire, créer une politique d'insertion publique
CREATE POLICY "Public can create audience requests" ON audience_requests
  FOR INSERT
  WITH CHECK (true);
```

## 🔍 Diagnostic de l'Erreur 500

### Erreur : "Service non disponible"
→ **Solution** : Variables d'environnement manquantes dans Vercel

### Erreur : "relation 'audience_requests' does not exist"
→ **Solution** : Exécutez la migration SQL

### Erreur : "permission denied for table audience_requests"
→ **Solution** : Vérifiez les politiques RLS dans Supabase

### Erreur : "new row violates row-level security policy"
→ **Solution** : La politique RLS bloque l'insertion, modifiez-la dans Supabase

## 📝 Après Correction

1. Redéployez :
   ```bash
   cd frontend
   vercel --prod --yes
   ```

2. Testez à nouveau :
   - Formulaire public : `https://trigest.vercel.app/public`
   - Vérifiez les logs si ça échoue encore

## 🆘 Si l'Erreur Persiste

1. Vérifiez les logs dans Vercel Dashboard
2. Vérifiez les logs dans Supabase Dashboard → Logs
3. Testez l'API directement avec curl/Postman
4. Vérifiez que toutes les dépendances sont installées (`sharp`, `qrcode`)

