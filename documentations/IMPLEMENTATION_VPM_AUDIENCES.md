# 📋 Guide d'Implémentation - Système VPM Audiences

## ✅ Ce qui a été créé

### 1. Base de Données

#### Migration 1: Pièces d'Identité
**Fichier:** `backend/supabase/migration_add_identity_documents.sql`

**Tables créées:**
- `identity_documents` : Stockage des pièces d'identité scannées/capturées

**Fonctionnalités:**
- Support caméra, upload, et saisie manuelle
- OCR ready (structure préparée)
- Vérification par agents
- Recherche et filtrage

#### Migration 2: Workflow VPM
**Fichier:** `backend/supabase/migration_add_vpm_audience_workflow.sql`

**Tables créées:**
- `audience_decisions` : Décisions du VPM
- `audience_messages` : Messages générés automatiquement
- `audience_notifications` : Notifications internes
- `message_templates` : Templates de messages

**Fonctionnalités:**
- Génération automatique de codes de vérification
- Templates de messages par défaut
- Système de notifications
- RLS policies complètes

### 2. Composants Frontend

#### Composant 1: IdentityDocumentUpload
**Fichier:** `frontend/src/components/Visitors/IdentityDocumentUpload.js`

**Fonctionnalités:**
- ✅ Capture via caméra (recto/verso)
- ✅ Upload de fichiers
- ✅ Preview des images
- ✅ Upload vers Supabase Storage
- ✅ Enregistrement en base de données

**Utilisation:**
```jsx
<IdentityDocumentUpload
  visitorId={visitor.id}
  onSuccess={() => console.log('Document enregistré')}
  onClose={() => setShowUpload(false)}
/>
```

#### Composant 2: IdentityDocumentSearch
**Fichier:** `frontend/src/components/Visitors/IdentityDocumentSearch.js`

**Fonctionnalités:**
- ✅ Recherche par numéro de document
- ✅ Recherche par nom
- ✅ Filtrage par type de document
- ✅ Filtrage par statut de vérification
- ✅ Filtrage par date
- ✅ Vérification des documents
- ✅ Visualisation des documents

**Utilisation:**
```jsx
<IdentityDocumentSearch profile={currentProfile} />
```

### 3. Documentation

#### Logique Fonctionnelle
**Fichier:** `documentations/LOGIQUE_VPM_AUDIENCES.md`

Contient:
- Workflow complet
- Rôles et permissions
- Statuts des demandes
- Structure des templates
- Système de notifications

---

## 🚀 Prochaines Étapes à Implémenter

### 1. Composants VPM Workflow

#### A. VPMAudienceDecisionModal
**Fichier à créer:** `frontend/src/components/Audiences/VPMAudienceDecisionModal.js`

**Fonctionnalités:**
- Interface pour VPM
- Actions: Valider, Annuler, Reporter
- Formulaire de report (nouvelle date/heure/motif)
- Formulaire d'annulation (raison)
- Création automatique de décision
- Génération automatique de message

**Structure:**
```jsx
const VPMAudienceDecisionModal = ({ audience, onClose, onSuccess }) => {
  const [decisionType, setDecisionType] = useState(null); // 'validated', 'cancelled', 'rescheduled'
  const [formData, setFormData] = useState({...});
  
  const handleSubmit = async () => {
    // 1. Créer la décision
    // 2. Générer le message automatiquement
    // 3. Créer les notifications
    // 4. Mettre à jour le statut de la demande
  };
  
  return (
    // Interface avec 3 boutons principaux
    // Formulaires conditionnels selon le type de décision
  );
};
```

#### B. AssistantMessageReview
**Fichier à créer:** `frontend/src/components/Audiences/AssistantMessageReview.js`

**Fonctionnalités:**
- Liste des messages en attente de révision
- Éditeur de message (avec template pré-rempli)
- Bouton "Ouvrir WhatsApp" avec message pré-rempli
- Marquer comme envoyé
- Historique des messages

**Structure:**
```jsx
const AssistantMessageReview = ({ profile }) => {
  const [messages, setMessages] = useState([]);
  const [selectedMessage, setSelectedMessage] = useState(null);
  
  const openWhatsApp = (message) => {
    const phone = message.audience_request.requester_whatsapp;
    const text = encodeURIComponent(message.message_content_final);
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
  };
  
  return (
    // Liste des messages
    // Éditeur de message
    // Bouton WhatsApp
  );
};
```

#### C. MessageTemplateService
**Fichier à créer:** `frontend/src/services/messageTemplateService.js`

**Fonctionnalités:**
- Récupérer les templates
- Remplacer les variables dans les templates
- Générer les messages automatiquement

**Exemple:**
```javascript
export const generateMessage = async (templateType, audienceRequest, decision) => {
  // 1. Récupérer le template
  // 2. Remplacer les variables
  // 3. Retourner le message généré
};
```

### 2. Services Backend

#### A. API Décisions VPM
**Fichier à créer:** `frontend/api/audiences/decide.js`

**Endpoints:**
- `POST /api/audiences/decide` : Créer une décision VPM

**Fonctionnalités:**
- Créer la décision
- Générer le message automatiquement
- Créer les notifications
- Mettre à jour le statut

