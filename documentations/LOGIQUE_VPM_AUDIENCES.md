# 🏛️ Logique Fonctionnelle et Technique - Système de Gestion des Audiences VPM

## 📋 Vue d'Ensemble

Ce document décrit la logique fonctionnelle et technique complète du système de gestion des demandes d'audience pour le cabinet du Vice-Premier Ministre (VPM), en respectant strictement les règles de workflow et de rôles.

---

## 👥 Rôles et Permissions

### 1. VPM (Vice-Premier Ministre)
**Rôle :** Décisionnel uniquement

**Actions autorisées :**
- ✅ Valider une demande d'audience
- ✅ Annuler (refuser) une demande
- ✅ Reporter (reprogrammer) un rendez-vous

**Actions interdites :**
- ❌ Rédiger des messages au demandeur
- ❌ Envoyer des messages au demandeur
- ❌ Modifier les messages générés

**Interface :**
- Dashboard avec liste des demandes en attente
- Actions : "Valider", "Annuler", "Reporter"
- Formulaire de report avec nouvelle date/heure et motif
- Formulaire d'annulation avec raison

---

### 2. Assistant / Parsec
**Rôle :** Communication avec le demandeur

**Actions autorisées :**
- ✅ Recevoir des notifications automatiques après chaque décision VPM
- ✅ Voir les messages générés automatiquement
- ✅ Relire et ajuster les messages avant envoi
- ✅ Ouvrir WhatsApp avec le message pré-rempli
- ✅ Marquer les messages comme envoyés

**Actions interdites :**
- ❌ Créer des messages manuellement (système génère automatiquement)
- ❌ Prendre des décisions sur les demandes

**Interface :**
- Liste des messages en attente de révision
- Éditeur de message (avec template pré-rempli)
- Bouton "Ouvrir WhatsApp" avec message pré-rempli
- Historique des messages envoyés

---

### 3. Service du Protocole
**Rôle :** Réception et vérification

**Actions autorisées :**
- ✅ Recevoir des notifications automatiques après chaque décision
- ✅ Voir les codes de vérification
- ✅ Vérifier les codes lors de l'arrivée des demandeurs
- ✅ Marquer les check-in

**Interface :**
- Liste des audiences confirmées avec codes de vérification
- Interface de vérification de code
- Historique des check-in

---

## 🔄 Workflow Complet

### Étape 1 : Demande Initiale (Grand Public)
```
1. Le demandeur remplit le formulaire public
2. La demande est créée avec status = 'pending'
3. Notification envoyée au VPM
```

### Étape 2 : Décision du VPM

#### 2.1 Validation
```
1. VPM clique sur "Valider"
2. VPM sélectionne date et heure
3. Système crée une décision (decision_type = 'validated')
4. Système génère automatiquement un code de vérification unique
5. Système génère un message automatique avec template "validation"
6. Notification envoyée à l'assistant/parsec
7. Notification envoyée au service protocole
8. Status de la demande = 'confirmed'
```

#### 2.2 Annulation
```
1. VPM clique sur "Annuler"
2. VPM saisit la raison d'annulation
3. Système crée une décision (decision_type = 'cancelled')
4. Système génère automatiquement un message avec template "cancellation"
5. Notification envoyée à l'assistant/parsec
6. Notification envoyée au service protocole
7. Status de la demande = 'declined'
```

#### 2.3 Report
```
1. VPM clique sur "Reporter"
2. VPM sélectionne nouvelle date et heure
3. VPM saisit le motif du report
4. Système crée une décision (decision_type = 'rescheduled')
5. Système génère automatiquement un NOUVEAU code de vérification
6. Système génère un message avec template "reschedule"
7. Notification envoyée à l'assistant/parsec
8. Notification envoyée au service protocole
9. Status de la demande = 'confirmed' (avec nouvelle date)
```

### Étape 3 : Révision et Envoi (Assistant/Parsec)
```
1. Assistant/Parsec reçoit notification
2. Assistant/Parsec ouvre le message généré
3. Assistant/Parsec peut :
   - Lire le message
   - Ajuster le contenu si nécessaire
   - Sauvegarder les modifications
4. Assistant/Parsec clique sur "Ouvrir WhatsApp"
5. WhatsApp s'ouvre avec :
   - Numéro du demandeur pré-rempli
   - Message dans le champ de saisie
6. Assistant/Parsec envoie manuellement via WhatsApp
7. Assistant/Parsec marque le message comme "envoyé"
8. Status du message = 'sent'
```

### Étape 4 : Vérification (Protocole)
```
1. Le demandeur arrive avec son code
2. Agent protocole saisit le code
3. Système vérifie le code
4. Système affiche les détails de l'audience
5. Agent protocole confirme le check-in
6. Status de la demande = 'checked_in'
```

---

## 📊 Statuts des Demandes d'Audience

| Statut | Description | Qui peut changer | Prochaine étape |
|--------|-------------|------------------|-----------------|
| `pending` | En attente de décision VPM | Grand public (création) | Décision VPM |
| `confirmed` | Validée par VPM, audience programmée | VPM | Arrivée du demandeur |
| `declined` | Annulée par VPM | VPM | Fin du processus |
| `checked_in` | Demandeur arrivé, vérifié | Protocole | Audience en cours |
| `completed` | Audience terminée | VPM / Protocole | Fin du processus |
| `cancelled` | Annulée (par demandeur ou autre) | VPM / Demandeur | Fin du processus |

