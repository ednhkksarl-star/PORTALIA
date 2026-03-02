# 📋 Workflows, Comportements et Onglets par Rôle - TriGest VPM

## 📌 Vue d'Ensemble

Ce document décrit en détail les workflows, comportements, visibilité des données et onglets disponibles pour chaque type d'utilisateur dans l'application TriGest VPM.

---

## 👥 RÔLES PRINCIPAUX

### 1. 🔴 ADMINISTRATEUR NATIONAL (`admin_national`)
**Emails spécifiques :** `admin@misdac.cd`, `vpm@misdac.cd`

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Toutes les audiences)
- ✅ **Visiteurs** (Tous les visiteurs)
- ✅ **Statistiques**
- ✅ **Export** (CSV, backup DB)
- ✅ **Rechercher**
- ✅ **Historique** (5 ans)
- ✅ **Agenda VPM** (si VPM Team)
- ✅ **Chat VPM** (si VPM Team)
- ✅ **Notifications**
- ✅ **Services** (CRUD)
- ✅ **Administration → Utilisateurs** (CRUD)
- ✅ **Administration → Rôles** (CRUD)
- ✅ **Administration → Types d'Entités** (CRUD)
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT TOUS les visiteurs (tous les hôtes, toutes les dates, historique complet)
- **Audiences :** VOIT TOUTES les audiences (tous les services, tous les statuts)
- **Statistiques :** Statistiques globales de toute l'application
- **Historique :** Accès complet à l'historique (5 ans)
- **Export :** Peut exporter toutes les données

#### 🔄 **Workflow :**
1. Peut gérer tous les utilisateurs (créer, modifier, supprimer)
2. Peut gérer tous les rôles
3. Peut gérer tous les services/entités
4. Peut voir toutes les statistiques
5. Peut prendre des décisions sur les audiences (si VPM)
6. Peut accéder à tous les modules

#### ⚙️ **Actions Autorisées :**
- CRUD complet sur utilisateurs, rôles, entités
- Validation/Refus/Report d'audiences (si VPM)
- Export de toutes les données
- Accès à l'historique complet

---

### 2. 🟠 ADMINISTRATEUR PROVINCIAL (`admin_provincial`)

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Toutes les audiences de sa province)
- ✅ **Visiteurs** (Tous les visiteurs de sa province)
- ✅ **Statistiques** (Province uniquement)
- ✅ **Export** (Données de la province)
- ✅ **Rechercher**
- ✅ **Historique** (Province uniquement)
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT TOUS les visiteurs de sa province
- **Audiences :** VOIT TOUTES les audiences de sa province
- **Statistiques :** Statistiques de la province uniquement
- **Historique :** Historique de la province

#### 🔄 **Workflow :**
1. Gestion des utilisateurs de sa province
2. Vue d'ensemble de la province
3. Export des données provinciales

---

### 3. 🟡 CHEF DE PROTOCOLE (`chef_protocole`)
**Email spécifique :** `protocole001@misdac.cd`

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Toutes les audiences)
- ✅ **Visiteurs** (Tous les visiteurs)
- ✅ **Statistiques**
- ✅ **Export**
- ✅ **Rechercher**
- ✅ **Historique** (5 ans)
- ✅ **Agenda VPM** (si VPM Team)
- ✅ **Chat VPM** (si VPM Team)
- ✅ **Notifications**
- ✅ **Administration → Utilisateurs** (CRUD protocoles uniquement)
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT TOUS les visiteurs (y compris autres protocoles)
- **Audiences :** VOIT TOUTES les audiences
- **Statistiques :** Statistiques globales
- **Historique :** Accès complet (5 ans)

#### 🔄 **Workflow :**
1. Gère les utilisateurs protocoles (créer, modifier, supprimer)
   - Peut créer/modifier uniquement les rôles : `protocole_orientation`, `reception_centrale`
