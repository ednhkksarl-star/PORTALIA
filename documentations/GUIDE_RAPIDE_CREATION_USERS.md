# 🚀 Guide Rapide : Créer des Nouveaux Utilisateurs

## ✅ Réponses directes à vos questions

### Q1 : Si je crée des users comme "Conseiller Financier", ils seront créés dans Supabase ?
**✅ OUI !** Automatiquement dans :
- `auth.users` (authentification)
- `profiles` (profil avec rôle et service)

### Q2 : Ces users seront visibles au public pour les audiences ?
**✅ OUI !** Dès que vous créez leur **Service**, il apparaît dans le formulaire public.

---

## 📋 Procédure complète en 3 étapes

### ✨ Étape 1 : Créer le Rôle (1 fois par type)

1. Connexion en tant qu'**Admin**
2. Menu **Administration** → **Rôles**
3. Cliquer **"Ajouter un rôle"**

**Exemple - Conseiller Financier :**
```
┌─────────────────────────────────────────────┐
│ Code : conseiller_financier                 │
│ Nom : Conseiller Financier                  │
│ Description : Gère les aspects financiers   │
│ Permissions :                               │
│  ☑ Voir audiences                           │
│  ☑ Gérer audiences                          │
│  ☑ Voir visiteurs                           │
│  ☑ Exporter données                         │
│ Actif : ☑ Oui                               │
└─────────────────────────────────────────────┘
```

4. **Enregistrer** ✅

---

### 🏢 Étape 2 : Créer le Service

1. Menu **Administration** → **Services**
2. Cliquer **"Ajouter un service"**

**Exemple - Service du Conseiller Financier :**
```
┌─────────────────────────────────────────────┐
│ Nom : Conseiller Financier du VPM          │
│ Type : Service                              │
│ Parent : Cabinet VPM (optionnel)           │
└─────────────────────────────────────────────┘
```

3. **Enregistrer** ✅

**✨ Résultat immédiat :**
Le service apparaît dans le formulaire public `/public` !

---

### 👤 Étape 3 : Créer l'Utilisateur

1. Menu **Administration** → **Utilisateurs**
2. Cliquer **"Créer un utilisateur"**

**Exemple - Jean Dupont, Conseiller Financier :**
```
┌─────────────────────────────────────────────┐
│ Email : jean.dupont@misdac.gouv.cd          │
│ Nom complet : Jean Dupont                   │
│ Rôle : Conseiller Financier ▼              │
│ Service : Conseiller Financier du VPM ▼    │
│ Mot de passe : [laisser vide = auto]       │
└─────────────────────────────────────────────┘
```

3. **Enregistrer** ✅

**✨ Résultat :**
- Compte créé dans Supabase ✅
- Email de confirmation envoyé (si configuré) ✅
- Mot de passe généré automatiquement ✅

---

## 🌐 Vérification : Visibilité au public

### Test 1 : Voir le service dans le formulaire public

1. Ouvrir un navigateur en **navigation privée**
2. Aller sur : `https://votre-domaine.com/public`
3. Regarder la liste déroulante **"Service désiré"**

**Vous devriez voir :**
```
┌─────────────────────────────────────────────┐
│ Service désiré : ▼                          │
│  • VPM                                      │
│  • Cabinet VPM                              │
│  • Conseiller Financier du VPM ← NOUVEAU ! │
└─────────────────────────────────────────────┘
```

### Test 2 : Faire une demande d'audience

1. Remplir le formulaire avec le service "Conseiller Financier du VPM"
2. Soumettre

### Test 3 : Se connecter en tant que Conseiller

1. Se connecter avec : `jean.dupont@misdac.gouv.cd`
2. Vérifier que la demande d'audience apparaît dans **"Audiences"**

**✅ Si tout apparaît, c'est réussi !**

---

## 📊 Exemples pratiques

### Exemple 1 : Conseiller Stratégique de Sécurité

