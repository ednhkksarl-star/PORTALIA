# 📋 Formulaire Audiences Officielles - Support des Entités

## 🎯 Objectif

Adapter le formulaire d'enregistrement d'audiences officielles pour gérer à la fois :
- **Personnes physiques** (individus)
- **Entités** (Ambassades, Sociétés, ONG, Organismes, etc.)

---

## ✅ Solution Implémentée

### 1. Sélection du Type de Demandeur

Le formulaire commence maintenant par un champ **"Type de demandeur"** avec deux options :
- **Personne physique** : Pour les individus
- **Entité** : Pour les ambassades, sociétés, ONG, organismes, etc.

### 2. Formulaire Adaptatif

Le formulaire s'adapte automatiquement selon le type sélectionné :

#### 📌 Personne Physique

**Champs affichés** :
- Titre (Mr, Mme, Mlle) *
- Nom complet *
- Email
- Téléphone
- WhatsApp
- Entreprise/Organisation (optionnel)
- Service *
- Objet *
- Détails / Raison

#### 🏢 Entité

**Champs affichés** :
- Type d'entité (dropdown) :
  - Ambassade
  - Consulat
  - Société
  - ONG
  - Organisme International
  - Institution Publique
  - Institution Privée
  - Association
  - Autre
- Nom de l'entité *
- Titre du représentant (Mr, Mme, Mlle, S.E., S.E.M., S.E.Mme)
- Nom du représentant *
- Fonction du représentant (ex: Ambassadeur, Directeur, Président)
- Email
- Téléphone
- WhatsApp
- Service *
- Objet *
- Détails / Raison

---

## 💾 Stockage des Données

### Structure dans la Base de Données

Les données sont stockées dans la table `audience_requests` avec la structure suivante :

#### Pour Personne Physique :
```javascript
{
  requester_name: "Nom de la personne",
  requester_title: "Mr" | "Mme" | "Mlle",
  requester_company: "Entreprise (optionnel)",
  requester_email: "...",
  requester_phone: "...",
  requester_whatsapp: "..."
}
```

#### Pour Entité :
```javascript
{
  requester_name: "Nom de l'entité", // Ex: "Ambassade de France"
  requester_title: "Titre du représentant", // Ex: "S.E.M."
  requester_company: "Type d'entité - Représentant: Titre Nom (Fonction)",
  // Ex: "Ambassade - Représentant: S.E.M. Jean Dupont (Ambassadeur)"
  requester_email: "Email de contact",
  requester_phone: "Téléphone",
  requester_whatsapp: "WhatsApp"
}
```

**Note** : Le champ `requester_company` est utilisé pour stocker les informations du représentant et le type d'entité pour les entités.

---

## 🔄 Logique de Validation

### Personne Physique
- **Obligatoires** : Nom complet, Objet
- **Optionnels** : Email, Téléphone, WhatsApp, Entreprise/Organisation

### Entité
- **Obligatoires** : Nom de l'entité, Nom du représentant, Objet
- **Optionnels** : Type d'entité, Titre du représentant, Fonction, Email, Téléphone, WhatsApp

---

## 📝 Exemples d'Utilisation

### Exemple 1 : Ambassade
```
Type de demandeur: Entité
Type d'entité: Ambassade
Nom de l'entité: Ambassade de France en RD Congo
Titre du représentant: S.E.M.
Nom du représentant: Jean Dupont
Fonction: Ambassadeur
Email: contact@ambafrance-cd.org
```

**Résultat stocké** :
- `requester_name`: "Ambassade de France en RD Congo"
- `requester_company`: "Ambassade - Représentant: S.E.M. Jean Dupont (Ambassadeur)"

### Exemple 2 : ONG
```
Type de demandeur: Entité
Type d'entité: ONG
Nom de l'entité: Médecins Sans Frontières
Titre du représentant: Mme
Nom du représentant: Marie Martin
Fonction: Directrice Pays
```

**Résultat stocké** :
- `requester_name`: "Médecins Sans Frontières"
- `requester_company`: "ONG - Représentant: Mme Marie Martin (Directrice Pays)"

### Exemple 3 : Personne Physique
```
Type de demandeur: Personne physique
Titre: Mr
Nom complet: Pierre Kabila
Entreprise/Organisation: Cabinet d'avocats Kabila & Associés
```

**Résultat stocké** :
- `requester_name`: "Pierre Kabila"
- `requester_company`: "Cabinet d'avocats Kabila & Associés"

---

## 🎨 Interface Utilisateur

### Comportement

1. **Sélection du type** : Un dropdown en haut du formulaire permet de choisir entre "Personne physique" et "Entité"
2. **Adaptation dynamique** : Les champs s'affichent/masquent automatiquement selon le choix
3. **Réinitialisation** : Lors du changement de type, les champs spécifiques sont réinitialisés pour éviter la confusion

### Titres Disponibles pour Représentants

Pour les entités, des titres spécifiques sont disponibles :
- **Mr** : Monsieur
- **Mme** : Madame
- **Mlle** : Mademoiselle
- **S.E.** : Son Excellence
- **S.E.M.** : Son Excellence Monsieur
- **S.E.Mme** : Son Excellence Madame

---

## 🔍 Affichage dans les Listes

Les audiences officielles s'affichent dans les listes avec :
- **Personne physique** : "Titre Nom" (ex: "Mr Pierre Kabila")
- **Entité** : "Nom de l'entité" avec les détails du représentant dans les informations complémentaires

---

## ✅ Avantages

1. **Flexibilité** : Un seul formulaire pour tous les types de demandeurs
2. **Clarté** : Les champs s'adaptent selon le contexte
3. **Complétude** : Toutes les informations nécessaires sont capturées
4. **Rétrocompatibilité** : Les audiences existantes (personnes physiques) continuent de fonctionner

---

## 🚀 Prochaines Améliorations Possibles

1. **Autocomplétion** : Suggérer les entités déjà enregistrées
2. **Validation** : Vérifier l'existence d'une entité dans une base de données externe
3. **Pièces jointes** : Permettre l'upload de documents officiels (lettres de mission, etc.)
4. **Historique** : Garder un historique des représentants d'une même entité

---

## 📝 Notes Techniques

- Le champ `requester_company` est utilisé de manière flexible pour stocker les informations supplémentaires
- La validation est adaptée selon le type de demandeur
- Aucune modification de la structure de base de données n'est nécessaire (utilisation des champs existants)