2. Voit tous les visiteurs et audiences
3. Peut vérifier les codes d'audiences
4. Peut marquer check-in/check-out
5. Accès à l'historique complet

#### ⚙️ **Actions Autorisées :**
- CRUD sur utilisateurs protocoles (protocole_orientation, reception_centrale)
- Voir tous les visiteurs et audiences
- Vérifier les codes
- Check-in/Check-out
- Export des données

---

### 4. 🟢 RÉCEPTION CENTRALE (`reception_centrale`)
**Email spécifique :** `protocole00@misdac.cd`

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Toutes les audiences avec onglets : Liste, Agenda, Chat, Messages, Rappels)
- ✅ **Visiteurs** (Tous les visiteurs)
- ✅ **Statistiques**
- ✅ **Rechercher**
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT TOUS les visiteurs
- **Audiences :** VOIT TOUTES les demandes d'audiences
- **Statistiques :** Statistiques globales

#### 🔄 **Workflow :**
1. **Vérification des codes :** Vérifie les codes de 5 caractères envoyés via WhatsApp
2. **Check-in initial :** Marque l'heure d'arrivée des visiteurs
3. **Réception des demandes programmées :** Reçoit les demandeurs d'audiences déjà programmés convertis en visiteurs
4. **Aide aux nouveaux demandeurs :** Peut créer des demandes express pour les personnes présentes physiquement
   - Bouton "Demande Express" dans AudienceList
   - Ouvre le formulaire public pour créer rapidement une demande
5. **Création de visiteurs :** Peut créer des visiteurs manuellement si nécessaire

#### ⚙️ **Actions Autorisées :**
- Vérifier les codes de vérification
- Marquer l'heure d'arrivée (check-in)
- Créer des demandes express via modal
- Voir toutes les audiences et visiteurs
- Créer des visiteurs manuellement

---

### 5. 🔵 PROTOCOLE ORIENTATION (`protocole_orientation`)
**Email spécifique :** `protocole01@misdac.cd`

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Toutes les audiences validées à la réception)
- ✅ **Visiteurs** (Visiteurs validés à la réception)
- ✅ **Statistiques**
- ✅ **Rechercher**
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT TOUS les visiteurs (tous les protocoles)
- **Audiences :** VOIT TOUTES les audiences (tous les protocoles)
- **Statistiques :** Statistiques globales

