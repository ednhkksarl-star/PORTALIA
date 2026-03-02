# 🔧 Résolution des Problèmes

## ✅ Problèmes Résolus

### 1. Erreur de Suppression d'Entité (Contrainte de Clé Étrangère)

**Problème :**
```
update or delete on table "entities" violates foreign key constraint 
"audience_requests_service_id_fkey" on table "audience_requests"
```

**Solution :**
- ✅ Vérification avant suppression si des audiences sont liées
- ✅ Vérification avant suppression si des profils sont liés
- ✅ Messages d'erreur explicites pour guider l'utilisateur
- ✅ Gestion des entités enfants (mise à jour du parent_id)

**Code modifié :** `frontend/src/components/Services/EntitiesList.js`

**Fonctionnalités ajoutées :**
- Vérification des `audience_requests` liées
- Vérification des `profiles` liés
- Messages d'erreur clairs et actionnables
- Gestion des contraintes de clé étrangère

---

### 2. Pièces d'Identité Non Affichées

**Problème :**
Les composants `IdentityDocumentUpload` et `IdentityDocumentSearch` existent mais ne sont pas intégrés dans l'interface des visiteurs.

**Solution :**
- ✅ Intégration dans `VisitorDetail.js`
- ✅ Section dédiée "Pièces d'Identité"
- ✅ Bouton "Ajouter/Scanner" pour uploader
- ✅ Affichage des documents existants avec images
- ✅ Indicateur de vérification

**Code modifié :** `frontend/src/components/Visitors/VisitorDetail.js`

**Fonctionnalités ajoutées :**
- Section "Pièces d'Identité" dans les détails du visiteur
- Liste des documents avec images (recto/verso)
- Bouton pour ajouter/scanner un nouveau document
- Affichage des métadonnées (type, numéro, méthode, date)
- Indicateur de vérification

**Accès :**
1. Ouvrir les détails d'un visiteur
2. Scroller jusqu'à la section "Pièces d'Identité"
3. Cliquer sur "Ajouter/Scanner" pour uploader

---

### 3. CRUD des Types d'Entités

**Problème :**
L'utilisateur ne savait pas où créer/modifier les types d'entités (National, Province, Commune, Service).

**Solution :**
- ✅ Titre changé de "Gestion des Services" à "Gestion des Entités"
- ✅ Description ajoutée expliquant les types disponibles
- ✅ Bouton renommé "Nouvelle Entité" au lieu de "Nouveau Service"
- ✅ Formulaire mis à jour avec tous les types

**Code modifié :** `frontend/src/components/Services/EntitiesList.js`

**Accès :**
1. Aller dans **Services** → **Gestion des Services** (maintenant "Gestion des Entités")
2. Cliquer sur **"+ Nouvelle Entité"**
3. Sélectionner le type : National, Province, Commune, ou Service
4. Remplir le nom et le parent (si applicable)

**Types disponibles :**
- **National** : Niveau national (sans parent)
- **Province** : Province (parent : National)
- **Commune** : Commune (parent : Province)
- **Service** : Service/Département (parent : National, Province, Commune, ou autre Service)

---

## 📋 Checklist de Vérification

### Erreur de Suppression
- [x] Vérification des audiences avant suppression
- [x] Vérification des profils avant suppression
- [x] Messages d'erreur explicites
- [x] Gestion des entités enfants

### Pièces d'Identité
- [x] Section ajoutée dans VisitorDetail
- [x] Bouton "Ajouter/Scanner" fonctionnel
- [x] Affichage des documents existants
- [x] Images cliquables pour agrandissement
- [x] Métadonnées affichées

### CRUD Types d'Entités
- [x] Titre mis à jour
- [x] Description ajoutée
- [x] Bouton renommé
- [x] Formulaire avec tous les types
- [x] Messages de succès mis à jour

---

## 🎯 Utilisation

### Pour les Pièces d'Identité

1. **Ouvrir un visiteur** : Cliquer sur l'icône 👁️ dans la liste
2. **Voir les documents** : Scroller jusqu'à "Pièces d'Identité"
3. **Ajouter un document** : Cliquer sur "Ajouter/Scanner"
4. **Options disponibles** :
   - 📷 Scanner via caméra
   - 📁 Upload de fichier
   - ✍️ Saisie manuelle

### Pour les Types d'Entités

1. **Accéder** : Services → Gestion des Entités
2. **Créer** : Cliquer sur "+ Nouvelle Entité"
3. **Sélectionner le type** : National, Province, Commune, ou Service
4. **Définir le parent** : Si applicable (ex: Province → National)

---

## 🔍 Dépannage

### Erreur lors de la suppression

**Message :** "Impossible de supprimer cette entité : des demandes d'audience y sont liées"

**Solution :**
1. Aller dans **Audiences**
2. Filtrer par le service à supprimer
3. Réassigner ou supprimer les audiences
4. Réessayer la suppression

### Pièces d'identité ne s'affichent pas

**Vérifications :**
1. Le visiteur a-t-il un ID valide ?
2. Les documents sont-ils bien liés au visiteur ?
3. Le bucket `identity-documents` existe-t-il dans Supabase Storage ?

**Solution :**
- Vérifier la console pour les erreurs
- Vérifier que la migration `migration_add_identity_documents.sql` a été exécutée
- Vérifier les permissions RLS sur `identity_documents`

---

## 📝 Notes Importantes

1. **Suppression d'entité** : Toujours vérifier les dépendances avant de supprimer
2. **Pièces d'identité** : Nécessitent le bucket Supabase Storage `identity-documents`
3. **Types d'entités** : La hiérarchie doit être respectée (National → Province → Commune → Service)

