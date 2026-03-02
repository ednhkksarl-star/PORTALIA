# 🎨 Guide des Modales Stylées

## 📋 Vue d'ensemble

Tous les modales et popups de l'application utilisent maintenant un design cohérent et moderne. Les anciens `window.confirm()` et `window.alert()` ont été remplacés par des composants React stylés.

## 🎯 Composants Disponibles

### 1. ConfirmModal - Modal de Confirmation

Remplace `window.confirm()` avec un design moderne.

```javascript
import ConfirmModal from '../Common/ConfirmModal';

<ConfirmModal
  isOpen={showConfirm}
  title="Confirmer la suppression"
  message="Êtes-vous sûr de vouloir supprimer cet élément ?"
  type="danger" // 'danger' | 'warning' | 'info' | 'success'
  onConfirm={() => {
    // Action à exécuter
    handleDelete();
  }}
  onClose={() => setShowConfirm(false)}
  confirmText="Supprimer"
  cancelText="Annuler"
/>
```

### 2. AlertModal - Modal d'Alerte

Remplace `window.alert()` avec un design moderne.

```javascript
import AlertModal from '../Common/AlertModal';

<AlertModal
  isOpen={showAlert}
  title="Information"
  message="Opération réussie !"
  type="success" // 'info' | 'success' | 'warning' | 'error'
  onClose={() => setShowAlert(false)}
  buttonText="OK"
/>
```

### 3. ErrorModal - Modal d'Erreur (existant)

Déjà utilisé dans l'application, maintenant cohérent avec les autres modales.

```javascript
import ErrorModal from '../Common/ErrorModal';

<ErrorModal
  isOpen={!!error}
  title="Erreur"
  message={error}
  type="error"
  onClose={() => setError('')}
/>
```

### 4. Hook useModal - Facilite l'utilisation

Hook personnalisé pour utiliser les modales de manière simple.

```javascript
import { useModal } from '../../hooks/useModal';

const { confirmModal, alertModal, showConfirm, showAlert } = useModal();

// Utilisation
const handleDelete = async () => {
  const confirmed = await showConfirm({
    title: 'Confirmer la suppression',
    message: 'Êtes-vous sûr ?',
    type: 'danger',
    confirmText: 'Supprimer'
  });

  if (confirmed) {
    // Supprimer
  }
};

// Dans le JSX
<ConfirmModal {...confirmModal} />
<AlertModal {...alertModal} />
```

## 🎨 Types de Modales

### Danger (Rouge)
- Utilisé pour les actions destructives (suppression)
- Icône : `fa-exclamation-triangle`
- Couleur : Rouge

### Warning (Orange)
- Utilisé pour les avertissements
- Icône : `fa-exclamation-triangle`
- Couleur : Orange

### Info (Bleu)
- Utilisé pour les informations générales
- Icône : `fa-info-circle`
- Couleur : Bleu

### Success (Vert)
- Utilisé pour les confirmations de succès
- Icône : `fa-check-circle`
- Couleur : Vert

## 📝 Exemples d'Utilisation

### Exemple 1 : Suppression avec confirmation

```javascript
const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
const [itemToDelete, setItemToDelete] = useState(null);

const handleDelete = (item) => {
  setItemToDelete(item);
  setShowDeleteConfirm(true);
};

const confirmDelete = async () => {
  // Supprimer l'élément
  await deleteItem(itemToDelete.id);
  setShowDeleteConfirm(false);
  setItemToDelete(null);
};

// Dans le JSX
<ConfirmModal
  isOpen={showDeleteConfirm}
  title="Confirmer la suppression"
  message={
    <>
      <p>Êtes-vous sûr de vouloir supprimer {itemToDelete?.name} ?</p>
      <div className="p-3 bg-red-50 border border-red-200 rounded-lg mt-3">
        <p className="text-sm text-red-800">
          <i className="fas fa-info-circle mr-2"></i>
          Cette action est irréversible.
        </p>
      </div>
    </>
  }
  type="danger"
  onConfirm={confirmDelete}
  onClose={() => {
    setShowDeleteConfirm(false);
    setItemToDelete(null);
  }}
  confirmText="Supprimer"
/>
```

