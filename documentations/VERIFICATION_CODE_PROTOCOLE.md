# 🔐 Vérification du Code par le Protocole

## 📋 Vue d'Ensemble

Même si un visiteur apparaît automatiquement dans la liste (créé depuis une audience validée), **le protocole 1 (Réception Centrale) doit obligatoirement vérifier le code reçu par WhatsApp** avant de pouvoir enregistrer l'arrivée du visiteur.

---

## 🎯 Workflow de Vérification

### Étape 1 : Visiteur dans la Liste

Quand une audience est validée et le message WhatsApp envoyé :
- ✅ Un visiteur est créé automatiquement
- ✅ Le visiteur apparaît dans la liste avec le statut "Attendu"
- ✅ Le code de vérification est affiché pour référence

### Étape 2 : Vérification Obligatoire

Quand le protocole ouvre le formulaire pour un visiteur créé depuis une audience :

1. **Zone de vérification affichée** (fond jaune)
   - Message : "Vérification du code requise"
   - Code attendu affiché pour référence
   - Champ de saisie du code (5 caractères)
   - Bouton "Vérifier"

2. **Formulaire désactivé** (grisé)
   - Les champs d'heure d'arrivée/départ sont désactivés
   - Le bouton "Enregistrer" est désactivé
   - Impossible de soumettre sans vérification

3. **Vérification du code**
   - Le protocole saisit le code reçu par le visiteur
   - Le système vérifie que le code correspond à l'audience
   - Si le code est valide : ✅ Formulaire activé
   - Si le code est invalide : ❌ Message d'erreur

### Étape 3 : Enregistrement

Une fois le code vérifié :
- ✅ Zone verte "Code vérifié" affichée
- ✅ Formulaire activé
- ✅ Le protocole peut remplir :
  - Heure d'arrivée
  - Heure de départ
  - Notes du protocole
  - Statut

---

## 🔒 Sécurité

### Pourquoi cette vérification est obligatoire ?

1. **Sécurité** : Empêche l'enregistrement de visiteurs non autorisés
2. **Traçabilité** : Confirme que le visiteur a bien reçu le code WhatsApp
3. **Validation** : Vérifie que le visiteur présent correspond bien à l'audience programmée
4. **Conformité** : Respecte le processus de vérification établi

### Vérifications Effectuées

Le système vérifie :
- ✅ Le code existe dans la base de données
- ✅ Le code correspond à une audience confirmée
- ✅ Le code correspond bien à ce visiteur spécifique
- ✅ L'audience est bien pour aujourd'hui (ou la date programmée)

---

## 🎨 Interface Utilisateur

### Zone de Vérification (Non vérifié)

```
┌─────────────────────────────────────────┐
│ 🔑 Vérification du code requise         │
│                                          │
│ Vous devez vérifier le code de          │
│ vérification reçu par WhatsApp avant    │
│ de pouvoir enregistrer l'arrivée.       │
│                                          │
│ Code attendu : A3B7C                     │
│                                          │
│ [Entrez le code] [Vérifier]             │
└─────────────────────────────────────────┘
```

### Zone de Confirmation (Code vérifié)

```
┌─────────────────────────────────────────┐
│ ✅ Code vérifié                          │
│                                          │
│ Vous pouvez maintenant enregistrer les  │
│ informations du visiteur                │
└─────────────────────────────────────────┘
```

### Formulaire Désactivé

Quand le code n'est pas vérifié :
- Opacité réduite (50%)
- Curseur "not-allowed"
- Tous les champs désactivés
- Bouton "Enregistrer" désactivé

---

## 📱 Cas d'Usage

### Cas 1 : Visiteur avec Code Valide

1. Protocole ouvre le formulaire
2. Zone de vérification affichée
3. Visiteur présente le code reçu par WhatsApp
4. Protocole saisit le code : `A3B7C`
5. Clic sur "Vérifier"
6. ✅ Code vérifié → Formulaire activé
7. Protocole remplit les informations
8. Enregistrement réussi

### Cas 2 : Code Invalide

1. Protocole ouvre le formulaire
2. Zone de vérification affichée
3. Protocole saisit un code incorrect : `XXXXX`
4. Clic sur "Vérifier"
5. ❌ Erreur : "Code invalide"
6. Formulaire reste désactivé
7. Protocole demande le code au visiteur