---

## 📝 Structure des Templates de Messages

### Variables Disponibles

#### Pour tous les templates :
- `{{requester_title}}` - Titre (Mr, Mme, Mlle)
- `{{requester_name}}` - Nom complet
- `{{service_name}}` - Nom du service

#### Pour validation :
- `{{scheduled_date}}` - Date programmée (format: "lundi 15 janvier 2025")
- `{{scheduled_time}}` - Heure programmée (format: "14:30")
- `{{verification_code}}` - Code unique de vérification

#### Pour annulation :
- `{{scheduled_date}}` - Date prévue
- `{{scheduled_time}}` - Heure prévue
- `{{cancellation_reason}}` - Raison de l'annulation

#### Pour report :
- `{{old_scheduled_date}}` - Ancienne date
- `{{old_scheduled_time}}` - Ancienne heure
- `{{new_scheduled_date}}` - Nouvelle date
- `{{new_scheduled_time}}` - Nouvelle heure
- `{{reschedule_reason}}` - Motif du report
- `{{verification_code}}` - Nouveau code de vérification

---

## 🔐 Codes de Vérification

### Caractéristiques
- **Format :** 5 caractères alphanumériques majuscules (ex: "A3B7C")
- **Unicité :** Garanti par la base de données
- **Génération :** Automatique lors de chaque décision de validation/report
- **Liaison :** Un code par décision (un report génère un nouveau code)

### Utilisation
- Le code est inclus dans le message WhatsApp
- Le code est visible par le service protocole
- Le code est vérifié lors du check-in

---

## 🔔 Système de Notifications

### Types de Notifications

#### 1. Notification à l'Assistant/Parsec
```
Type: decision_made
Titre: "Nouvelle décision VPM - Demande #XXX"
Message: "Le VPM a [validé/annulé/reporté] une demande d'audience. Un message est prêt à être révisé et envoyé."
```

#### 2. Notification au Service Protocole
```
Type: decision_made
Titre: "Nouvelle audience confirmée - Code: XXXXX"
Message: "Une audience a été confirmée pour [date] à [heure]. Code de vérification: XXXXX"
```

#### 3. Notification Message Envoyé
```
Type: message_sent
Titre: "Message envoyé au demandeur"
Message: "Le message a été envoyé via WhatsApp à [nom du demandeur]"
```

---

## 📱 Intégration WhatsApp

### Fonctionnement
1. Le système génère le message avec toutes les variables remplacées
2. L'assistant/parsec clique sur "Ouvrir WhatsApp"
3. Le système construit l'URL WhatsApp :
   ```
   https://wa.me/[numéro_sans_espaces]?text=[message_url_encodé]
   ```
4. WhatsApp s'ouvre avec le message pré-rempli
5. L'assistant/parsec envoie manuellement

### Format du Numéro
- Le numéro WhatsApp est collecté lors de la soumission
- Format attendu : +243XXXXXXXXX ou 243XXXXXXXXX
- Le système nettoie le numéro avant de construire l'URL

---

## 🗄️ Structure de Base de Données

### Tables Principales

#### `audience_decisions`
Stocke toutes les décisions du VPM
- `decision_type`: validated, cancelled, rescheduled
- `decided_by`: ID du VPM
- `new_scheduled_date/time`: Pour les reports

#### `audience_messages`
Stocke les messages générés
- `message_content`: Message généré automatiquement
- `message_content_final`: Message après révision
- `verification_code`: Code unique
- `status`: generated, reviewed, sent, failed

#### `audience_notifications`
Stocke les notifications internes
- `recipient_id`: Destinataire
- `notification_type`: decision_made, message_ready, message_sent
- `is_read`: Lu ou non

#### `message_templates`
Stocke les templates de messages
- `template_type`: validation, cancellation, reschedule
- `content`: Template avec variables {{variable}}
- `is_default`: Template par défaut

---

## 🔍 Recherche et Filtrage

### Pour les Pièces d'Identité
Les rôles autorisés peuvent :
- Rechercher par numéro de document
- Rechercher par nom
- Filtrer par type de document
- Filtrer par date de scan
- Filtrer par statut de vérification

### Pour les Audiences
- Filtrer par statut
- Filtrer par date
- Filtrer par service
- Rechercher par nom du demandeur
- Rechercher par code de vérification

---

## 🛡️ Sécurité et Traçabilité

### Traçabilité Complète
- Toutes les décisions sont enregistrées avec timestamp et auteur
- Tous les messages sont enregistrés avec leur version originale et finale
- Toutes les notifications sont tracées
- Historique complet des changements de statut

### Sécurité
- RLS (Row Level Security) sur toutes les tables
- Accès basé sur les rôles
- Codes de vérification uniques et non prédictibles
- Logs d'audit pour les actions sensibles

---

## 📈 Flux de Données

```
Grand Public
    ↓
[Demande d'Audience]
    ↓
VPM Dashboard
    ↓
[Décision VPM]
    ↓
┌───────────┬───────────┬───────────┐
│           │           │           │
Assistant  Protocole  Système
/Parsec                (Génération)
    ↓           ↓           ↓
[Message]  [Notification] [Code]
    ↓
[WhatsApp]
    ↓
[Envoi Manuel]
    ↓
[Check-in Protocole]
```

---

**Date de création :** 2025-01-XX  
**Version :** 1.0  
**Auteur :** Système TriGest-VPM

