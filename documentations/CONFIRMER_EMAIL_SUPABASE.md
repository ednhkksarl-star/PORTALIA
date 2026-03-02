# 📧 Comment Confirmer l'Email dans Supabase

L'erreur `400 Bad Request` lors de la connexion avec Supabase indique généralement que l'email n'a pas été confirmé. Voici plusieurs méthodes pour résoudre ce problème.

## 🔍 Diagnostic

L'erreur se produit lors de l'appel :
```
POST https://mviizpcdkkobvmmboczz.supabase.co/auth/v1/token?grant_type=password
400 (Bad Request)
```

Cela signifie que l'utilisateur existe mais que son email n'est pas confirmé (`email_confirmed_at` est `NULL`).

## ✅ Solutions

### Méthode 1 : Via le Dashboard Supabase (Recommandée pour un utilisateur)

1. **Connectez-vous à Supabase Dashboard**
   - Allez sur https://app.supabase.com
   - Sélectionnez votre projet

2. **Accédez à Authentication > Users**
   - Dans le menu de gauche, cliquez sur **"Authentication"**
   - Cliquez sur **"Users"**

3. **Trouvez l'utilisateur**
   - Recherchez l'utilisateur par email
   - Cliquez sur l'utilisateur pour ouvrir les détails

4. **Confirmer l'email**
   - Cliquez sur le bouton **"Confirm email"** ou **"Send confirmation email"**
   - Ou modifiez l'utilisateur et cochez **"Email confirmed"**

### Méthode 2 : Désactiver la Confirmation d'Email (Pour le Développement)

Si vous êtes en développement et voulez éviter cette étape :

1. **Dans Supabase Dashboard**
   - Allez dans **Authentication > Settings**
   - Section **"Email Auth"**
   - Décochez **"Enable email confirmations"**
   - Cliquez sur **"Save"**

⚠️ **Attention** : Ne faites pas cela en production ! La confirmation d'email est importante pour la sécurité.

### Méthode 3 : Confirmer l'Email via SQL (Avancé)

Exécutez cette requête SQL dans l'éditeur SQL de Supabase :

```sql
-- Confirmer l'email pour un utilisateur spécifique
UPDATE auth.users
SET email_confirmed_at = now()
WHERE email = 'votre-email@exemple.com';

-- Vérifier que l'email est confirmé
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users
WHERE email = 'votre-email@exemple.com';
```

### Méthode 4 : Confirmer l'Email Programmatiquement (Script Node.js)

Créez un script pour confirmer l'email automatiquement :

```javascript
// confirm-email.js
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('❌ Variables d\'environnement manquantes');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

async function confirmEmail(userEmail) {
  try {
    console.log(`🔄 Recherche de l'utilisateur: ${userEmail}...\n`);

    // Trouver l'utilisateur
    const { data: { users }, error: findError } = await supabaseAdmin.auth.admin.listUsers();

    if (findError) {
      throw new Error('Erreur lors de la recherche: ' + findError.message);
    }

    const user = users.find(u => u.email === userEmail);

    if (!user) {
      console.error(`❌ Utilisateur non trouvé: ${userEmail}`);
      process.exit(1);
    }

    console.log(`✅ Utilisateur trouvé:`);
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Email confirmé: ${user.email_confirmed_at ? 'Oui' : 'Non'}\n`);

    if (user.email_confirmed_at) {
      console.log('✅ L\'email est déjà confirmé!');
      return;
    }

    // Confirmer l'email
    console.log('🔄 Confirmation de l\'email...');
    const { data: updatedUser, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      user.id,
      { email_confirm: true }
    );

    if (updateError) {
      throw new Error('Erreur lors de la confirmation: ' + updateError.message);
    }

    console.log('✅ Email confirmé avec succès!');
    console.log(`📧 L'utilisateur peut maintenant se connecter avec: ${userEmail}`);

  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    process.exit(1);
  }
}

// Utilisation
const userEmail = process.argv[2];
if (!userEmail) {
  console.error('Usage: node confirm-email.js <email>');
  process.exit(1);
}

confirmEmail(userEmail);
```

**Utilisation :**
```bash
node confirm-email.js votre-email@exemple.com
```

### Méthode 5 : Renvoyer l'Email de Confirmation

Si l'utilisateur n'a pas reçu l'email de confirmation, vous pouvez le renvoyer :

#### Via le Dashboard Supabase
1. Allez dans **Authentication > Users**
2. Cliquez sur l'utilisateur
3. Cliquez sur **"Send confirmation email"**

#### Via le Code (Frontend)

Ajoutez cette fonctionnalité dans votre composant de connexion :

```javascript
// Renvoyer l'email de confirmation
const resendConfirmationEmail = async (email) => {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email
  });

  if (error) {
    console.error('Erreur:', error);
    return false;
  }
  return true;
};
```

## 🔧 Améliorer le Composant Login

Pour améliorer l'expérience utilisateur, modifiez le composant `Login.js` pour détecter cette erreur et proposer de renvoyer l'email de confirmation.

Voir le fichier `frontend/src/components/Login.js` pour l'implémentation complète.

## 🆘 Dépannage

### Erreur : "Email not confirmed"
- **Solution** : Utilisez l'une des méthodes ci-dessus pour confirmer l'email

### Erreur : "Invalid login credentials"
- Vérifiez que l'email et le mot de passe sont corrects
- Vérifiez que l'utilisateur existe dans Supabase Auth

### L'email de confirmation n'arrive pas
- Vérifiez les spams
- Vérifiez que l'email SMTP est configuré dans Supabase (Settings > Auth > SMTP Settings)
- Utilisez la méthode 1 ou 3 pour confirmer manuellement

### Erreur : "User already registered"
- L'utilisateur existe déjà mais l'email n'est pas confirmé
- Utilisez la méthode 1, 3 ou 4 pour confirmer l'email

## 📚 Ressources

- [Documentation Supabase Auth](https://supabase.com/docs/guides/auth)
- [Email Confirmation](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Admin API](https://supabase.com/docs/reference/javascript/auth-admin-api)

