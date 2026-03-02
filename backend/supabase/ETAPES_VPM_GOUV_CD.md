# Étapes : remplacer admin@gouv.cd par vpm@gouv.cd (admin national)

## 1. Supprimer admin@gouv.cd

- **Supabase** → **Authentication** → **Users**
- Trouver **admin@gouv.cd** → clic sur les **⋯** (ou ligne) → **Delete user**
- Confirmer. Le profil dans `profiles` sera supprimé automatiquement (cascade).

## 2. Créer vpm@gouv.cd dans Supabase

- **Supabase** → **Authentication** → **Users** → **Add user** → **Create new user**
- **Email :** `vpm@gouv.cd`
- **Password :** `Gouv@2026` (ou celui de ton choix)
- **Auto Confirm User :** cocher ✅
- **Create user**

## 3. Donner le rôle admin_national à vpm@gouv.cd

- **Supabase** → **SQL Editor**
- Ouvrir et exécuter le script : **`CREER_PROFIL_VPM_ADMIN_NATIONAL.sql`**

Cela crée ou met à jour le profil avec :
- **email** : vpm@gouv.cd  
- **full_name** : VPM  
- **role** : admin_national  

## 4. Connexion à l’app

Se connecter sur Portalia avec :
- **Email :** `vpm@gouv.cd`
- **Mot de passe :** celui défini à l’étape 2