### Exemple 2 : Utilisation avec le hook

```javascript
const { confirmModal, alertModal, showConfirm, showAlert } = useModal();

const handleAction = async () => {
  const confirmed = await showConfirm({
    title: 'Confirmer',
    message: 'Voulez-vous continuer ?',
    type: 'warning'
  });

  if (confirmed) {
    // Action
    showAlert({
      title: 'Succès',
      message: 'Action effectuée avec succès',
      type: 'success'
    });
  }
};

// Dans le JSX
<ConfirmModal {...confirmModal} />
<AlertModal {...alertModal} />
```

## ✨ Caractéristiques du Design

### Animations
- **Fade-in** : Le fond apparaît en fondu
- **Scale-in** : Le modal apparaît avec un effet de zoom
- **Hover effects** : Les boutons ont des effets au survol

### Responsive
- S'adapte automatiquement aux petits écrans
- Padding adaptatif sur mobile

### Accessibilité
- Fermeture avec la touche **Escape**
- Fermeture en cliquant sur le fond
- Bouton de fermeture (X) visible
- Empêche le scroll du body quand ouvert

### Design Moderne
- **Ombres** : Shadow-2xl pour la profondeur
- **Bordures arrondies** : rounded-xl
- **Icônes** : FontAwesome avec cercles colorés
- **Couleurs cohérentes** : Palette uniforme selon le type

## 🔄 Migration depuis window.confirm() et window.alert()

### Avant
```javascript
if (window.confirm('Êtes-vous sûr ?')) {
  // Action
}

window.alert('Erreur: ' + error.message);
```

### Après
```javascript
// Option 1 : Avec état
const [showConfirm, setShowConfirm] = useState(false);
<ConfirmModal
  isOpen={showConfirm}
  message="Êtes-vous sûr ?"
  onConfirm={() => { /* Action */ }}
  onClose={() => setShowConfirm(false)}
/>

// Option 2 : Avec hook
const { showConfirm } = useModal();
const confirmed = await showConfirm({
  message: 'Êtes-vous sûr ?'
});
if (confirmed) { /* Action */ }
```

## 📦 Fichiers Modifiés

### Composants Créés
- ✅ `frontend/src/components/Common/ConfirmModal.js`
- ✅ `frontend/src/components/Common/AlertModal.js`
- ✅ `frontend/src/hooks/useModal.js`

### Composants Modifiés
- ✅ `frontend/src/components/Services/RolesList.js` - Utilise ConfirmModal
- ✅ `frontend/src/components/Services/EntitiesList.js` - Utilise ConfirmModal
- ✅ `frontend/src/components/Audiences/DeleteConfirmModal.js` - Amélioré avec ConfirmModal
- ✅ `frontend/src/components/Audiences/AudienceList.js` - Remplace window.confirm/alert
- ✅ `frontend/src/components/Users/UsersSupabase.js` - Remplace window.confirm

## 🎯 Bonnes Pratiques

1. **Toujours utiliser les composants modaux** au lieu de `window.confirm()` ou `window.alert()`
2. **Choisir le bon type** : danger pour suppression, warning pour avertissements, etc.
3. **Messages clairs** : Utiliser des messages explicites et compréhensibles
4. **Actions irréversibles** : Toujours afficher un avertissement pour les suppressions
5. **Feedback utilisateur** : Utiliser AlertModal pour confirmer les actions réussies

## 🔍 Vérification

Pour vérifier que tous les modales sont stylés :

```bash
# Chercher les window.confirm et window.alert restants
grep -r "window.confirm\|window.alert" frontend/src
```

Tous devraient être remplacés par les composants stylés.