#### Rôle
```
Code : conseiller_securite
Nom : Conseiller Stratégique de Sécurité
Permissions : audiences, visiteurs, historique, export
```

#### Service
```
Nom : Conseiller Stratégique de Sécurité
Type : Service
Parent : Cabinet VPM
```

#### Utilisateur
```
Email : marie.tshimanga@misdac.gouv.cd
Nom : Colonel Marie Tshimanga
Rôle : Conseiller Stratégique de Sécurité
Service : Conseiller Stratégique de Sécurité
```

---

### Exemple 2 : Conseiller Juridique

#### Rôle
```
Code : conseiller_juridique
Nom : Conseiller Juridique
Permissions : audiences, visiteurs, export
```

#### Service
```
Nom : Conseiller Juridique du VPM
Type : Service
Parent : Cabinet VPM
```

#### Utilisateur
```
Email : joseph.kabila@misdac.gouv.cd
Nom : Dr. Joseph Kabila
Rôle : Conseiller Juridique
Service : Conseiller Juridique du VPM
```

---

### Exemple 3 : Directeur de la Communication

#### Rôle
```
Code : directeur_communication
Nom : Directeur de la Communication
Permissions : audiences, visiteurs, export, statistiques
```

#### Service
```
Nom : Direction de la Communication
Type : Service
Parent : VPM
```

#### Utilisateur
```
Email : communication@misdac.gouv.cd
Nom : Thérèse Mbuyi
Rôle : Directeur de la Communication
Service : Direction de la Communication
```

---

## 🔄 Flux complet visualisé

```
┌─────────────────────────────────────────────────────────────┐
│                    1. ADMIN CRÉE                            │
└─────────────────────────────────────────────────────────────┘
                            ↓
            ┌───────────────┴───────────────┐
            ↓                               ↓
    ┌──────────────┐               ┌──────────────┐
    │    RÔLE      │               │   SERVICE    │
    │ "Conseiller  │               │ "Conseiller  │
    │  Financier"  │               │  Financier"  │
    └──────────────┘               └──────────────┘
            │                               │
            └───────────────┬───────────────┘
                            ↓
                    ┌──────────────┐
                    │  UTILISATEUR │
                    │ "Jean Dupont"│
                    └──────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│         2. SUPABASE CRÉE AUTOMATIQUEMENT                    │
│   • auth.users (authentification)                           │
│   • profiles (profil avec rôle et service)                  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│         3. SERVICE VISIBLE AU PUBLIC                        │
│   Le formulaire /public affiche maintenant :                │
│   "Conseiller Financier du VPM"                             │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│         4. CITOYEN FAIT UNE DEMANDE                         │
│   Le public peut demander une audience avec                 │
│   "Conseiller Financier du VPM"                             │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│         5. JEAN DUPONT REÇOIT LA DEMANDE                    │
│   Jean se connecte et voit la demande dans                  │
│   son dashboard (onglet Audiences)                          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│         6. JEAN VALIDE/DÉCLINE                              │
│   Jean peut gérer la demande :                              │
│   • Valider et programmer                                   │
│   • Décliner avec raison                                    │
│   • Reprogrammer                                            │
└─────────────────────────────────────────────────────────────┘
```

---

## ⚙️ Configuration automatique

### Ce qui est automatique ✅

1. **Création dans Supabase** : Dès que vous créez l'utilisateur dans le dashboard
2. **Visibilité publique** : Dès que vous créez le service
3. **Filtrage des audiences** : L'utilisateur voit SEULEMENT ses audiences (RLS)
4. **Menu adaptatif** : Le menu s'adapte automatiquement selon le rôle
5. **Permissions** : Appliquées automatiquement selon le rôle

### Ce qui nécessite configuration ⚙️

1. **Envoi d'emails** : Configurer Supabase → Settings → Email Templates
2. **Notifications WhatsApp** : Configurer l'API WhatsApp (si applicable)
3. **Permissions personnalisées** : Modifier le rôle après création

---

## 🎯 Cas d'usage courants

