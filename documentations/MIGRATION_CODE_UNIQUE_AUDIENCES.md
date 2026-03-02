# Migration: Système de Code Unique pour les Audiences

## 📋 Résumé des changements

Cette migration remplace le système de QR code par un système de **code unique à 5 caractères alphanumériques** pour la vérification des audiences.

## ✅ Modifications apportées

### 1. Nouveaux champs dans le formulaire public (`/public`)

- **Titre du demandeur** : Ajout de `Mr`, `Mme`, `Mlle` (requis)
- **Personnes accompagnantes** : 
  - Nombre de personnes accompagnantes (optionnel)
  - Noms complets de chaque personne accompagnante (requis si nombre > 0)

### 2. Remplacement du système QR Code

- **Ancien système** : QR Code généré et affiché comme image
- **Nouveau système** : Code unique à 5 caractères (ex: `3U6Y7`)
  - Généré automatiquement lors de la validation par l'hôte
  - Envoyé au demandeur via WhatsApp
  - Saisi manuellement par le protocole pour vérification

### 3. Base de données

#### Nouveaux champs ajoutés :

```sql
-- Titre du demandeur
requester_title TEXT CHECK (requester_title IN ('Mr', 'Mme', 'Mlle'))

-- Personnes accompagnantes
accompanying_persons_count INTEGER DEFAULT 0
accompanying_persons_names TEXT[] DEFAULT ARRAY[]::TEXT[]

-- Code de vérification (remplace QR code)
verification_code TEXT UNIQUE
```

#### Index créés :

```sql
CREATE INDEX idx_audience_requests_verification_code ON audience_requests(verification_code);
CREATE UNIQUE INDEX idx_audience_requests_verification_code_unique ON audience_requests(verification_code);
```

#### Fonction SQL :

```sql
-- Fonction pour générer un code unique à 5 caractères
CREATE OR REPLACE FUNCTION generate_verification_code() RETURNS TEXT;
```

### 4. APIs modifiées/créées

#### `POST /api/audiences/create`
- Accepte maintenant `requester_title`, `accompanying_persons_count`, `accompanying_persons_names`
- Validation des personnes accompagnantes

#### `POST /api/audiences/validate`
- **Avant** : Génère un QR code et stocke `qr_code_data`, `qr_code_image_url`
- **Maintenant** : Génère un code unique et stocke `verification_code`

#### `POST /api/audiences/verify-code` (NOUVEAU)
- Endpoint pour vérifier un code unique
- Retourne les informations de l'audience si le code est valide
- Validation : code doit faire exactement 5 caractères

#### `POST /api/audiences/checkin`
- Accepte maintenant `method: 'code_verification'` en plus de `'qr_code'`, `'whatsapp'`, `'manual'`

### 5. Composants React modifiés

#### `PublicAudienceForm.js`
- ✅ Ajout du sélecteur de titre (Mr/Mme/Mlle)
- ✅ Champs dynamiques pour personnes accompagnantes
- ✅ Validation des noms des accompagnants

#### `ValidateAudienceModal.js`
- ✅ Génère et affiche le code unique au lieu du QR code
- ✅ Message WhatsApp inclut le code de vérification
- ✅ Interface mise à jour pour afficher le code de manière proéminente

#### `AudienceDetailModal.js`
- ✅ Affiche le titre du demandeur
- ✅ Affiche les personnes accompagnantes (nombre + noms)
- ✅ Remplace l'affichage QR code par le code de vérification

#### `AudienceProtocolView.js`
- ✅ Remplace le bouton "Scanner QR Code" par "Vérifier un Code"
- ✅ Supprime l'affichage du QR code dans la liste
- ✅ Affiche le code de vérification pour chaque audience confirmée

#### `CodeVerificationModal.js` (NOUVEAU)
- Composant modal pour la vérification par code
- Saisie du code (5 caractères, alphanumérique, uppercase automatique)
- Affichage des informations de l'audience après vérification
- Bouton pour marquer l'arrivée directement depuis la modal

#### `QRCodeScanner.js`
- ⚠️ **Commenté** mais conservé pour référence/compatibilité
- N'est plus utilisé dans le workflow actuel

## 📝 Instructions de migration

