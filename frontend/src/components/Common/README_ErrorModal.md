# 🎨 Composant ErrorModal - Modal d'Erreur Réutilisable

## 📋 Description

Le composant `ErrorModal` est un modal élégant et réutilisable pour afficher les erreurs dans toute l'application. Il remplace les anciens affichages d'erreurs simples par des modals modernes et professionnels.

## ✨ Fonctionnalités

- ✅ **Design moderne** : Modal avec animations fluides
- ✅ **Types d'erreurs** : Support pour `error` (rouge), `warning` (orange), `info` (bleu)
- ✅ **Fermeture multiple** : Clic sur le fond, bouton de fermeture, ou touche Escape
- ✅ **Responsive** : S'adapte à tous les écrans
- ✅ **Accessible** : Support des labels ARIA et navigation clavier

## 🚀 Utilisation

### Import

```javascript
import ErrorModal from '../Common/ErrorModal';
```

### Exemple Basique

```javascript
const [error, setError] = useState('');

// Dans votre JSX
<ErrorModal
  isOpen={!!error}
  title="Erreur de connexion"
  message={error}
  type="error"
  onClose={() => setError('')}
  buttonText="Fermer"
/>
```

### Exemple avec Type Warning

```javascript
<ErrorModal
  isOpen={!!warning}
  title="Attention"
  message="Cette action est irréversible"
  type="warning"
  onClose={() => setWarning('')}
  buttonText="Compris"
/>
```

### Exemple avec Type Info

```javascript
<ErrorModal
  isOpen={!!info}
  title="Information"
  message="Votre demande a été enregistrée"
  type="info"
  onClose={() => setInfo('')}
  buttonText="OK"
/>
```

## 📝 Paramètres

| Paramètre | Type | Requis | Défaut | Description |
|-----------|------|--------|--------|-------------|
| `isOpen` | boolean | Oui | - | Si le modal est ouvert |
| `title` | string | Non | "Erreur" | Titre du modal |
| `message` | string | Oui | - | Message à afficher |
| `type` | string | Non | "error" | Type: 'error', 'warning', 'info' |
| `onClose` | function | Oui | - | Fonction appelée à la fermeture |
| `buttonText` | string | Non | "Fermer" | Texte du bouton |

## 🎨 Types d'Erreurs

### Error (Rouge)
- Icône: `fa-exclamation-circle`
- Couleur: Rouge
- Usage: Erreurs critiques, échecs d'opérations

### Warning (Orange)
- Icône: `fa-exclamation-triangle`
- Couleur: Orange
- Usage: Avertissements, actions irréversibles

### Info (Bleu)
- Icône: `fa-info-circle`
- Couleur: Bleu
- Usage: Informations, confirmations

## 📍 Composants Mis à Jour

Le modal a été intégré dans les composants suivants :

- ✅ `Login.js` - Erreurs de connexion
- ✅ `UsersSupabase.js` - Erreurs de gestion des utilisateurs
- ✅ `VisitorForm.js` - Erreurs d'enregistrement de visiteurs
- ✅ `MailForm.js` - Erreurs d'enregistrement de courriers
- ✅ `EntitiesList.js` - Erreurs de gestion des services
- ✅ `PublicAudienceForm.js` - Erreurs de demande d'audience
- ✅ `ValidateAudienceModal.js` - Erreurs de validation
- ✅ `CodeVerificationModal.js` - Erreurs de vérification
- ✅ `VisitorDetail.js` - Erreurs de mise à jour
- ✅ `MailDetail.js` - Erreurs de mise à jour
- ✅ `MissionForm.js` - Erreurs de création/modification

## 🔄 Migration depuis l'Ancien Système

### Avant

```javascript
{error && (
  <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
    {error}
  </div>
)}
```

### Après

```javascript
<ErrorModal
  isOpen={!!error}
  title="Erreur"
  message={error}
  type="error"
  onClose={() => setError('')}
  buttonText="Fermer"
/>
```

## 🎭 Animations

Le modal utilise les animations CSS suivantes (définies dans `index.css`) :

- `animate-fade-in` : Fade in pour le fond
- `animate-scale-in` : Scale in pour le modal

## ⌨️ Raccourcis Clavier

- **Escape** : Ferme le modal
- **Clic sur le fond** : Ferme le modal
- **Bouton de fermeture (X)** : Ferme le modal

## 📱 Responsive

Le modal s'adapte automatiquement :
- Desktop : Largeur max 28rem (448px)
- Mobile : Padding de 1rem sur les côtés
- Le contenu s'ajuste automatiquement

## 🔧 Personnalisation

Pour personnaliser les couleurs, modifiez le `typeConfig` dans `ErrorModal.js` :

```javascript
const typeConfig = {
  error: {
    icon: 'fa-exclamation-circle',
    bgIcon: 'bg-red-100',
    iconColor: 'text-red-600',
    // ... autres propriétés
  },
  // Ajoutez vos propres types ici
};
```

---

**Date**: 2025-01-XX  
**Version**: 1.0

