# ⚡ Confirmer l'Email Rapidement

## 🎯 Pour l'utilisateur : protocole00@misdac.cd

### Méthode 1 : Via SQL (Le Plus Rapide) ⭐

1. **Allez sur Supabase Dashboard**
   - https://app.supabase.com
   - Sélectionnez votre projet

2. **Ouvrez SQL Editor**
   - Menu gauche → **SQL Editor**
   - Cliquez sur **New query**

3. **Copiez-collez ce code** :

```sql
-- Confirmer l'email pour protocole00@misdac.cd
UPDATE auth.users
SET 
  email_confirmed_at = now(),
  updated_at = now()
WHERE email = 'protocole00@misdac.cd';

-- Vérifier
SELECT 
  id,
  email,
  email_confirmed_at,
  CASE 
    WHEN email_confirmed_at IS NOT NULL THEN '✅ Confirmé'
    ELSE '❌ Non confirmé'
  END as statut
FROM auth.users
WHERE email = 'protocole00@misdac.cd';
```

4. **Cliquez sur Run** (ou F5)

5. **Vérifiez le résultat** - Vous devriez voir `✅ Confirmé`

✅ **C'est fait !** L'utilisateur peut maintenant se connecter.

---

### Méthode 2 : Via le Dashboard (Interface Graphique)

1. **Allez sur Supabase Dashboard**
   - https://app.supabase.com
   - Sélectionnez votre projet

2. **Authentication → Users**
   - Menu gauche → **Authentication**
   - Cliquez sur **Users**

3. **Trouvez l'utilisateur**
   - Recherchez `protocole00@misdac.cd`
   - Cliquez sur l'utilisateur

4. **Confirmer l'email**
   - Cliquez sur **"Confirm email"** ou
   - Modifiez l'utilisateur et cochez **"Email confirmed"**

---

### Méthode 3 : Via Script Node.js

Si vous avez configuré les variables d'environnement :

```bash
cd frontend
node scripts/confirm-email.js protocole00@misdac.cd
```

**Note** : Vous devez avoir un fichier `.env` avec :
```
REACT_APP_SUPABASE_URL=https://votre-projet.supabase.co
SUPABASE_SERVICE_ROLE_KEY=votre-cle-service-role
```

---

## 🔍 Vérification

Après confirmation, l'utilisateur peut se connecter avec :
- **Email** : `protocole00@misdac.cd`
- **Mot de passe** : (celui défini lors de la création)

---

## 📝 Script SQL Complet

Le fichier `backend/supabase/CONFIRMER_EMAIL.sql` contient le script complet avec des options supplémentaires.

