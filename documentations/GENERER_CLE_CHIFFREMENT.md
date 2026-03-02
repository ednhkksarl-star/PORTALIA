# 🔐 DB_ENCRYPTION_KEY - Explication et Génération

## ❓ Qu'est-ce que DB_ENCRYPTION_KEY ?

**DB_ENCRYPTION_KEY** est une clé de chiffrement personnalisée pour votre application. Elle est utilisée pour :
- Chiffrer les exports de base de données
- Sécuriser les données sensibles dans les exports

## ❌ Ce que ce N'EST PAS

**DB_ENCRYPTION_KEY ≠ VERCEL_OIDC_TOKEN**

- **VERCEL_OIDC_TOKEN** : Token OAuth généré automatiquement par Vercel (pour l'authentification OIDC)
- **DB_ENCRYPTION_KEY** : Clé de chiffrement que VOUS devez créer pour votre application

## ✅ Comment générer une clé

### Option 1 : Clé aléatoire (recommandé)

```bash
# Windows (PowerShell)
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))

# Ou en ligne de commande Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Option 2 : Clé personnalisée

Créez une chaîne aléatoire d'au moins 32 caractères :

```
TriGest2024SecretEncryptionKeyKinshasa32Chars
```

### Option 3 : Utiliser une valeur par défaut (non recommandé en production)

Si vous n'utilisez pas les fonctionnalités d'export chiffré dans vos Serverless Functions, vous pouvez utiliser une valeur simple :

```
TriGestDefaultEncryptionKey2024Min32Chars
```

## 📝 Où l'utiliser

Cette clé est utilisée dans `backend/routes/export.js` pour chiffrer les exports. 

**Sur Vercel**, si vous n'utilisez pas cette fonctionnalité d'export chiffré dans vos API Serverless, cette variable est optionnelle.

## 🔧 Configuration dans Vercel

Ajoutez la clé dans **Vercel Dashboard** → **Settings** → **Environment Variables** :

```
Variable: DB_ENCRYPTION_KEY
Valeur: [la clé générée ci-dessus]
Environnements: Production, Preview, Development
```