### Cas 3 : Visiteur Déjà Vérifié

Si le visiteur a déjà été vérifié précédemment :
- ✅ Zone de vérification non affichée
- ✅ Formulaire directement activé
- ✅ Le protocole peut modifier les informations

---

## 🔧 Implémentation Technique

### Composant : `VisitorProtocolForm.js`

**États :**
- `verificationCode` : Code saisi par le protocole
- `codeVerified` : Boolean indiquant si le code est vérifié
- `verifyingCode` : Boolean pour l'état de chargement
- `verificationError` : Message d'erreur éventuel
- `verifiedAudience` : Données de l'audience vérifiée

**Fonctions :**
- `handleVerifyCode()` : Vérifie le code via l'API
- `handleSubmit()` : Vérifie que le code est validé avant soumission

**Validation :**
```javascript
// Le formulaire est désactivé si :
!codeVerified && visitor.audience_request_id

// Le bouton est désactivé si :
loading || (visitor.audience_request_id && !codeVerified)
```

### API : `verifyAudienceByCode()`

Vérifie le code via l'endpoint `/api/audiences/verify-code` :
- Valide le format (5 caractères)
- Recherche l'audience correspondante
- Vérifie le statut (confirmed ou checked_in)
- Retourne les données de l'audience si valide

---

## ✅ Checklist de Vérification

Avant d'enregistrer l'arrivée, le protocole doit :

- [ ] Voir le visiteur dans la liste
- [ ] Ouvrir le formulaire protocole
- [ ] Voir la zone de vérification du code
- [ ] Demander le code au visiteur
- [ ] Saisir le code reçu
- [ ] Cliquer sur "Vérifier"
- [ ] Voir la confirmation "Code vérifié"
- [ ] Remplir l'heure d'arrivée
- [ ] (Optionnel) Remplir l'heure de départ
- [ ] (Optionnel) Ajouter des notes
- [ ] Cliquer sur "Enregistrer"

---

## 🚨 Gestion des Erreurs

### Code Invalide

**Message :** "Code invalide. Aucune audience trouvée avec ce code."

**Actions :**
- Vérifier que le code est correct (5 caractères)
- Demander au visiteur de vérifier son message WhatsApp
- Vérifier que l'audience est bien confirmée

### Code Ne Correspond Pas

**Message :** "Ce code ne correspond pas à ce visiteur"

**Actions :**
- Vérifier que le visiteur est bien la bonne personne
- Vérifier que le code correspond à l'audience de ce visiteur

### Audience Non Confirmée

**Message :** "Cette audience est en statut 'pending' et ne peut pas être vérifiée."

**Actions :**
- L'audience doit d'abord être validée par le chef
- Contacter l'administration si nécessaire

---

## 📝 Notes Importantes

1. **Unicité** : Un code ne peut être utilisé qu'une fois par audience
2. **Temporalité** : Le code est valide uniquement pour la date programmée
3. **Sécurité** : Le code est stocké en majuscules pour éviter les erreurs de casse
4. **Traçabilité** : Toutes les vérifications sont enregistrées dans les logs

---

## 🔄 Workflow Complet

```
1. Audience validée → Message WhatsApp envoyé
   ↓
2. Visiteur créé automatiquement → Apparaît dans la liste
   ↓
3. Visiteur arrive → Protocole ouvre le formulaire
   ↓
4. Zone de vérification affichée → Formulaire désactivé
   ↓
5. Visiteur présente le code → Protocole saisit le code
   ↓
6. Code vérifié → Formulaire activé
   ↓
7. Protocole remplit les informations → Enregistrement
   ↓
8. Visiteur validé à la réception → Prêt pour protocole 2
```

---

## 🎓 Formation du Protocole

### Points Clés à Expliquer

1. **Toujours vérifier le code** même si le visiteur est dans la liste
2. **Demander le code au visiteur** (ne pas utiliser le code affiché)
3. **Vérifier l'identité** du visiteur correspond au nom dans la liste
4. **En cas d'erreur**, demander au visiteur de vérifier son message WhatsApp
5. **Ne pas contourner** la vérification (sécurité)

### Support

En cas de problème :
- Vérifier la connexion internet
- Vérifier que l'audience est bien confirmée
- Contacter l'administration si le code ne fonctionne pas