### Cas 1 : Cabinet du VPM

**Services à créer :**
- ✅ Conseiller Financier du VPM
- ✅ Conseiller Juridique du VPM
- ✅ Conseiller Stratégique de Sécurité
- ✅ Conseiller en Communication
- ✅ Directeur de Cabinet
- ✅ Secrétaire Particulier

**Pour chaque service :**
1. Créer le rôle (ex: `conseiller_financier`)
2. Créer le service (ex: "Conseiller Financier du VPM")
3. Créer un ou plusieurs utilisateurs avec ce rôle

### Cas 2 : Directions Générales

**Services à créer :**
- ✅ Direction Générale de l'Administration
- ✅ Direction Générale de la Sécurité
- ✅ Direction Générale des Ressources Humaines

**Pour chaque direction :**
1. Créer le rôle (ex: `directeur_general`)
2. Créer le service parent (ex: "Direction Générale de l'Administration")
3. Créer des sous-services si nécessaire
4. Créer les utilisateurs (Directeur + agents)

---

## 🔒 Sécurité et permissions

### Qui voit quoi ?

| Utilisateur | Audiences | Services visibles |
|-------------|-----------|-------------------|
| **VPM** | Toutes | Tous |
| **Admin** | Toutes | Tous |
| **Conseiller Financier** | Siennes uniquement | Son service uniquement |
| **Protocole** | Toutes (lecture) | Tous (lecture) |

### RLS (Row Level Security)

Supabase filtre automatiquement les données selon l'utilisateur :

```sql
-- Un conseiller voit SEULEMENT ses audiences
WHERE service_id = (
  SELECT entity_id FROM profiles WHERE id = auth.uid()
)
```

**✅ Pas besoin de code supplémentaire !**

---

## 💡 Astuces

### 1. Noms cohérents

**Codes de rôles :**
- `conseiller_financier` ✅
- `conseillerFinancier` ❌

**Noms de services :**
- "Conseiller Financier du VPM" ✅
- "conseiller financier" ❌

### 2. Emails professionnels

- `jean.dupont@misdac.gouv.cd` ✅
- `jeandupont@gmail.com` ❌

### 3. Hiérarchie logique

```
VPM
 ├─ Cabinet VPM
 │   ├─ Conseiller Financier
 │   ├─ Conseiller Juridique
 │   └─ Directeur de Cabinet
 └─ Direction Générale
```

---

## ❓ FAQ Rapide

**Q : Combien d'utilisateurs puis-je créer ?**  
R : Illimité (plan Supabase gratuit : 50,000 users max)

**Q : Puis-je modifier un utilisateur après création ?**  
R : Oui, via Administration → Utilisateurs

**Q : Comment désactiver un service ?**  
R : Ajouter une colonne `is_active` (nécessite modification de la base)

**Q : Un utilisateur peut avoir plusieurs rôles ?**  
R : Non, un rôle par utilisateur (mais vous pouvez créer un rôle combiné)

**Q : Les services apparaissent-ils immédiatement ?**  
R : Oui, dès la création dans `entities`

---

## ✅ Checklist rapide

Avant de créer un nouvel utilisateur :

- [ ] Le rôle existe dans **Administration → Rôles**
- [ ] Le service existe dans **Administration → Services**
- [ ] Les permissions du rôle sont correctes
- [ ] L'email est professionnel (@misdac.gouv.cd)
- [ ] Le service a un nom clair et professionnel

Après création :

- [ ] Vérifier que le service apparaît dans `/public`
- [ ] Tester une demande d'audience pour ce service
- [ ] Se connecter avec le nouvel utilisateur
- [ ] Vérifier qu'il voit sa demande d'audience

---

## 🎉 Résumé en une phrase

**Créez le rôle, créez le service, créez l'utilisateur → Tout est automatique !**

---

Pour plus de détails, consultez :
📖 **`GESTION_UTILISATEURS_ROLES_SERVICES.md`**

*Dernière mise à jour : Décembre 2025*

