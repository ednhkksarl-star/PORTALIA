# 🗄️ Guide de Création de la Base de Données MySQL

## 📋 Informations de Connexion

- **Nom de la base de données** : `idtrack_db`
- **Utilisateur** : `espoir_bombeke`
- **Mot de passe** : `Toggle@2025`
- **Hôte** : `localhost`
- **Port** : `3306`

---

## 🚀 Méthode 1 : Via DBeaver (Recommandé)

### Étapes :

1. **Ouvrir DBeaver**
   - Lancez DBeaver sur votre ordinateur

2. **Se connecter à MySQL**
   - Créez une nouvelle connexion MySQL si nécessaire
   - Connectez-vous avec votre utilisateur root ou un utilisateur avec privilèges CREATE DATABASE

3. **Exécuter le script SQL**
   - Ouvrez le fichier `create_database.sql` dans DBeaver
   - Exécutez le script complet (F5 ou bouton "Execute SQL Script")
   - Le script va :
     - Créer la base de données `idtrack_db`
     - Créer l'utilisateur `espoir_bombeke`
     - Accorder tous les privilèges à cet utilisateur

4. **Vérifier la création**
   - Rafraîchir la liste des bases de données dans DBeaver
   - Vous devriez voir `idtrack_db` apparaître
   - Testez la connexion avec les identifiants `espoir_bombeke` / `Toggle@2025`

---

## 🚀 Méthode 2 : Via Ligne de Commande MySQL

### Prérequis :
- MySQL doit être dans votre PATH, OU
- Vous devez connaître le chemin complet vers `mysql.exe`

### Étapes :

1. **Ouvrir un terminal (CMD ou PowerShell)**

2. **Se connecter à MySQL en tant que root**
   ```bash
   mysql -u root -p
   ```
   Entrez votre mot de passe root quand demandé.

3. **Exécuter le script SQL**
   ```sql
   source C:\Users\Pc\Music\IdTrack_Desk 2\IdTrack_Desk\backend\create_database.sql
   ```
   
   OU copiez-collez le contenu du fichier `create_database.sql` directement dans le terminal MySQL.

4. **Vérifier la création**
   ```sql
   SHOW DATABASES;
   SELECT User, Host FROM mysql.user WHERE User = 'espoir_bombeke';
   ```

---

## 🚀 Méthode 3 : Via Script Batch (Windows)

### Étapes :

1. **Ouvrir un terminal CMD**
   - Naviguez vers le dossier `backend`
   ```bash
   cd "C:\Users\Pc\Music\IdTrack_Desk 2\IdTrack_Desk\backend"
   ```

2. **Exécuter le script batch**
   ```bash
   create_database.bat
   ```

3. **Suivre les instructions**
   - Le script va vous demander le mot de passe root MySQL
   - Il tentera de trouver MySQL automatiquement
   - Si MySQL n'est pas trouvé, suivez les instructions affichées

---

## ✅ Vérification de la Création

### Dans DBeaver :

1. **Créer une nouvelle connexion**
   - Nouvelle connexion → MySQL
   - Hôte : `localhost`
   - Port : `3306`
   - Base de données : `idtrack_db`
   - Utilisateur : `espoir_bombeke`
   - Mot de passe : `Toggle@2025`

2. **Tester la connexion**
   - Cliquez sur "Test Connection"
   - Si la connexion réussit, vous verrez un message de succès

3. **Vérifier les privilèges**
   - Une fois connecté, vous devriez pouvoir :
     - Voir la base de données `idtrack_db`
     - Créer des tables
     - Insérer des données

---

## 🔧 Configuration de l'Application

Après avoir créé la base de données, vous devez configurer l'application :

### Option 1 : Modifier `config.json`

Remplacez les valeurs dans `backend/config.json` :

```json
{
  "database": {
    "host": "localhost",
    "user": "espoir_bombeke",
    "password": "Toggle@2025",
    "database": "idtrack_db",
    "port": 3306
  }
}
```

### Option 2 : Utiliser le fichier d'exemple

Copiez `config.espoir_bombeke.json` vers `config.json` :

```bash
copy config.espoir_bombeke.json config.json
```

### Option 3 : Variables d'environnement

Créez un fichier `.env` dans le dossier `backend` :

```env
DB_HOST=localhost
DB_USER=espoir_bombeke
DB_PASSWORD=Toggle@2025
DB_NAME=idtrack_db
DB_PORT=3306
```

---

## 📝 Exécution des Migrations

Une fois la base de données créée, exécutez les migrations pour créer les tables :

```bash
cd backend
npm run migrate
```

Cela va créer toutes les tables nécessaires :
- `migrations` (suivi des migrations)
- `agents` (table principale)
- `bureaux`
- `cellules`
- `categories`
- `audit_logs`
- `exports`
- `sessions`
- `utilisateurs`

---

## 🆘 Dépannage

### Erreur : "Access denied for user"

**Solution** : Vérifiez que vous avez exécuté le script SQL avec un utilisateur ayant les privilèges CREATE USER et GRANT.

### Erreur : "Database already exists"

**Solution** : C'est normal si la base existe déjà. Le script utilise `CREATE DATABASE IF NOT EXISTS`.

### Erreur : "User already exists"

**Solution** : C'est normal si l'utilisateur existe déjà. Le script utilise `CREATE USER IF NOT EXISTS`.

### MySQL non trouvé dans le PATH

**Solution** : 
1. Utilisez DBeaver (Méthode 1) - c'est la plus simple
2. Ou trouvez le chemin MySQL et utilisez-le directement :
   ```bash
   "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < create_database.sql
   ```

---

## 📞 Support

Si vous rencontrez des problèmes :
1. Vérifiez que MySQL est bien installé et démarré
2. Vérifiez que vous avez les privilèges root
3. Consultez les logs MySQL pour plus de détails
4. Utilisez DBeaver pour une interface graphique plus simple

---

**Note** : Après la création de la base de données, n'oubliez pas d'exécuter les migrations avec `npm run migrate` dans le dossier `backend`.

