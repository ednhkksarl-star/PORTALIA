# 📋 Récapitulatif : Module "Audiences"

## 🎯 Votre Demande

### Objectif Principal
Créer un module "Audiences" qui permet au grand public de demander des audiences auprès des autorités (VPM, Cabinet VPM, Conseiller financier, etc.) avec un système de validation, notification WhatsApp et vérification QR code.

---

## 📝 Fonctionnalités Demandées

### 1. **Grand Public - Formulaire de Demande** (`/public`)
- **Route publique** : `www.trigest.vercel.app/public` (sans authentification)
- **Formulaire** avec :
  - Service souhaité (VPM, Cabinet VPM, Conseiller financier, etc.)
  - Coordonnées complètes (nom, prénom, email, téléphone)
  - Numéro WhatsApp
  - Autres éléments importants (objet de la demande, pièces jointes optionnelles)

### 2. **Hôtes - Gestion des Demandes** (VPM, Cabinet VPM, Conseiller financier)
- **Voir les demandes** d'audience en attente
- **Valider ou Décliner** une demande
- Lors de la validation :
  - **Préciser** : Jour, Date et Heure de l'audience
  - **Modal** s'ouvre pour envoyer un message WhatsApp
  - **Message professionnel** : "Votre demande d'audience a été validée. Vous êtes attendu au bureau du [Service] ce [jour], [date] à [heure]"
  - **Générer un QR code** avec le logo de Kinshasa (`logo-kinshasa.png`) intégré
  - Le demandeur reçoit le message WhatsApp avec le QR code

### 3. **Service Protocole - Vérification et Accueil**
Le jour J, le protocole peut vérifier de **3 façons** :
1. **Voir le message WhatsApp** du demandeur
2. **Scanner le QR code** présenté par le demandeur
3. **Voir dans leur espace utilisateur** la liste des personnes attendues ce jour, filtrée par service (VPM, Cabinet VPM, etc.)

---

## 🔄 Workflow Professionnel Proposé

### **Étape 1 : Demande d'Audience (Grand Public)**

```
Grand Public
    ↓
Accède à /public
    ↓
Remplit le formulaire :
- Service souhaité (VPM, Cabinet VPM, etc.)
- Coordonnées (nom, email, téléphone, WhatsApp)
- Objet de la demande
- Pièces jointes (optionnel)
    ↓
Soumet la demande
    ↓
Reçoit confirmation : "Votre demande a été enregistrée. 
Vous recevrez une réponse sous 48h"
    ↓
Demande enregistrée avec statut : "pending"
```

### **Étape 2 : Validation par l'Hôte**

```
Hôte (VPM, Cabinet VPM, etc.)
    ↓
Se connecte à l'application
    ↓
Accède au module "Audiences"
    ↓
Voit la liste des demandes en attente
    ↓
Pour chaque demande :
    [Valider]  ou  [Décliner]
    ↓
Si VALIDER :
    Modal s'ouvre pour :
    - Sélectionner la date
    - Sélectionner l'heure
    - Prévisualiser le message WhatsApp
    - Générer le QR code avec logo
    ↓
Confirme l'envoi
    ↓
Message WhatsApp envoyé automatiquement au demandeur
avec :
- Message de confirmation
- Date et heure
- QR code avec logo Kinshasa
```

### **Étape 3 : Jour J - Accueil par le Protocole**

```
Service Protocole
    ↓
Le jour J, accède au module "Audiences"
    ↓
Option 1 : Voir la liste
    - Filtre par service (VPM, Cabinet VPM, etc.)
    - Voir toutes les audiences validées du jour
    - Statut : "confirmed", "checked_in", "completed"
    ↓
Option 2 : Scanner QR Code
    - Utilise le scanner QR code
    - Scanne le code du demandeur
    - Affiche les informations de l'audience
    - Permet de marquer "checked_in"
    ↓
Option 3 : Vérifier via WhatsApp
    - Le demandeur montre son message WhatsApp
    - Le protocole vérifie les informations
    - Marque "checked_in" manuellement
    ↓
Marque l'arrivée (check_in)
    ↓
L'hôte est notifié de l'arrivée du visiteur
```

### **Étape 4 : Après l'Audience**

```
Protocole ou Hôte
    ↓
Marque l'audience comme "completed"
    ↓
Génère un rapport/statistique
    ↓
Statut final : "completed"
```

---

## 📊 États d'une Demande d'Audience

| État | Description | Qui peut changer |
|------|-------------|------------------|
| `pending` | Demande en attente de validation | Grand public (création) |
| `declined` | Demande refusée par l'hôte | Hôte |
| `confirmed` | Demande validée, audience programmée | Hôte |
| `checked_in` | Demandeur arrivé, en attente d'audience | Protocole |
| `completed` | Audience terminée | Hôte / Protocole |
| `cancelled` | Audience annulée | Hôte / Demandeur |

---

## 🗄️ Structure de Base de Données Proposée

### Table `audience_requests`

