# 🔄 Synchronisation Automatique Audiences → Visiteurs

## 📋 Vue d'Ensemble

Ce système synchronise automatiquement les audiences validées vers la table `visitors`, permettant au protocole de gérer les heures d'arrivée, de départ et autres informations pour chaque visiteur.

---

## 🎯 Fonctionnement

### Workflow Automatique

```
1. Hôte/VPM/Assistant valide une audience → status = 'confirmed'
   ↓
2. TRIGGER SQL → Crée automatiquement un visiteur IMMÉDIATEMENT
   ↓
3. Visiteur apparaît dans la liste du jour (même sans message WhatsApp)
   ↓
4. Chef de protocole voit l'audience programmée et envoie le message WhatsApp
   ↓
5. Protocole remplit les heures d'arrivée/départ
```

### Conditions de Création

Un visiteur est créé automatiquement quand :
- ✅ L'audience a le statut `confirmed`
- ✅ Une date programmée existe (`scheduled_date IS NOT NULL`)
- ✅ Aucun visiteur n'existe déjà pour cette audience

**IMPORTANT:** Le visiteur est créé **immédiatement** dès que l'audience est confirmée, **même si le message WhatsApp n'a pas encore été envoyé** par le chef de protocole. Cela permet au protocole de voir toutes les audiences programmées et de préparer l'accueil des visiteurs.

---

## 🗄️ Structure de Base de Données

### Colonnes Ajoutées à `visitors`

```sql
-- Lien avec l'audience source
audience_request_id uuid REFERENCES audience_requests(id)

-- Code de vérification de l'audience
verification_code text

-- Date et heure programmées
scheduled_date date
scheduled_time time

-- Notes du protocole (heure arrivée, départ, observations)
protocol_notes text
```

### Fonctions SQL Créées

#### 1. `create_visitor_from_audience()`
- **Type** : Trigger Function
- **Déclenchement** : Après mise à jour d'une audience
- **Action** : Crée un visiteur si les conditions sont remplies

#### 2. `sync_audiences_to_visitors_daily()`
- **Type** : Function
- **Usage** : Synchronisation manuelle ou automatique quotidienne
- **Action** : Parcourt toutes les audiences confirmées et crée les visiteurs manquants

#### 3. `update_visitor_from_audience_checkin()`
- **Type** : Function
- **Usage** : Mise à jour du visiteur depuis le check-in de l'audience
- **Paramètres** :
  - `p_audience_id` : ID de l'audience
  - `p_check_in_time` : Heure d'arrivée
  - `p_check_out_time` : Heure de départ
  - `p_protocol_notes` : Notes du protocole

---

## 🔧 Installation

### Étape 1 : Exécuter la Migration SQL

Dans Supabase Dashboard → SQL Editor :

```sql
\i backend/supabase/migration_sync_audiences_to_visitors.sql
```

Cette migration :
- ✅ Ajoute les colonnes nécessaires
- ✅ Crée les fonctions SQL
- ✅ Crée les triggers
- ✅ Synchronise les audiences existantes

### Étape 2 : Vérifier la Synchronisation

```sql
-- Vérifier les visiteurs créés depuis les audiences
SELECT 
  v.full_name,
  v.scheduled_date,
  v.verification_code,
  ar.status as audience_status,
  ar.whatsapp_message_sent
FROM visitors v
JOIN audience_requests ar ON v.audience_request_id = ar.id
WHERE v.audience_request_id IS NOT NULL;
```

---

## 📱 Interface Protocole

### Vue Liste des Visiteurs

Le protocole voit automatiquement :
- ✅ Tous les visiteurs du jour (filtrés par `scheduled_date`)
- ✅ Les visiteurs créés manuellement
- ✅ Les visiteurs créés depuis les audiences

**Filtres disponibles :**
- **Aujourd'hui** : Affiche uniquement les visiteurs du jour
- **Tous** : Affiche tous les visiteurs

### Formulaire Protocole

Le protocole peut remplir :
- ✅ **Heure d'arrivée** : Saisie manuelle ou automatique
- ✅ **Heure de départ** : Saisie manuelle
- ✅ **Statut** : Attendu, Présent, Parti (mis à jour automatiquement)
- ✅ **Notes du protocole** : Observations, remarques, informations complémentaires