### Étape 1 : Exécuter la migration SQL

Dans Supabase SQL Editor, exécutez :

```sql
-- Migration principale
\i backend/supabase/migration_add_code_unique_audiences.sql
```

Ou copiez-collez le contenu de `backend/supabase/migration_add_code_unique_audiences.sql`.

### Étape 2 : Mettre à jour les politiques RLS (si nécessaire)

Les politiques RLS existantes devraient fonctionner, mais vérifiez que :
- Les nouveaux champs peuvent être lus par les utilisateurs autorisés
- Les nouveaux champs peuvent être écrits lors de la création/validation

### Étape 3 : Déployer les changements

1. **Frontend** : Déployer les nouveaux composants et modifications
2. **Backend** : Déployer les nouvelles APIs et modifications

### Étape 4 : Tester le workflow complet

1. **Création d'une demande** (`/public`) :
   - ✅ Sélectionner un titre (Mr/Mme/Mlle)
   - ✅ Ajouter des personnes accompagnantes
   - ✅ Soumettre la demande

2. **Validation par l'hôte** :
   - ✅ Valider et programmer l'audience
   - ✅ Vérifier que le code unique est généré
   - ✅ Vérifier que le code est inclus dans le message WhatsApp

3. **Vérification par le protocole** :
   - ✅ Entrer le code unique via "Vérifier un Code"
   - ✅ Vérifier que les informations s'affichent correctement
   - ✅ Marquer l'arrivée

## 🔄 Rétrocompatibilité

- Les champs QR code (`qr_code_data`, `qr_code_image_url`) sont **conservés** dans la base de données mais ne sont plus utilisés
- Les anciennes audiences avec QR code continueront de fonctionner avec l'ancien système
- Les nouvelles audiences utilisent uniquement le code unique

## 📊 Format du code unique

- **Longueur** : 5 caractères exactement
- **Caractères** : Alphanumériques (A-Z, 0-9)
- **Exemples** : `3U6Y7`, `A1B2C`, `X9Z8K`
- **Unicité** : Garanti par contrainte UNIQUE dans la base de données

## 🐛 Résolution de problèmes

### Le code n'est pas généré lors de la validation

1. Vérifier que la migration SQL a été exécutée
2. Vérifier que la colonne `verification_code` existe dans `audience_requests`
3. Vérifier les logs de l'API `/api/audiences/validate`

### Le code n'est pas unique

- La fonction SQL `generate_verification_code()` devrait gérer les collisions
- Si problème persistant, vérifier la contrainte UNIQUE sur `verification_code`

### Erreur "Code invalide" lors de la vérification

1. Vérifier que le code fait exactement 5 caractères
2. Vérifier que le code est en majuscules
3. Vérifier que l'audience existe et est en statut `confirmed`

## 📚 Fichiers modifiés/créés

### Nouveaux fichiers
- `backend/supabase/migration_add_code_unique_audiences.sql`
- `frontend/api/audiences/verify-code.js`
- `frontend/src/components/Audiences/CodeVerificationModal.js`
- `MIGRATION_CODE_UNIQUE_AUDIENCES.md` (ce fichier)

### Fichiers modifiés
- `frontend/src/components/Audiences/PublicAudienceForm.js`
- `frontend/src/components/Audiences/ValidateAudienceModal.js`
- `frontend/src/components/Audiences/AudienceDetailModal.js`
- `frontend/src/components/Audiences/AudienceProtocolView.js`
- `frontend/api/audiences/create.js`
- `frontend/api/audiences/validate.js`
- `backend/supabase/migration_create_audiences_module.sql` (ajout `code_verification` dans check_in_method)

### Fichiers commentés (conservés)
- `frontend/src/components/Audiences/QRCodeScanner.js` (plus utilisé)

## ✨ Avantages du nouveau système

1. **Simplicité** : Pas besoin de générer/afficher des images QR code
2. **Accessibilité** : Le code peut être lu/vérifié facilement
3. **Fiabilité** : Moins de dépendances (pas besoin de bibliothèques QR code côté serveur)
4. **Flexibilité** : Le code peut être communiqué par différents moyens (WhatsApp, SMS, email)

---

**Date de migration** : Décembre 2025  
**Version** : 1.0.0

