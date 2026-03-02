# 🏷️ Guide : CRUD des Types d'Entités

## 📋 Vue d'Ensemble

Vous pouvez maintenant créer, modifier et supprimer les types d'entités (National, Province, Commune, Service, etc.) de manière dynamique via l'interface.

---

## ✅ État Actuel

**Avant :** Les types étaient hardcodés dans le code SQL et frontend
- ❌ Impossible de modifier
- ❌ Impossible d'ajouter de nouveaux types
- ❌ Contrainte CHECK fixe dans la base de données

**Maintenant :** Système CRUD complet
- ✅ Création de nouveaux types
- ✅ Modification des types existants
- ✅ Suppression des types (avec vérifications)
- ✅ Gestion des règles de hiérarchie

---

## 🚀 Installation

### Étape 1 : Exécuter la Migration SQL

Dans Supabase Dashboard → SQL Editor :

```sql
\i backend/supabase/migration_create_entity_types_table.sql
```

Cette migration :
- ✅ Crée la table `entity_types`
- ✅ Insère les types par défaut (National, Province, Commune, Service)
- ✅ Ajoute une colonne `entity_type_id` à `entities`
- ✅ Crée une fonction de validation
- ✅ Configure les politiques RLS

### Étape 2 : Vérifier l'Installation

```sql
-- Vérifier que les types sont créés
SELECT * FROM entity_types ORDER BY display_order;

-- Vérifier que les entités sont liées
SELECT e.name, e.type, et.name as type_name
FROM entities e
LEFT JOIN entity_types et ON e.type = et.code
LIMIT 10;
```

---

## 🎯 Accès à l'Interface

### Navigation

1. **Se connecter** en tant qu'Admin National ou Admin Provincial
2. **Cliquer** sur "Administration" dans le menu latéral
3. **Sélectionner** "Types d'Entités" dans le sous-menu

**Chemin complet :**
```
Administration → Types d'Entités
```

---

## 📝 Fonctionnalités CRUD

### 1. Créer un Nouveau Type

**Exemple :** Créer un type "Territoire"

1. Cliquer sur **"+ Nouveau Type"**
2. Remplir le formulaire :
   - **Code** : `territoire` (unique, en minuscules)
   - **Nom** : `Territoire`
   - **Description** : `Territoire administratif`
   - **Icône** : `fas fa-map`
   - **Couleur** : `blue`
   - **Ordre d'affichage** : `5`
   - **Peut avoir un parent** : ✅ Oui
   - **Types de parents autorisés** : Sélectionner "Province"
3. Cliquer sur **"Créer"**

**Résultat :** Le nouveau type apparaît dans la liste et peut être utilisé lors de la création d'entités.

### 2. Modifier un Type Existant

1. Cliquer sur l'icône **✏️** à côté du type
2. Modifier les champs souhaités :
   - Nom, Description, Icône, Couleur
   - Ordre d'affichage
   - Règles de parent
   - Statut (Actif/Inactif)
3. Cliquer sur **"Modifier"**

**Note :** Le code ne peut pas être modifié (clé unique).

### 3. Supprimer un Type

1. Cliquer sur l'icône **🗑️** à côté du type
2. Confirmer la suppression

**Vérifications automatiques :**
- ✅ Vérifie si des entités utilisent ce type
- ✅ Empêche la suppression si des entités existent
- ✅ Message d'erreur explicite si impossible

---

## ⚙️ Configuration des Types

### Champs Disponibles

| Champ | Description | Exemple |
|-------|-------------|---------|
| **Code** | Code unique (non modifiable après création) | `national`, `province` |
| **Nom** | Nom affiché dans l'interface | `National`, `Province` |
| **Description** | Description du type | `Niveau national - Entité racine` |
| **Icône** | Icône FontAwesome | `fas fa-flag`, `fas fa-building` |
| **Couleur** | Couleur pour l'affichage | `purple`, `blue`, `green` |
| **Ordre d'affichage** | Ordre dans les listes | `1`, `2`, `3` |
| **Peut avoir un parent** | Si ce type peut avoir un parent | ✅ Oui / ❌ Non |
| **Types de parents autorisés** | Quels types peuvent être parents | `['national']`, `['province']` |
| **Actif** | Si le type est visible | ✅ Actif / ❌ Inactif |

### Règles de Hiérarchie

