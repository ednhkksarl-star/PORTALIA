# 🚀 Instructions Rapides - Création de la Base de Données

## ✅ Méthode la Plus Simple : Via DBeaver

### Étape 1 : Se connecter avec root dans DBeaver
1. Dans DBeaver, créez une connexion MySQL avec :
   - **Hôte** : `localhost`
   - **Port** : `3306`
   - **Utilisateur** : `root`
   - **Mot de passe** : (votre mot de passe root)
   - **Database** : (laissez vide ou mettez `mysql`)

### Étape 2 : Exécuter le script SQL
1. Une fois connecté avec root, ouvrez un **éditeur SQL** (Ctrl+Alt+E)
2. Ouvrez le fichier : `backend/EXECUTER_MAINTENANT.sql`
3. **Copiez tout le contenu** et **collez-le** dans l'éditeur SQL
4. **Exécutez le script** (F5 ou bouton ▶️)
5. Vous devriez voir les messages de confirmation ✅

### Étape 3 : Créer une nouvelle connexion avec espoir_bombeke
1. Créez une **nouvelle connexion** dans DBeaver
2. Remplissez avec ces identifiants :
   ```
   Hôte: localhost
   Port: 3306
   Database: idtrack_db
   Utilisateur: espoir_bombeke
   Mot de passe: Toggle@2025
   ```
3. **Testez la connexion** - elle devrait fonctionner ! ✅

---

## 📋 Identifiants de Connexion

Une fois la base créée, utilisez ces identifiants dans DBeaver :

| Paramètre | Valeur |
|-----------|--------|
| **Hôte** | `localhost` |
| **Port** | `3306` |
| **Base de données** | `idtrack_db` |
| **Utilisateur** | `espoir_bombeke` |
| **Mot de passe** | `Toggle@2025` |

---

## 🔧 Résolution du Problème "Public Key Retrieval"

Si vous voyez l'erreur "Public Key Retrieval is not allowed" dans DBeaver :

1. **Dans la fenêtre de connexion**, allez dans l'onglet **"Driver Properties"**
2. Cherchez la propriété : `allowPublicKeyRetrieval`
3. Mettez sa valeur à : `true`
4. Cliquez sur **"OK"** puis **"Terminer"**

Ou ajoutez dans les paramètres de connexion :
- **allowPublicKeyRetrieval** = `true`
- **useSSL** = `false` (optionnel)

---

## ✅ Vérification

Après la création, vous devriez pouvoir :
- ✅ Voir la base `idtrack_db` dans DBeaver
- ✅ Vous connecter avec `espoir_bombeke` / `Toggle@2025`
- ✅ Créer des tables dans cette base

---

**Prochaine étape** : Exécutez les migrations avec `npm run migrate` dans le dossier `backend` pour créer les tables.

