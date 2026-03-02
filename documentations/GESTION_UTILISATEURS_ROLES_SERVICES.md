# 👥 Gestion des Utilisateurs, Rôles et Services - TriGest

## 📚 Réponses à vos questions

### ❓ Questions posées

1. **Si je crée d'autres users dans le dashboard admin (Conseiller Financier, Conseiller Stratégique de Sécurité, etc.), est-ce que ces nouveaux users seront directement créés dans Supabase ?**
   
   ✅ **Réponse : OUI**, ils seront créés dans Supabase de deux façons :
   - Dans `auth.users` (système d'authentification)
   - Dans `profiles` (profil avec rôle, nom, entité)

2. **Est-ce que ces nouveaux users seront visibles à l'espace public pour qu'on fasse aussi des audiences ?**
   
   ✅ **Réponse : OUI**, MAIS il faut les lier à un **Service (entité)** pour qu'ils apparaissent dans le formulaire public de demande d'audience.

---

## 🏗️ Architecture du système

### 1. Les 3 composants clés

```
┌─────────────────┐
│   UTILISATEUR   │  → Personne qui se connecte au système
│   (User/Profil) │     (email, mot de passe, nom, rôle)
└────────┬────────┘
         │ 
         │ est assigné à
         ↓
┌─────────────────┐
│     RÔLE        │  → Définit les permissions et accès
│ (Role/Fonction) │     (admin, assistant_vpm, protocole, etc.)
└────────┬────────┘
         │
         │ travaille dans
         ↓
┌─────────────────┐
│    SERVICE      │  → Département/Bureau visible au public
│   (Entité)      │     (VPM, Cabinet VPM, Conseiller Financier, etc.)
└─────────────────┘
```

### 2. Exemple concret

```
┌─────────────────────────────────────────────────────┐
│ Utilisateur: jean.dupont@misdac.gouv.cd            │
│ Nom: Jean Dupont                                    │
│ Rôle: conseiller_financier                         │
│ Service: Conseiller Financier du VPM               │
└─────────────────────────────────────────────────────┘
              ↓
Le public peut maintenant demander une audience avec :
"Conseiller Financier du VPM"
```

---

## 📊 Tables de la base de données

### Table `auth.users` (Supabase Auth)
```sql
- id (UUID)
- email
- encrypted_password
- email_confirmed_at
- ...
```
→ Gère l'authentification

### Table `profiles`
```sql
- id (UUID) → Lié à auth.users
- email
- full_name
- role → Code du rôle (ex: 'conseiller_financier')
- entity_id → Lié à une entité/service
- created_at
- updated_at
```
→ Profil de l'utilisateur avec permissions

### Table `roles`
```sql
- id (UUID)
- code → 'admin_national', 'assistant_vpm', 'conseiller_financier', etc.
- name → 'Administrateur National', 'Assistant VPM', 'Conseiller Financier'
- permissions → JSON des permissions
- is_active
```
→ Liste des rôles disponibles

### Table `entities` (Services)
```sql
- id (UUID)
- name → 'VPM', 'Cabinet VPM', 'Conseiller Financier'
- type → 'service' (ou 'national', 'province', 'commune')
- parent_id → ID du parent (optionnel)
- entity_type_id
```
→ Liste des services visibles au public

### Table `audience_requests`
```sql
- id (UUID)
- requester_name → Nom du demandeur
- service_id → ID du service demandé
- service_name → Nom du service
- status → 'pending', 'confirmed', 'declined'
- host_id → ID de l'utilisateur qui gère la demande
- ...
```
→ Demandes d'audience du public

---

## 🎯 Comment créer de nouveaux utilisateurs

### Méthode 1 : Via le Dashboard Admin (Recommandé)

#### Étape 1 : Créer le **Rôle** (si besoin)

1. Se connecter en tant qu'**Administrateur**
2. Aller dans **Administration** → **Rôles**
3. Cliquer sur **"Ajouter un rôle"**
4. Remplir :
   ```
   Code: conseiller_financier
   Nom: Conseiller Financier
   Description: Conseiller financier du VPM
   Permissions: [sélectionner ce qu'il peut faire]
   Actif: Oui
   ```
5. **Enregistrer**

#### Étape 2 : Créer le **Service** (Entité)

1. Aller dans **Administration** → **Services**
2. Cliquer sur **"Ajouter un service"**
3. Remplir :
   ```
   Nom: Conseiller Financier du VPM
   Type: Service
   Parent: [VPM ou Cabinet VPM si applicable]
   ```
4. **Enregistrer**

#### Étape 3 : Créer l'**Utilisateur**

1. Aller dans **Administration** → **Utilisateurs**
2. Cliquer sur **"Créer un utilisateur"**
3. Remplir :
   ```
   Email: jean.dupont@misdac.gouv.cd
   Nom complet: Jean Dupont
   Rôle: Conseiller Financier [sélectionner dans la liste]
   Service: Conseiller Financier du VPM [sélectionner dans la liste]
   Mot de passe: [laisser vide pour génération automatique]
   ```
4. **Enregistrer**

✅ **Résultat :**
- L'utilisateur est créé dans Supabase Auth
- Son profil est créé dans la table `profiles`
- Il est lié au service "Conseiller Financier du VPM"
- Il reçoit ses identifiants par email (si configuré)

---

## 🌐 Visibilité dans le formulaire public

### Comment un service apparaît-il au public ?

Le formulaire public (`/public`) récupère **tous les services** de la table `entities` avec `type = 'service'`.

#### Code du formulaire public
```javascript
// frontend/src/components/Audiences/PublicAudienceForm.js

const fetchServices = async () => {
  const response = await axios.get(`${baseUrl}/api/entities/services`);
  // Récupère tous les services actifs
  setServices(response.data.data);
};
```

#### API qui retourne les services
```javascript
// backend/api/entities/services.js

// Récupère toutes les entités de type 'service'
const { data } = await supabase
  .from('entities')
  .select('*')
  .eq('type', 'service')
  .order('name');
```

### ✅ Donc automatiquement :

1. Vous créez un service "Conseiller Financier du VPM"
2. Il apparaît **immédiatement** dans le formulaire public
3. Le public peut demander une audience avec ce service
4. L'utilisateur lié à ce service reçoit la demande

---

## 📝 Exemples de nouveaux rôles/services

### Exemple 1 : Conseiller Financier

#### 1. Créer le rôle
```
Code: conseiller_financier
Nom: Conseiller Financier
Permissions:
  - Voir les audiences qui le concernent
  - Valider/décliner les audiences
  - Voir les visiteurs
  - Exporter ses données
```

#### 2. Créer le service
```
Nom: Conseiller Financier du VPM
Type: Service
Parent: Cabinet VPM (ou VPM)
```

#### 3. Créer l'utilisateur
```
Email: conseiller.financier@misdac.gouv.cd
Nom: Dr. Jean Kabongo
Rôle: Conseiller Financier
Service: Conseiller Financier du VPM
```

### Exemple 2 : Conseiller Stratégique de Sécurité

#### 1. Créer le rôle
```
Code: conseiller_securite
Nom: Conseiller Stratégique de Sécurité
Permissions:
  - Voir les audiences qui le concernent
  - Valider/décliner les audiences
  - Voir l'historique
  - Accès aux statistiques
```

#### 2. Créer le service
```
Nom: Conseiller Stratégique de Sécurité
Type: Service
Parent: Cabinet VPM
```

#### 3. Créer l'utilisateur
```
Email: conseiller.securite@misdac.gouv.cd
Nom: Colonel Marie Tshimanga
Rôle: Conseiller Stratégique de Sécurité
Service: Conseiller Stratégique de Sécurité
```

---

## 🔄 Flux complet : De la création à la demande d'audience

```
1. ADMIN crée le rôle "Conseiller Financier"
   ↓
2. ADMIN crée le service "Conseiller Financier du VPM"
   ↓
3. ADMIN crée l'utilisateur "Jean Dupont" avec ce rôle et service
   ↓
4. L'utilisateur est créé dans Supabase Auth + profiles
   ↓
5. Le service apparaît automatiquement dans /public
   ↓
6. Un CITOYEN va sur /public et voit :
   [Formulaire de demande d'audience]
   Service désiré: [▼]
     - VPM
     - Cabinet VPM
     - Conseiller Financier du VPM ← NOUVEAU !
     - Conseiller Stratégique de Sécurité ← NOUVEAU !
   ↓
7. Le citoyen sélectionne "Conseiller Financier du VPM"
   ↓
8. La demande est créée dans audience_requests avec:
   - service_id → ID du service
   - service_name → "Conseiller Financier du VPM"
   ↓
9. Jean Dupont (Conseiller Financier) se connecte
   ↓
10. Il voit la demande dans son dashboard (onglet Audiences)
    ↓
11. Il peut valider/décliner/reprogrammer l'audience
```

---

## 🎨 Personnalisation de l'interface

### Redirection selon le rôle

Dans `frontend/src/hooks/useRoleRedirect.js`, vous pouvez ajouter :

```javascript
export const getDefaultSectionForRole = (roleCode) => {
  if (!roleCode) return 'dashboard';

  const role = roleCode.toLowerCase();

  // VPM ou Administrateur → Dashboard
  if (role.includes('admin') || role.includes('vpm')) {
    return 'dashboard';
  }

  // Conseillers → Audiences
  if (
    role.includes('conseiller') ||
    role.includes('assistant')
  ) {
    return 'audiences';
  }

  // Protocole → Visiteurs
  if (role.includes('protocole')) {
    return 'visiteurs';
  }

  return 'dashboard';
};
```

### Menu dynamique

Le menu s'adapte automatiquement selon les permissions dans `ResponsiveSidebar.js`.

Pour que les conseillers voient les bonnes sections, assurez-vous que leurs permissions incluent :
- `audiences` : Voir et gérer leurs audiences
- `visiteurs` : Voir les visiteurs qui viennent
- `export` : Exporter leurs données

---

## 📋 Checklist pour ajouter un nouveau type d'utilisateur

- [ ] **Créer le rôle** dans Administration → Rôles
  - Code unique (ex: `conseiller_juridique`)
  - Nom lisible (ex: "Conseiller Juridique")
  - Permissions adaptées

- [ ] **Créer le service** dans Administration → Services
  - Nom du service (ex: "Conseiller Juridique du VPM")
  - Type = "Service"
  - Parent si nécessaire

- [ ] **Créer l'utilisateur** dans Administration → Utilisateurs
  - Email professionnel
  - Nom complet
  - Rôle créé précédemment
  - Service créé précédemment

- [ ] **Vérifier la visibilité publique**
  - Aller sur `/public`
  - Vérifier que le service apparaît dans la liste

- [ ] **Tester le flux complet**
  - Faire une demande d'audience pour ce service
  - Se connecter avec l'utilisateur
  - Vérifier qu'il voit la demande
  - Valider/décliner la demande

---

## 🔐 Permissions et RLS (Row Level Security)

### RLS Supabase

Les demandes d'audience sont filtrées automatiquement selon l'utilisateur connecté :

```sql
-- Politique RLS pour audience_requests
CREATE POLICY "Users can view audiences for their service"
  ON audience_requests FOR SELECT
  USING (
    -- L'utilisateur voit les audiences de son service
    service_id IN (
      SELECT entity_id FROM profiles WHERE id = auth.uid()
    )
    OR
    -- Les admins et VPM voient tout
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin_national', 'admin_provincial', 'vpm')
    )
  );
```

### Donc automatiquement :

- **Jean Dupont (Conseiller Financier)** voit UNIQUEMENT les audiences pour "Conseiller Financier du VPM"
- **Colonel Tshimanga (Conseiller Sécurité)** voit UNIQUEMENT les audiences pour "Conseiller Stratégique de Sécurité"
- **VPM et Admins** voient TOUTES les audiences

---

## 💡 Conseils et bonnes pratiques

### 1. Nommage cohérent

**Codes de rôles** (dans la base de données) :
- Utiliser le snake_case
- Être explicite
- Exemples : `conseiller_financier`, `conseiller_juridique`, `conseiller_securite`

**Noms de services** (visibles au public) :
- Utiliser des majuscules et être formel
- Exemples : "Conseiller Financier du VPM", "Conseiller Juridique du VPM"

### 2. Hiérarchie des services

Vous pouvez créer une hiérarchie :

```
VPM (parent)
 ├─ Cabinet VPM (enfant de VPM)
 │   ├─ Conseiller Financier (enfant de Cabinet VPM)
 │   ├─ Conseiller Juridique
 │   └─ Conseiller Stratégique
 └─ Direction Générale (enfant de VPM)
     ├─ Service A
     └─ Service B
```

### 3. Permissions recommandées

| Rôle | Audiences | Visiteurs | Agenda | Export | Admin |
|------|-----------|-----------|--------|--------|-------|
| **VPM** | ✅ Toutes | ✅ Tous | ✅ Oui | ✅ Oui | ✅ Oui |
| **Assistant VPM** | ✅ Toutes | ✅ Tous | ✅ Oui | ✅ Oui | ❌ Non |
| **Conseiller** | ✅ Siennes uniquement | ✅ Siens uniquement | ❌ Non | ✅ Siennes | ❌ Non |
| **Protocole** | ✅ Voir toutes | ✅ Tous | ❌ Non | ✅ Visiteurs | ❌ Non |

### 4. Emails professionnels

Utilisez toujours des emails professionnels :
- ✅ `conseiller.financier@misdac.gouv.cd`
- ✅ `jean.dupont@misdac.gouv.cd`
- ❌ `jeandupont@gmail.com`

---

## 🚀 Pour aller plus loin

### Ajouter des champs personnalisés

Si vous voulez que certains services aient des informations spécifiques, vous pouvez ajouter une colonne `metadata` (JSON) dans la table `entities` :

```sql
ALTER TABLE entities ADD COLUMN metadata JSONB;
```

Exemples de metadata :
```json
{
  "contact_phone": "+243 XXX XXX XXX",
  "office_location": "Bâtiment A, Bureau 204",
  "available_days": ["lundi", "mercredi", "vendredi"],
  "max_audiences_per_day": 3
}
```

### Notifications personnalisées

Vous pouvez configurer des notifications spécifiques par service dans `audience_notifications` :

```javascript
// Notification pour le Conseiller Financier
{
  user_id: jean_dupont_id,
  title: "Nouvelle demande d'audience financière",
  message: "Une demande concernant le budget 2025 a été reçue",
  type: "audience_request"
}
```

---

## ❓ FAQ

### Q1 : Les nouveaux services apparaissent-ils immédiatement ?
✅ **Oui**, dès qu'un service est créé dans `entities`, il apparaît dans le formulaire public.

### Q2 : Peut-on cacher certains services du public ?
✅ **Oui**, ajoutez une colonne `is_public` dans `entities` et filtrez dans l'API :
```sql
SELECT * FROM entities WHERE type = 'service' AND is_public = true
```

### Q3 : Un utilisateur peut-il gérer plusieurs services ?
✅ **Oui**, mais l'implémentation actuelle lie un utilisateur à UN service. Pour gérer plusieurs services, il faudrait :
- Ajouter une table `user_services` (many-to-many)
- Modifier les politiques RLS

### Q4 : Comment changer le service d'un utilisateur ?
✅ Via **Administration → Utilisateurs** :
1. Cliquer sur l'utilisateur
2. Modifier le champ "Service"
3. Enregistrer

### Q5 : Que se passe-t-il si je supprime un service ?
⚠️ **Attention** : Les demandes d'audience existantes pour ce service seront orphelines. Il vaut mieux :
- Désactiver le service (ajouter `is_active = false`)
- Réassigner les audiences pendantes

---

## ✅ Résumé

**Oui, vous pouvez créer facilement de nouveaux utilisateurs avec des rôles personnalisés !**

1. **Créer le rôle** → Dashboard Admin → Rôles
2. **Créer le service** → Dashboard Admin → Services
3. **Créer l'utilisateur** → Dashboard Admin → Utilisateurs
4. **✅ Automatiquement** :
   - Créé dans Supabase Auth
   - Créé dans profiles
   - Visible dans le formulaire public
   - Peut recevoir et gérer des audiences

**Le système est conçu pour être flexible et s'adapter à vos besoins !** 🎉

---

*Dernière mise à jour : Décembre 2025*