**Exemples de configuration :**

1. **National** :
   - `can_have_parent` : ❌ Non
   - `allowed_parent_types` : Vide

2. **Province** :
   - `can_have_parent` : ✅ Oui
   - `allowed_parent_types` : `['national']`

3. **Commune** :
   - `can_have_parent` : ✅ Oui
   - `allowed_parent_types` : `['province']`

4. **Service** :
   - `can_have_parent` : ✅ Oui
   - `allowed_parent_types` : Vide (tous les types)

---

## 🔄 Synchronisation avec EntitiesList

Le composant `EntitiesList` charge automatiquement les types depuis la table `entity_types` :

- ✅ Si la table existe : Utilise les types dynamiques
- ✅ Si la table n'existe pas : Utilise les types par défaut (fallback)

**Aucune modification nécessaire** dans EntitiesList après la migration.

---

## 📊 Exemples d'Utilisation

### Exemple 1 : Ajouter un Type "Territoire"

```javascript
// Configuration
{
  code: 'territoire',
  name: 'Territoire',
  description: 'Territoire administratif',
  icon: 'fas fa-map',
  color: 'blue',
  display_order: 5,
  can_have_parent: true,
  allowed_parent_types: ['province'],
  is_active: true
}
```

**Résultat :** 
- Le type "Territoire" apparaît dans la liste
- Peut être sélectionné lors de la création d'entités
- Peut avoir une Province comme parent

### Exemple 2 : Désactiver un Type

1. Modifier le type "Commune"
2. Décocher "Actif"
3. Enregistrer

**Résultat :**
- Le type n'apparaît plus dans les listes
- Les entités existantes restent inchangées
- Le type peut être réactivé plus tard

---

## 🔒 Permissions

**Accès :** Uniquement pour :
- ✅ `admin_national`
- ✅ `admin_provincial`

**Politiques RLS :**
- **SELECT** : Tous les utilisateurs authentifiés peuvent voir les types actifs
- **INSERT/UPDATE/DELETE** : Seuls les admins peuvent modifier

---

## ⚠️ Précautions

### Avant de Supprimer un Type

1. **Vérifier les entités** qui l'utilisent
2. **Réassigner ou supprimer** ces entités
3. **Puis supprimer** le type

### Avant de Désactiver un Type

1. **Vérifier l'impact** sur les entités existantes
2. **Les entités existantes** restent fonctionnelles
3. **Nouvelles entités** ne pourront plus utiliser ce type

### Modification des Règles de Parent

1. **Tester** avec une entité de test
2. **Vérifier** que la hiérarchie fonctionne
3. **Les entités existantes** ne sont pas validées automatiquement

---

## 🔍 Dépannage

### Le type n'apparaît pas dans EntitiesList

**Vérifications :**
1. Le type est-il actif ? (`is_active = true`)
2. La table `entity_types` existe-t-elle ?
3. Y a-t-il des erreurs dans la console ?

**Solution :**
```sql
-- Vérifier les types actifs
SELECT * FROM entity_types WHERE is_active = true;
```

### Erreur lors de la création d'entité

**Vérifications :**
1. Le type existe-t-il dans `entity_types` ?
2. Le code correspond-il exactement ?
3. Les règles de parent sont-elles respectées ?

**Solution :**
- Vérifier les logs dans la console
- Vérifier la contrainte CHECK dans la base de données

---

## 📝 Notes Importantes

1. **Code unique** : Le code ne peut pas être modifié après création
2. **Validation** : Les règles de parent sont validées automatiquement
3. **Rétrocompatibilité** : Les entités existantes continuent de fonctionner
4. **Fallback** : Si la table n'existe pas, utilise les types par défaut

---

## 🎯 Workflow Recommandé

1. **Créer les types de base** : National, Province, Commune, Service
2. **Tester** la création d'entités avec ces types
3. **Ajouter des types personnalisés** si nécessaire
4. **Configurer les règles de parent** selon vos besoins
5. **Documenter** les types créés pour votre organisation

---

## ✅ Checklist d'Installation

- [ ] Migration SQL exécutée
- [ ] Types par défaut créés
- [ ] Interface accessible (Administration → Types d'Entités)
- [ ] Test de création d'un type
- [ ] Test de modification d'un type
- [ ] Test de suppression (avec vérifications)
- [ ] Vérification dans EntitiesList