#### B. API Messages
**Fichier à créer:** `frontend/api/audiences/messages.js`

**Endpoints:**
- `GET /api/audiences/messages` : Liste des messages
- `PUT /api/audiences/messages/:id` : Mettre à jour un message
- `POST /api/audiences/messages/:id/send` : Marquer comme envoyé

### 3. Intégration dans les Composants Existants

#### A. Modifier AudienceList.js
Ajouter un bouton "Décider" pour le VPM sur chaque demande en attente.

#### B. Modifier Dashboard.js
Ajouter une section "Messages à réviser" pour l'assistant/parsec.

#### C. Créer une route pour IdentityDocumentSearch
Ajouter dans le routing principal.

---

## 📝 Instructions d'Installation

### 1. Exécuter les Migrations SQL

```sql
-- Dans Supabase SQL Editor, exécuter dans l'ordre:
1. backend/supabase/migration_add_identity_documents.sql
2. backend/supabase/migration_add_vpm_audience_workflow.sql
```

### 2. Créer le Bucket Supabase Storage

Dans Supabase Dashboard:
1. Aller à Storage
2. Créer un bucket nommé `identity-documents`
3. Configurer les politiques RLS pour l'accès

### 3. Intégrer les Composants

#### Dans VisitorForm.js:
```jsx
import IdentityDocumentUpload from './IdentityDocumentUpload';

// Ajouter un bouton pour ouvrir le modal
<button onClick={() => setShowUpload(true)}>
  <i className="fas fa-id-card mr-2"></i>
  Ajouter Pièce d'Identité
</button>

{showUpload && (
  <IdentityDocumentUpload
    visitorId={visitorId}
    onSuccess={() => {
      setShowUpload(false);
      // Rafraîchir la liste
    }}
    onClose={() => setShowUpload(false)}
  />
)}
```

#### Dans le routing:
```jsx
// Ajouter une route pour la recherche
<Route 
  path="/identity-documents" 
  element={<IdentityDocumentSearch profile={profile} />} 
/>
```

---

## 🔧 Configuration Requise

### Variables d'Environnement
Aucune variable supplémentaire nécessaire si Supabase est déjà configuré.

### Permissions RLS
Les politiques RLS sont déjà définies dans les migrations SQL.

### Rôles Autorisés

**Pour les pièces d'identité:**
- `agent_accueil`
- `admin_national`
- `admin_provincial`
- `chef_service`
- `securite`

**Pour les décisions VPM:**
- `admin_national` (VPM)
- `chef_service` (VPM)

**Pour la révision des messages:**
- `agent_accueil` (Assistant/Parsec)
- `admin_national`
- `admin_provincial`
- `chef_service`

---

## 📊 Structure des Données

### Identity Document
```javascript
{
  id: uuid,
  visitor_id: uuid,
  document_type: 'CNI' | 'Passport' | 'Permis' | 'Carte_Electeur' | 'Autre',
  document_number: string,
  full_name: string,
  front_image_url: string,
  back_image_url: string,
  scan_method: 'camera' | 'upload' | 'manual',
  is_verified: boolean,
  verified_by: uuid,
  created_at: timestamp
}
```

### Audience Decision
```javascript
{
  id: uuid,
  audience_request_id: uuid,
  decision_type: 'validated' | 'cancelled' | 'rescheduled',
  decided_by: uuid,
  new_scheduled_date: date, // Pour rescheduled
  new_scheduled_time: time, // Pour rescheduled
  reschedule_reason: string, // Pour rescheduled
  cancellation_reason: string, // Pour cancelled
  created_at: timestamp
}
```

### Audience Message
```javascript
{
  id: uuid,
  decision_id: uuid,
  audience_request_id: uuid,
  message_type: 'validation' | 'cancellation' | 'reschedule',
  message_content: string, // Généré automatiquement
  message_content_final: string, // Après révision
  verification_code: string, // Code unique
  status: 'generated' | 'reviewed' | 'sent' | 'failed',
  whatsapp_sent: boolean,
  created_at: timestamp
}
```

---

## 🎯 Points d'Attention

1. **Codes de Vérification**
   - Générés automatiquement par la fonction SQL `generate_verification_code()`
   - Uniques et non prédictibles
   - Un code par décision (un report génère un nouveau code)

2. **Notifications**
   - Créées automatiquement après chaque décision
   - Différentes pour assistant/parsec et protocole
   - Marquées comme lues par l'utilisateur

3. **WhatsApp Integration**
   - URL format: `https://wa.me/[phone]?text=[message]`
   - Le numéro doit être nettoyé (sans espaces, avec indicatif)
   - L'envoi est manuel (le système ouvre juste WhatsApp)

4. **Templates**
   - Variables format: `{{variable_name}}`
   - Templates par défaut insérés automatiquement
   - Modifiables par les admins

---

## 📞 Support

Pour toute question ou problème:
1. Vérifier les logs Supabase
2. Vérifier les politiques RLS
3. Vérifier les permissions des rôles
4. Consulter la documentation `LOGIQUE_VPM_AUDIENCES.md`

---

**Date:** 2025-01-XX  
**Version:** 1.0

