# 🔐 Guide : Vérification des Utilisateurs dans la Base de Données

## ⚠️ IMPORTANT : Sécurité des Mots de Passe

**Les mots de passe dans Supabase sont hashés avec bcrypt et NE PEUVENT PAS être récupérés en clair.** C'est une mesure de sécurité standard et normale.

## 📋 Méthode 1 : Via l'API (Après déploiement)

### 1. Lister tous les utilisateurs

```bash
# En production
curl https://trigest.vercel.app/api/users/list

# Ou depuis le navigateur
https://trigest.vercel.app/api/users/list
```

### 2. Réinitialiser un mot de passe

```bash
curl -X POST https://trigest.vercel.app/api/users/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@misdac.cd",
    "newPassword": "NouveauMotDePasse123"
  }'
```

## 📋 Méthode 2 : Via Supabase Dashboard

1. Allez sur https://supabase.com/dashboard
2. Sélectionnez votre projet
3. Allez dans **Authentication > Users**
4. Vous verrez tous les utilisateurs avec leurs emails
5. Cliquez sur un utilisateur pour voir ses détails
6. Utilisez le bouton "Reset Password" pour envoyer un email de réinitialisation

## 📋 Méthode 3 : Via Vercel (Local)

### Tester localement avec `vercel dev`

```bash
cd frontend
vercel dev
```

Puis accédez à : `http://localhost:3000/api/users/list`

## 📋 Méthode 4 : Script Node.js direct

Créez un fichier `check-users.js` :

```javascript
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || 'VOTRE_SUPABASE_URL';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'VOTRE_SERVICE_ROLE_KEY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function listUsers() {
  try {
    // Récupérer tous les utilisateurs
    const { data: { users }, error } = await supabase.auth.admin.listUsers();
    
    if (error) {
      console.error('Erreur:', error);
      return;
    }

    console.log(`\n📋 Total utilisateurs: ${users.length}\n`);
    
    users.forEach((user, index) => {
      console.log(`${index + 1}. Email: ${user.email}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Créé le: ${new Date(user.created_at).toLocaleString('fr-FR')}`);
      console.log(`   Dernière connexion: ${user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString('fr-FR') : 'Jamais'}`);
      console.log(`   Email confirmé: ${user.email_confirmed_at ? 'Oui' : 'Non'}`);
      console.log(`   ⚠️  Mot de passe: Hashé (non récupérable)\n`);
    });

  } catch (error) {
    console.error('Erreur:', error.message);
  }
}

listUsers();
```

Exécutez :
```bash
node check-users.js
```

## 🔑 Réinitialisation des Mots de Passe

Si vous avez oublié un mot de passe :

### Option 1 : Via l'API (après déploiement)
Utilisez l'endpoint `/api/users/reset-password` créé.

### Option 2 : Via Supabase Dashboard
1. Allez dans **Authentication > Users**
2. Cliquez sur l'utilisateur
3. Cliquez sur "Send password reset email" ou "Update User"
4. Définissez un nouveau mot de passe

### Option 3 : Via SQL (Supabase Dashboard > SQL Editor)

```sql
-- Générer un lien de réinitialisation (remplacez l'email)
SELECT auth.users.email, 
       auth.users.id
FROM auth.users 
WHERE email = 'admin@misdac.cd';

-- Note: Vous devrez utiliser l'API Supabase Admin pour réinitialiser le mot de passe
-- Les mots de passe ne peuvent pas être modifiés directement en SQL
```

## 📝 Structure des Données

Les utilisateurs sont stockés dans :
- **`auth.users`** (Supabase Auth) : Email, mot de passe hashé, tokens
- **`profiles`** (votre table) : full_name, role, entity_id

## ⚙️ Variables d'Environnement Requises

Pour utiliser l'API `/api/users/list`, vous devez avoir :
- `SUPABASE_URL` dans Vercel
- `SUPABASE_SERVICE_ROLE_KEY` dans Vercel (⚠️ gardez-le secret!)

## 🚀 Déploiement

Les endpoints sont déjà créés dans `frontend/api/users/` :
- `list.js` - Liste tous les utilisateurs
- `reset-password.js` - Réinitialise un mot de passe

Déployez avec :
```bash
cd frontend
vercel --prod
```

Puis accédez à `https://trigest.vercel.app/api/users/list`

