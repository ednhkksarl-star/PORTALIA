# 🔐 Comment Ajouter la Service Role Key dans le Backend

## 📋 Étapes Simples

### 1. Récupérer la Service Role Key depuis Supabase

1. Allez sur [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Sélectionnez votre projet **CorviaX**
3. Cliquez sur **⚙️ Settings** (en bas du menu gauche)
4. Cliquez sur **API**
5. Dans la section **"Project API keys"**, trouvez **"service_role"**
6. Cliquez sur l'icône **👁️** (oeil) pour révéler la clé
7. Cliquez sur **📋** (copier) pour copier la clé

### 2. Ajouter la clé dans `backend/.env`

1. Ouvrez le fichier `backend/.env` (créez-le s'il n'existe pas)
2. Ajoutez cette ligne :

```env
SUPABASE_SERVICE_ROLE_KEY=votre-cle-service-role-copiee-ici
```

### 3. Structure complète du `.env`

Votre fichier `backend/.env` devrait ressembler à ça :

```env
# ============================================
# Configuration Supabase
# ============================================
SUPABASE_URL=https://zhvfdphjgfnxxarhullp.supabase.co
SUPABASE_ANON_KEY=eyJhbGc... (votre clé anon publique)

# ⚠️ SERVICE_ROLE_KEY - NE JAMAIS EXPOSER DANS LE FRONTEND !
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... (votre clé service_role secrète)

# ============================================
# Configuration Serveur
# ============================================
PORT=5003
NODE_ENV=development
```

### 4. Vérifier que `.env` est dans `.gitignore`

Assurez-vous que `backend/.env` est bien dans `.gitignore` pour ne pas commiter vos clés secrètes.

Le fichier `backend/.gitignore` devrait contenir :
```
.env
```

## ✅ Vérification

Après avoir ajouté la clé, redémarrez votre serveur backend :

```bash
cd backend
npm start
```

Vous devriez voir dans la console :
```
✅ Supabase Admin client initialized (for admin operations)
```

Si vous voyez :
```
⚠️  SUPABASE_SERVICE_ROLE_KEY not configured. Admin features will be disabled.
```

Cela signifie que la clé n'a pas été trouvée. Vérifiez :
- Le nom de la variable : `SUPABASE_SERVICE_ROLE_KEY` (exactement comme ça)
- Pas d'espaces avant/après le `=`
- Pas de guillemets autour de la valeur
- Le fichier `.env` est bien dans le dossier `backend/`

## 🎯 Utilisation

Une fois configurée, vous pouvez utiliser `supabaseAdmin` dans vos routes backend pour :
- Créer des utilisateurs avec confirmation automatique
- Supprimer des utilisateurs
- Mettre à jour des utilisateurs
- Bypasser les politiques RLS si nécessaire

Voir `UTILISATION_SERVICE_ROLE.md` pour des exemples de code.

## ⚠️ Sécurité

**IMPORTANT** :
- ✅ La clé est dans `backend/.env` (non versionné)
- ✅ Le fichier `.env` est dans `.gitignore`
- ❌ Ne jamais mettre cette clé dans le frontend
- ❌ Ne jamais commiter cette clé dans Git
- ❌ Ne jamais partager cette clé publiquement