#### 🔄 **Workflow :**
1. **Réception du visiteur :** Reçoit le visiteur après validation à la réception centrale
2. **Appel du hôte :** Appelle le hôte concerné (via téléphone fixe, pas dans l'app)
3. **Orientation :** Oriente le visiteur vers le bureau de l'hôte
4. **Marquer "en cours" :** Marque le statut du visiteur comme "in_progress"
5. **Marquer le départ :** Marque l'heure de départ (check-out)
6. **Notes :** Peut ajouter des notes sur l'orientation

#### ⚙️ **Actions Autorisées :**
- Voir tous les visiteurs et audiences
- Marquer "en cours" (bouton dans VisitorDetail)
- Orienter vers le bureau (bouton dans VisitorDetail)
- Marquer l'heure de départ
- Ajouter des notes d'orientation
- **Note :** Les appels téléphoniques se font via téléphone fixe (pas dans l'app)

---

### 6. 🟣 ASSISTANT VPM (`assistant_vpm`)
**Email spécifique :** `assvpm@misdac.cd`

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Toutes les audiences avec onglets : Liste, Agenda, Chat, Messages, Rappels)
- ✅ **Visiteurs** (Tous les visiteurs)
- ✅ **Statistiques**
- ✅ **Export**
- ✅ **Rechercher**
- ✅ **Historique**
- ✅ **Agenda VPM**
- ✅ **Messages VPM** (Révision et envoi WhatsApp)
- ✅ **Rappels VPM**
- ✅ **Chat VPM** (Échange avec VPM + messages contextuels)
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT TOUS les visiteurs
- **Audiences :** VOIT TOUTES les audiences
- **Statistiques :** Statistiques globales
- **Historique :** Accès complet

#### 🔄 **Workflow :**
1. **Réception des notifications :** Reçoit des notifications automatiques après chaque décision VPM
2. **Révision des messages :** Voit les messages générés automatiquement après décision VPM
3. **Ajustement des messages :** Peut modifier les messages avant envoi
4. **Envoi WhatsApp :** Ouvre WhatsApp avec message pré-rempli et marque comme envoyé
5. **Chat avec VPM :** Peut échanger avec le VPM via le chat
6. **Messages contextuels :** Voit les messages contextuels émis par l'assistant dans le chat VPM
7. **Gestion des rappels :** Peut créer et gérer les rappels pour le VPM
8. **Agenda :** Peut voir et gérer l'agenda du VPM

#### ⚙️ **Actions Autorisées :**
- Réviser et envoyer les messages WhatsApp générés automatiquement
- Modifier les messages avant envoi
- Marquer les messages comme envoyés
- Chat avec VPM
- Voir les messages contextuels dans le chat
- Gérer les rappels
- Voir l'agenda VPM
- Export des données

---

### 7. 🟤 VPM / VICE-PREMIER MINISTRE
**Emails spécifiques :** `vpm@misdac.cd`, `admin@misdac.cd` (si admin_national)

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Toutes les audiences avec onglets : Liste, Agenda, Chat, Messages)
- ✅ **Visiteurs** (Tous les visiteurs)
- ✅ **Statistiques**
- ✅ **Export**
- ✅ **Rechercher**
- ✅ **Historique**
- ✅ **Agenda VPM**
- ✅ **Chat VPM** (Échange avec Assistant + messages contextuels)
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT TOUS les visiteurs
- **Audiences :** VOIT TOUTES les audiences
- **Statistiques :** Statistiques globales
- **Historique :** Accès complet

#### 🔄 **Workflow :**
1. **Décision sur les audiences :** Prend des décisions sur les demandes d'audience
   - **Valider :** Programme une date/heure, génère un code de vérification
   - **Annuler :** Refuse avec une raison
   - **Reporter :** Reprogramme à une nouvelle date/heure
2. **Génération automatique :** Le système génère automatiquement :
   - Un message WhatsApp avec template pré-rempli
   - Un code de vérification unique (pour validation/report)
   - Une notification pour l'assistant VPM
3. **Chat avec Assistant :** Peut échanger avec l'assistant VPM
4. **Messages contextuels :** Voit les messages contextuels émis par l'assistant dans le chat
5. **Agenda :** Peut voir son agenda

#### ⚙️ **Actions Autorisées :**
- Valider/Annuler/Reporter des audiences
- Voir toutes les audiences et visiteurs
- Chat avec Assistant VPM
- Voir les messages contextuels
- Voir l'agenda
- Export des données
- **Interdit :** Rédiger/envoyer des messages directement (c'est l'assistant qui le fait)

---

### 8. ⚪ DIRCAB / DIRECTEUR DE CABINET / DIRECTEUR DE CABINET ADJOINT
**Rôle :** Contient "directeur" ou "dircab" dans le code  
**Exemples :** `directeur_cabinet`, `dircab`, `directeur_de_cabinet_adjoint`, `Directeur de Cabinet Adjoint`

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Audiences de son service avec onglets : Liste, Agenda, Chat, Messages, Rappels)
- ✅ **Visiteurs** (Visiteurs de son service)
- ✅ **Statistiques**
- ✅ **Rechercher**
- ✅ **Historique**
- ✅ **Agenda VPM** ✅ (Fait partie de la VPM Team)
- ✅ **Chat VPM** ✅ (Fait partie de la VPM Team)
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT uniquement les visiteurs adressés à lui (host_id = son id)
- **Audiences :** VOIT uniquement les audiences adressées à lui (host_id = son id)
- **Statistiques :** Statistiques de son service
- **Note :** Fait partie de la "VPM Team", donc a accès aux fonctionnalités VPM (Agenda, Chat)