```sql
CREATE TABLE audience_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Informations du demandeur (Grand Public)
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  requester_phone TEXT NOT NULL,
  requester_whatsapp TEXT NOT NULL,
  requester_company TEXT, -- Optionnel
  
  -- Service demandé
  service_id UUID REFERENCES entities(id), -- VPM, Cabinet VPM, etc.
  service_name TEXT NOT NULL, -- Enregistré pour historique
  
  -- Détails de la demande
  subject TEXT NOT NULL, -- Objet de la demande
  purpose TEXT, -- Raison détaillée
  attachments TEXT[], -- URLs des pièces jointes
  
  -- Validation et programmation (Hôte)
  status TEXT CHECK (status IN ('pending', 'declined', 'confirmed', 'checked_in', 'completed', 'cancelled')) DEFAULT 'pending',
  host_id UUID REFERENCES profiles(id), -- L'hôte qui valide
  scheduled_date DATE, -- Date programmée
  scheduled_time TIME, -- Heure programmée
  scheduled_datetime TIMESTAMP WITH TIME ZONE, -- Date + heure combinées
  
  -- Notification
  whatsapp_message_sent BOOLEAN DEFAULT FALSE,
  whatsapp_sent_at TIMESTAMP WITH TIME ZONE,
  qr_code_data TEXT, -- Données du QR code
  qr_code_image_url TEXT, -- URL de l'image QR code générée
  
  -- Vérification (Protocole)
  checked_in_at TIMESTAMP WITH TIME ZONE,
  checked_in_by UUID REFERENCES profiles(id), -- Agent protocole
  check_in_method TEXT CHECK (check_in_method IN ('qr_code', 'whatsapp', 'manual')),
  
  -- Métadonnées
  declined_reason TEXT, -- Si refusé, raison
  notes TEXT, -- Notes internes
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Index pour Performance

```sql
-- Index pour filtrer par service
CREATE INDEX idx_audience_requests_service ON audience_requests(service_id);

-- Index pour filtrer par date
CREATE INDEX idx_audience_requests_date ON audience_requests(scheduled_date);

-- Index pour filtrer par statut
CREATE INDEX idx_audience_requests_status ON audience_requests(status);

-- Index pour les hôtes
CREATE INDEX idx_audience_requests_host ON audience_requests(host_id);
```

---

## 👥 Gestion Actuelle des Visiteurs (Référence)

### Comment les Protocoles gèrent les visiteurs actuellement

D'après le code existant :

1. **Enregistrement manuel** :
   - Les agents d'accueil (protocole) peuvent créer un nouveau visiteur via le formulaire
   - Formulaire dans `VisitorForm.js` avec :
     - Nom complet, entreprise
     - Type et numéro de pièce d'identité
     - Nom de l'hôte
     - Service concerné
     - Objet de la visite
     - Heure d'arrivée

2. **Liste des visiteurs** :
   - `VisitorList.js` affiche tous les visiteurs
   - Filtre par nom ou entreprise
   - Statuts : `present`, `departed`, `expected`

3. **Check-in/Check-out** :
   - Les visiteurs peuvent être marqués comme présents
   - Un modal permet de marquer le départ (check-out)

4. **Rôles concernés** :
   - `agent_accueil` : Peut créer et modifier les visiteurs
   - `chef_service` : Peut modifier les visiteurs de son service
   - `admin_national` : Accès complet

### Différences avec le Module Audiences

| Aspect | Visiteurs Actuels | Module Audiences |
|--------|-------------------|------------------|
| **Initiation** | Par le protocole (manuel) | Par le grand public (formulaire public) |
| **Validation** | Pas de validation | Validation par l'hôte requise |
| **Notification** | Pas de notification | WhatsApp avec QR code |
| **Programmation** | Instantanée | Planifiée à l'avance |
| **Vérification** | Manuel uniquement | QR code + WhatsApp + Liste |

---

## 🔐 Permissions et Rôles

### Rôles et Accès au Module Audiences

| Rôle | Accès | Actions Permises |
|------|-------|------------------|
| **Grand Public** | `/public` uniquement | Créer une demande d'audience |
| **Hôte** (VPM, Cabinet, etc.) | Module Audiences | Voir demandes, Valider/Décliner, Programmer, Envoyer notifications |
| **Agent Protocole** (`agent_accueil`) | Module Audiences | Voir liste du jour, Scanner QR code, Marquer check-in |
| **Chef de Service** | Module Audiences | Voir demandes de son service, Valider/Décliner |
| **Admin** | Module Audiences | Accès complet, Statistiques, Export |

---

## 📱 Intégration WhatsApp

### Options Techniques

**Option 1 : API WhatsApp Business (Recommandé)**
- WhatsApp Business API (via Meta)
- Coût : Payant mais professionnel
- Avantages : Messages officiels, templates approuvés

**Option 2 : Service Tiers (Twilio, MessageBird)**
- API simplifiée
- Coût : Payant
- Avantages : Intégration facile

**Option 3 : WhatsApp Web via API (Non officiel)**
- Via bibliothèque comme `whatsapp-web.js`
- Coût : Gratuit mais non officiel
- Avantages : Gratuit, rapide à implémenter
- Inconvénients : Risque de bannissement, moins stable

**Recommandation** : Pour un environnement professionnel gouvernemental, utiliser **WhatsApp Business API** ou un **service tiers fiable**.

---

## 🎨 QR Code avec Logo

### Génération du QR Code

1. **Contenu du QR Code** :
   - UUID de la demande d'audience
   - URL de vérification : `https://trigest.vercel.app/public/verify/{id}`
   - Ou données JSON encodées

