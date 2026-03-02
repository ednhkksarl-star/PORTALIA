# 📖 Guide DBeaver - Création de la Base de Données IdTrack

## 🎯 Objectif
Créer la base de données `idtrack_db` et l'utilisateur `espoir_bombeke` dans DBeaver.

---

## 📝 ÉTAPE 1 : Terminer la Connexion Root

Dans la fenêtre "Créer une nouvelle connexion" que vous avez ouverte :

1. **Laissez le champ "Database" vide** (ou mettez `mysql` si nécessaire)
2. **Vérifiez que vous avez :**
   - Server Host: `localhost`
   - Port: `3306`
   - Nom d'utilisateur: `root`
   - Mot de passe: (votre mot de passe root)
3. **Cliquez sur "Terminer"**

✅ La connexion root est maintenant créée.

---

## 📝 ÉTAPE 2 : Créer la Base de Données

1. **Ouvrir un éditeur SQL**
   - Dans DBeaver, cliquez sur l'icône **"SQL Editor"** (ou appuyez sur `Ctrl+Alt+E`)
   - Ou faites un clic droit sur votre connexion MySQL → **"SQL Editor"** → **"New SQL Script"**

2. **Copier le script SQL**
   - Ouvrez le fichier `backend/script_dbeaver.sql`
   - Copiez tout le contenu (Ctrl+A puis Ctrl+C)

3. **Coller dans l'éditeur SQL**
   - Collez le script dans l'éditeur SQL de DBeaver (Ctrl+V)

4. **Exécuter le script**
   - Cliquez sur le bouton **"Execute SQL Script"** (icône play ▶️)
   - Ou appuyez sur `Ctrl+Alt+X`
   - Le script va créer :
     - La base de données `idtrack_db`
     - L'utilisateur `espoir_bombeke`
     - Accorder tous les privilèges

5. **Vérifier le résultat**
   - Vous devriez voir des messages de confirmation dans les résultats
   - Rafraîchissez la liste des bases de données (clic droit → Refresh)

---

## 📝 ÉTAPE 3 : Créer une Nouvelle Connexion avec espoir_bombeke

1. **Créer une nouvelle connexion**
   - Cliquez sur l'icône **"Nouvelle connexion"** (ou `Ctrl+Shift+N`)
   - Sélectionnez **MySQL**

2. **Remplir les paramètres dans l'onglet "Général" :**
   ```
   Server Host: localhost
   Port: 3306
   Database: idtrack_db
   Nom d'utilisateur: espoir_bombeke
   Mot de passe: Toggle@2025
   ```

3. **Cocher "Enregistrer les mots de passe"** (optionnel mais pratique)

4. **Tester la connexion**
   - Cliquez sur le bouton **"Test Connection"** en bas à gauche
   - Vous devriez voir "Connected" en vert ✅

5. **Terminer**
   - Cliquez sur **"Terminer"**
   - La nouvelle connexion apparaît dans le panneau de gauche

---

## ✅ Vérification

Une fois connecté avec `espoir_bombeke`, vous devriez voir :

- ✅ La base de données `idtrack_db` dans le panneau de gauche
- ✅ Vous pouvez l'étendre et voir qu'elle est vide (pas encore de tables)
- ✅ Vous pouvez créer des tables, insérer des données, etc.

---

## 🚀 Prochaine Étape : Exécuter les Migrations

Après avoir créé la base de données, vous devez créer les tables en exécutant les migrations :

1. **Ouvrir un terminal**
2. **Naviguer vers le dossier backend**
   ```bash
   cd "C:\Users\Pc\Music\IdTrack_Desk 2\IdTrack_Desk\backend"
   ```
3. **Exécuter les migrations**
   ```bash
   npm run migrate
   ```

Cela va créer toutes les tables nécessaires (agents, bureaux, cellules, etc.)

---

## 🆘 Dépannage

### Erreur : "Access denied for user 'root'@'localhost'"
- Vérifiez que vous avez entré le bon mot de passe root
- Vérifiez que MySQL est bien démarré

### Erreur : "Database already exists"
- C'est normal, la base existe déjà
- Passez à l'étape 3 pour créer la connexion avec espoir_bombeke

### Erreur : "User already exists"
- C'est normal, l'utilisateur existe déjà
- Passez à l'étape 3 pour créer la connexion

### Le bouton "Suivant" est grisé
- C'est normal, vous pouvez cliquer directement sur "Terminer"
- Ou remplissez le champ "Database" avec `mysql` pour tester

---

**Astuce** : Vous pouvez garder les deux connexions (root et espoir_bombeke) dans DBeaver pour faciliter la gestion.

