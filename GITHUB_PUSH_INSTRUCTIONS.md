# 📤 Instructions pour pousser vers GitHub

## Étape 1 : Créer un dépôt sur GitHub

1. Allez sur [github.com](https://github.com) et connectez-vous
2. Cliquez sur le bouton **"+"** en haut à droite → **"New repository"**
3. Remplissez les informations :
   - **Repository name**: `corviax` (ou le nom de votre choix)
   - **Description**: "Système de gestion administrative pour MISDAC"
   - **Visibility**: Choisissez Public ou Private
   - **NE COCHEZ PAS** "Add a README file" (on l'a déjà)
   - **NE COCHEZ PAS** "Add .gitignore" (on l'a déjà)
   - **NE COCHEZ PAS** "Choose a license"
4. Cliquez sur **"Create repository"**

## Étape 2 : Lier votre dépôt local à GitHub

**Remplacez `VOTRE_USERNAME` par votre nom d'utilisateur GitHub dans les commandes suivantes :**

### Option A : HTTPS (Recommandé pour débutants)

```bash
# Lier le dépôt distant
git remote add origin https://github.com/VOTRE_USERNAME/corviax.git

# Renommer la branche en main
git branch -M main

# Pousser le code vers GitHub
git push -u origin main
```

**Si GitHub vous demande vos identifiants :**
- Utilisateur : Votre nom d'utilisateur GitHub
- Mot de passe : Utilisez un **Personal Access Token** (pas votre mot de passe GitHub)

### Option B : SSH (Si vous avez configuré SSH)

```bash
# Lier le dépôt distant
git remote add origin git@github.com:VOTRE_USERNAME/corviax.git

# Renommer la branche en main
git branch -M main

# Pousser le code vers GitHub
git push -u origin main
```

## Étape 3 : Créer un Personal Access Token (si nécessaire)

Si vous utilisez HTTPS et que GitHub demande un mot de passe :

1. Allez sur GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. Cliquez sur **"Generate new token (classic)"**
3. Donnez un nom : `CorviaX Push`
4. Sélectionnez la durée : **90 days** (ou selon vos préférences)
5. Cochez la scope **`repo`** (accès complet aux dépôts)
6. Cliquez sur **"Generate token"**
7. **COPIEZ LE TOKEN** (vous ne pourrez plus le voir après)
8. Utilisez ce token comme mot de passe lors du `git push`

## Étape 4 : Vérification

Après le push, vérifiez que tout est bien en ligne :

```bash
# Vérifier les remotes
git remote -v

# Vérifier le statut
git status
```

Allez sur votre dépôt GitHub : `https://github.com/VOTRE_USERNAME/corviax`

Vous devriez voir tous vos fichiers !

## 🔄 Commandes pour les mises à jour futures

Après avoir fait des modifications :

```bash
# Ajouter les fichiers modifiés
git add .

# Créer un commit
git commit -m "Description de vos modifications"

# Pousser vers GitHub
git push origin main
```

## ⚠️ Dépannage

### Erreur : "remote origin already exists"
```bash
# Supprimer l'ancien remote
git remote remove origin

# Réessayer avec la commande git remote add origin
```

### Erreur : "Authentication failed"
- Vérifiez que vous utilisez un Personal Access Token (pas votre mot de passe)
- Vérifiez que le token a la scope `repo`

### Erreur : "Permission denied"
- Vérifiez que vous avez les droits sur le dépôt
- Vérifiez que l'URL du dépôt est correcte