#### 🔄 **Workflow :**
1. Reçoit les demandes d'audience pour son service
2. Peut valider/refuser les demandes
3. Voit les visiteurs qui lui sont adressés
4. **Accès VPM Team :** Peut accéder à l'agenda VPM et au chat VPM
5. Peut voir les messages contextuels dans le chat VPM
6. Peut gérer les rappels (si permissions)

#### ⚙️ **Actions Autorisées :**
- Valider/Refuser les demandes d'audience de son service
- Voir les visiteurs adressés à lui
- Accéder à l'agenda VPM
- Accéder au chat VPM
- Voir les messages contextuels
- Gérer les rappels (selon permissions)

---

### 9. ⚪ PARSEC / SECRÉTAIRE PARTICULIER
**Rôle :** Contient "parsec" ou "sec_particulier" dans le code

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Audiences de son service avec onglets : Liste, Agenda, Chat)
- ✅ **Visiteurs** (Visiteurs de son service)
- ✅ **Statistiques**
- ✅ **Rechercher**
- ✅ **Historique**
- ✅ **Agenda VPM** (si VPM Team)
- ✅ **Chat VPM** (si VPM Team)
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT uniquement les visiteurs adressés à lui
- **Audiences :** VOIT uniquement les audiences adressées à lui
- **Statistiques :** Statistiques de son service

#### 🔄 **Workflow :**
Similaire à DirCab, avec accès à l'agenda et au chat si VPM Team.

---

### 10. ⚪ CONSEILLER / CONSEILLER FINANCIER / CONSEILLER JURIDIQUE
**Rôle :** Contient "conseiller" dans le code

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Audiences de son service)
- ✅ **Visiteurs** (Visiteurs de son service)
- ✅ **Statistiques** (Son service)
- ✅ **Rechercher**
- ✅ **Historique**
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT uniquement les visiteurs adressés à lui (host_id = son id)
- **Audiences :** VOIT uniquement les audiences adressées à lui (host_id = son id)
- **Statistiques :** Statistiques de son service uniquement

#### 🔄 **Workflow :**
1. Reçoit les demandes d'audience pour son service
2. Peut valider/refuser les demandes
3. Voit uniquement les visiteurs qui lui sont adressés
4. Statistiques limitées à son service

---

### 11. ⚪ CHEF DE SERVICE (`chef_service`)

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Audiences de son service)
- ✅ **Visiteurs** (Visiteurs de son service)
- ✅ **Statistiques** (Son service)
- ✅ **Rechercher**
- ✅ **Historique**
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT les visiteurs de son service (service_concerné_id = son entity_id)
- **Audiences :** VOIT les audiences de son service (service_id = son entity_id)
- **Statistiques :** Statistiques de son service

#### 🔄 **Workflow :**
1. Gère les demandes d'audience pour son service
2. Voit les visiteurs de son service
3. Peut valider/refuser les demandes
4. Statistiques de son service

---

### 12. ⚪ AGENT D'ACCUEIL (`agent_accueil`)

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Audiences de son service)
- ✅ **Visiteurs** (Visiteurs de son service)
- ✅ **Statistiques** (Son service)
- ✅ **Rechercher**
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- **Visiteurs :** VOIT les visiteurs de son service
- **Audiences :** VOIT les audiences de son service
- **Statistiques :** Statistiques de son service

#### 🔄 **Workflow :**
1. Accueille les visiteurs
2. Peut marquer check-in/check-out
3. Voit les audiences de son service

---

### 13. ⚪ AUTRES RÔLES (Agent Courrier, Sécurité, DPO, Auditeur)