2. **Logo intégré** :
   - Utiliser la bibliothèque `qrcode` (déjà dans le projet)
   - Intégrer `logo-kinshasa.png` au centre du QR code
   - Format : PNG avec transparence

3. **Exemple de code** :
```javascript
import QRCode from 'qrcode';
import sharp from 'sharp';

// Générer QR code
const qrCodeData = JSON.stringify({
  requestId: audienceRequest.id,
  serviceName: audienceRequest.service_name,
  scheduledDate: audienceRequest.scheduled_date,
  scheduledTime: audienceRequest.scheduled_time
});

const qrCodeBuffer = await QRCode.toBuffer(qrCodeData, {
  errorCorrectionLevel: 'H',
  type: 'png',
  width: 500,
  margin: 2
});

// Ajouter le logo au centre
const logo = await sharp('assets/logo-kinshasa.png')
  .resize(80, 80)
  .toBuffer();

const finalQRCode = await sharp(qrCodeBuffer)
  .composite([{
    input: logo,
    top: 210,
    left: 210
  }])
  .toBuffer();
```

---

## 🔄 Workflow Complet avec Diagramme

```
┌─────────────────┐
│  Grand Public   │
│   Formulaire    │
│    /public      │
└────────┬────────┘
         │
         │ 1. Soumet demande
         ↓
┌─────────────────┐
│  Base Données   │
│ status: pending │
└────────┬────────┘
         │
         │ 2. Notification
         ↓
┌─────────────────┐
│  Hôte (VPM...)  │
│ Voir demandes   │
└────────┬────────┘
         │
         │ 3. Valide + Programme
         ↓
┌─────────────────┐
│ Génération      │
│ - QR Code       │
│ - Message       │
└────────┬────────┘
         │
         │ 4. Envoi WhatsApp
         ↓
┌─────────────────┐
│  Demandeur      │
│ Reçoit message  │
│ + QR Code       │
└────────┬────────┘
         │
         │ 5. Jour J - Arrivée
         ↓
┌─────────────────┐
│  Protocole      │
│ - Scan QR       │
│ - Vérification  │
│ - Check-in      │
└────────┬────────┘
         │
         │ 6. Notification
         ↓
┌─────────────────┐
│  Hôte           │
│ Visiteur arrivé │
└─────────────────┘
```

---

## 📋 Checklist d'Implémentation

### Phase 1 : Structure de Base
- [ ] Créer la table `audience_requests` dans Supabase
- [ ] Créer les migrations SQL
- [ ] Configurer les RLS (Row Level Security)

### Phase 2 : Frontend Public
- [ ] Créer la route `/public`
- [ ] Créer le formulaire de demande publique
- [ ] Intégrer la sélection de service
- [ ] Upload de pièces jointes (optionnel)

### Phase 3 : Module Audiences (Backend)
- [ ] Créer l'API `/api/audiences`
- [ ] Endpoints : create, list, validate, decline, check-in
- [ ] Génération QR code avec logo
- [ ] Intégration WhatsApp

### Phase 4 : Interface Hôtes
- [ ] Ajouter "Audiences" dans Sidebar
- [ ] Liste des demandes (pending, confirmed, etc.)
- [ ] Modal de validation avec sélection date/heure
- [ ] Prévisualisation message WhatsApp

### Phase 5 : Interface Protocole
- [ ] Vue liste des audiences du jour
- [ ] Scanner QR code
- [ ] Vérification et check-in
- [ ] Filtres par service

### Phase 6 : Notifications
- [ ] Intégration WhatsApp API
- [ ] Template de message professionnel
- [ ] Envoi automatique avec QR code
- [ ] Notifications internes (hôte notifié)

---

## ⚠️ Points d'Attention

1. **Sécurité** : Le formulaire public doit avoir une protection anti-spam (captcha)
2. **Limite de demandes** : Limiter le nombre de demandes par personne/email
3. **Données personnelles** : Conformité RGPD/Protection des données
4. **WhatsApp** : Choisir une solution stable et officielle
5. **Performance** : Indexer correctement les requêtes fréquentes
6. **Backup** : Sauvegarder les QR codes générés

---

## 🚀 Prochaines Étapes

1. **Valider ce workflow** avec vous
2. **Choisir la solution WhatsApp** (Business API ou service tiers)
3. **Créer la structure de base de données**
4. **Démarrer l'implémentation** par phases

Souhaitez-vous que je commence l'implémentation ou avez-vous des modifications à apporter au workflow ?