**Accès :**
- Cliquer sur l'icône 📋 à côté d'un visiteur créé depuis une audience
- Le formulaire s'ouvre avec les informations pré-remplies

---

## 🔄 Synchronisation Quotidienne

### Option 1 : Via Cron Job (Recommandé)

Créer un cron job qui exécute quotidiennement :

```sql
SELECT sync_audiences_to_visitors_daily();
```

**Configuration Supabase Edge Functions :**
```javascript
// api/cron/sync-visitors.js
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data, error } = await supabase.rpc('sync_audiences_to_visitors_daily');

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json(data);
}
```

### Option 2 : Via Trigger Automatique

Le trigger `trigger_create_or_update_visitor_from_audience` se déclenche automatiquement quand :
- Une audience passe à `confirmed` (même sans message WhatsApp)
- Une audience `confirmed` est reprogrammée (date/heure modifiées)

**Pas besoin de synchronisation manuelle** - le visiteur est créé immédiatement dès la confirmation de l'audience.

---

## 📊 Vue `visitors_today`

Une vue SQL est créée pour faciliter les requêtes :

```sql
SELECT * FROM visitors_today;
```

Cette vue retourne :
- Tous les visiteurs du jour
- Avec les informations de l'audience liée
- Avec le nom du service
- Triés par heure programmée

---

## 🎨 Composants Frontend

### 1. `VisitorProtocolForm.js`

Formulaire dédié pour le protocole :
- Saisie des heures d'arrivée/départ
- Notes du protocole
- Mise à jour automatique du statut
- Synchronisation avec l'audience

### 2. `VisitorList.js` (Modifié)

- Filtre "Aujourd'hui" pour le protocole
- Bouton pour ouvrir le formulaire protocole
- Affichage des visiteurs créés depuis les audiences

### 3. `AssistantMessageReview.js` (Modifié)

- Met à jour `whatsapp_message_sent` dans `audience_requests`
- Déclenche automatiquement la création du visiteur

---

## ✅ Checklist d'Implémentation

- [x] Migration SQL créée
- [x] Fonctions SQL créées
- [x] Triggers créés
- [x] Vue `visitors_today` créée
- [x] Composant `VisitorProtocolForm` créé
- [x] `VisitorList` modifié
- [x] `AssistantMessageReview` modifié
- [ ] Tester la création automatique
- [ ] Tester la synchronisation quotidienne
- [ ] Former le protocole sur le nouveau formulaire

---

## 🔍 Dépannage

### Le visiteur n'est pas créé automatiquement

**Vérifications :**
1. L'audience est-elle `confirmed` ?
   ```sql
   SELECT status FROM audience_requests WHERE id = '...';
   ```

2. Une date programmée existe-t-elle ?
   ```sql
   SELECT scheduled_date FROM audience_requests WHERE id = '...';
   ```

3. Un visiteur existe-t-il déjà ?
   ```sql
   SELECT * FROM visitors WHERE audience_request_id = '...';
   ```

**Note:** Le visiteur est créé dès que l'audience est confirmée, même si le message WhatsApp n'a pas encore été envoyé. Le message WhatsApp n'est plus une condition requise pour la création du visiteur.

### Synchronisation manuelle

Si nécessaire, exécuter manuellement :

```sql
SELECT sync_audiences_to_visitors_daily();
```

---

## 📝 Notes Importantes

1. **Unicité** : Un seul visiteur par audience (vérifié par le trigger)
2. **Synchronisation** : Les heures de check-in sont synchronisées bidirectionnellement
3. **Historique** : Tous les visiteurs sont conservés, même après le jour programmé
4. **Flexibilité** : Les visiteurs peuvent toujours être créés manuellement

---

## 🚀 Prochaines Améliorations Possibles

1. **Notifications** : Notifier le protocole quand un nouveau visiteur est créé
2. **Statistiques** : Tableau de bord avec statistiques des visiteurs
3. **Export** : Export PDF/Excel de la liste des visiteurs du jour
4. **Badge** : Génération automatique de badges pour les visiteurs
5. **QR Code Visiteur** : QR code unique pour chaque visiteur (différent du code d'audience)