#### 📊 **Onglets/Menus Disponibles :**
- ✅ **Accueil** (Dashboard)
- ✅ **Audiences** (Selon permissions)
- ✅ **Visiteurs** (Selon permissions)
- ✅ **Statistiques** (Selon permissions)
- ✅ **Rechercher**
- ✅ **Notifications**
- ✅ **Profil**

#### 👁️ **Visibilité des Données :**
- Dépend des permissions spécifiques du rôle
- Généralement limité à leur service/entité

---

## 📱 ONGLETS SPÉCIFIQUES DANS AUDIENCES

### Onglets disponibles selon le rôle :

#### **VPM Team (VPM, Assistant VPM, DirCab, ParSec) :**
- **Liste** : Liste des audiences
- **Agenda** : Calendrier des audiences
- **Chat** : Chat VPM (échange + messages contextuels)
- **Messages** : Révision et envoi WhatsApp (Assistant uniquement)
- **Rappels** : Gestion des rappels (Assistant uniquement)

#### **Réception Centrale :**
- **Liste** : Liste des audiences
- **Agenda** : Calendrier
- **Chat** : Chat (si applicable)
- **Messages** : Messages (si applicable)
- **Rappels** : Rappels (si applicable)
- **Bouton "Demande Express"** : Créer rapidement une demande pour un demandeur présent

#### **Autres utilisateurs :**
- **Liste** : Liste des audiences (filtrée par host_id)

---

## 🔍 FILTRAGE DES DONNÉES

### Règle générale :
- **Admins Nationaux/Provinciaux :** VOIENT TOUT
- **Chef de Protocole :** VOIT TOUT
- **Réception Centrale :** VOIT TOUT
- **Protocole Orientation :** VOIT TOUT
- **Assistant VPM :** VOIT TOUT
- **VPM :** VOIT TOUT
- **Autres utilisateurs :** VOIENT UNIQUEMENT leurs données (host_id = leur id)

### Filtrage par host_id :
- Les visiteurs et audiences sont filtrés par `host_id` sauf pour :
  - Admins Nationaux
  - Admins Provinciaux
  - Chef de Protocole
  - Réception Centrale
  - Protocole Orientation
  - Assistant VPM
  - VPM

---

## 📊 PAGINATION

- **Search :** 6 items par page
- **Autres listes :** 5 items par page (History, VisitorList, AudienceList)

---

## 🔐 PERMISSIONS SPÉCIFIQUES

### Chef de Protocole :
- Peut CRUD uniquement les utilisateurs avec rôles :
  - `protocole_orientation`
  - `reception_centrale`

### Réception Centrale :
- Peut créer des demandes express via modal
- Peut vérifier les codes
- Peut marquer check-in

### Protocole Orientation :
- Peut marquer "en cours"
- Peut orienter vers le bureau
- Peut marquer le départ
- **Note :** Les appels téléphoniques se font via téléphone fixe (pas dans l'app)

### Assistant VPM :
- Peut réviser et envoyer les messages WhatsApp
- Peut voir les messages contextuels dans le chat
- Peut gérer les rappels
- Peut voir l'agenda VPM

### VPM :
- Peut valider/annuler/reporter des audiences
- **Interdit :** Rédiger/envoyer des messages directement

---

## 📝 NOTES IMPORTANTES

1. **Messages contextuels :** Les messages émis par l'assistant sont visibles dans le chat VPM avec un style distinct (fond bleu, bordure bleue)

2. **Codes de vérification :** Codes de 5 caractères alphanumériques majuscules envoyés via WhatsApp

3. **Workflow Protocole :**
   - Réception Centrale vérifie le code et marque l'arrivée
   - Protocole Orientation prend le relais, appelle le hôte, oriente le visiteur, marque le départ

4. **Historique :** Chef de Protocole et Admins ont accès à l'historique complet (5 ans)

5. **Export :** Admins, Chef de Protocole, Assistant VPM peuvent exporter les données

6. **Filtrage automatique :** Le filtrage par `host_id` est automatique pour tous les utilisateurs sauf ceux listés ci-dessus

