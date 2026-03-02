# 📱 Workflow : Révision et Envoi des Messages WhatsApp

## 🎯 Objectif
Permettre à l'assistant VPM de réviser et envoyer les messages WhatsApp générés automatiquement après chaque décision du VPM.

---

## 🔄 Workflow Complet

### Étape 1 : Décision du VPM
1. Le VPM prend une décision sur une demande d'audience :
   - **Valider** : Programme une date/heure et génère un code de vérification
   - **Annuler** : Refuse la demande avec une raison
   - **Reporter** : Reprogramme à une nouvelle date/heure

2. Le système génère automatiquement :
   - Un message WhatsApp avec un template pré-rempli
   - Un code de vérification unique (pour validation/report)
   - Une notification pour l'assistant VPM

### Étape 2 : Révision par l'Assistant VPM
1. L'assistant VPM accède à **"Messages WhatsApp"** dans le menu
2. Il voit la liste des **"Messages en attente"** :
   - Messages avec statut `generated` (nouveaux, non révisés)
   - Messages avec statut `reviewed` (révisés mais non envoyés)

3. Pour chaque message, l'assistant voit :
   - **Destinataire** : Nom et titre du demandeur
   - **Service** : Service concerné
   - **Type** : Validation, Annulation, ou Report
   - **Code de vérification** : Code unique pour la validation
   - **Statut** : Généré ou Révisé

### Étape 3 : Révision du Message
1. L'assistant clique sur un message dans la liste
2. Le message s'affiche dans l'éditeur à droite avec :
   - **Destinataire** : Nom complet
   - **WhatsApp** : Numéro WhatsApp du demandeur
   - **Code de vérification** : Code unique
   - **Contenu du message** : Texte généré automatiquement (éditable)

3. L'assistant peut :
   - **Modifier le texte** : Ajuster le message si nécessaire
   - **Sauvegarder** : Enregistrer les modifications (statut passe à `reviewed`)

### Étape 4 : Envoi via WhatsApp
1. Après révision, l'assistant clique sur **"Ouvrir WhatsApp"**
2. WhatsApp Web/App s'ouvre avec :
   - Le numéro du demandeur pré-rempli
   - Le message final dans le presse-papier (à coller)
3. L'assistant :
   - Colle le message dans WhatsApp
   - Envoie le message au demandeur
   - Revient à l'application et clique sur **"Marquer comme envoyé"**

### Étape 5 : Confirmation
- Le statut du message passe à `sent`
- Le message disparaît de la liste "Messages en attente"
- Le demandeur a reçu le message avec toutes les informations nécessaires

---

## 📋 États des Messages

| État | Description | Action possible |
|------|-------------|-----------------|
| `generated` | Message généré automatiquement, non révisé | Réviser, Modifier |
| `reviewed` | Message révisé et sauvegardé | Ouvrir WhatsApp, Marquer comme envoyé |
| `sent` | Message envoyé au demandeur | Aucune (disparaît de la liste) |

---

## 💡 Exemple de Message Généré

### Validation
```
Bonjour Mr Jean Dupont,

Votre demande d'audience a été validée. Vous êtes attendu(e) au bureau du Cabinet VPM le mardi 16 décembre 2025 à 11:00:00.

Code de vérification: YJKMZ

Cordialement,
Cabinet VPM
```

### Annulation
```
Bonjour Mr Jean Dupont,

Votre demande d'audience a été annulée pour la raison suivante : Agenda surchargé.

Nous vous recontacterons prochainement pour reprogrammer.

Cordialement,
Cabinet VPM
```

### Report
```
Bonjour Mr Jean Dupont,

Votre audience initialement prévue a été reportée au vendredi 20 décembre 2025 à 14:00:00.

Nouveau code de vérification: ABC12

Cordialement,
Cabinet VPM
```

---

## ⚠️ Points Importants

1. **L'assistant ne crée pas de messages** : Les messages sont générés automatiquement par le système
2. **L'assistant peut modifier** : Il peut ajuster le texte avant envoi
3. **Code de vérification** : Unique pour chaque audience validée/reportée
4. **WhatsApp** : L'envoi se fait manuellement via WhatsApp (le système ouvre juste l'application)
5. **Traçabilité** : Tous les messages sont enregistrés dans la base de données

---

## 🔐 Permissions

- **Assistant VPM** : Peut voir, modifier et marquer comme envoyé
- **VPM** : Ne peut pas voir les messages (seulement prendre des décisions)
- **Protocole** : Peut voir les codes de vérification mais pas modifier les messages

