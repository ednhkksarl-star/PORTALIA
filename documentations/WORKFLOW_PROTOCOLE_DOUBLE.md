# 🏛️ Guide : Workflow Protocole Double (Réception Centrale + Protocole Orientation)

## 📋 Vue d'Ensemble

Ce guide explique comment configurer et implémenter un workflow avec **deux protocoles** :
1. **Protocole 1 (Réception Centrale)** : Scanne le code WhatsApp à l'arrivée du visiteur
2. **Protocole 2 (Protocole Orientation)** : Reçoit le visiteur validé et l'oriente vers la personne souhaitée

---

## ✅ Vérification de l'Implémentation Actuelle

### 1. Vérification des Codes WhatsApp

✅ **Implémenté et fonctionnel** :
- Endpoint API : `/api/audiences/verify-code`
- Service frontend : `verifyAudienceByCode()` dans `audienceService.js`
- Composant : `CodeVerificationModal.js`
- Validation : Code de 5 caractères alphanumériques majuscules
- Vérification : Statut `confirmed` ou `checked_in` requis

**Fichiers concernés :**
- `frontend/api/audiences/index.js` (lignes 580-628)
- `frontend/src/services/audienceService.js` (lignes 107-113)
- `frontend/src/components/Audiences/CodeVerificationModal.js`

---

## 🎯 Configuration du Workflow Double Protocole

### Étape 1 : Créer les Entités (Services)

Dans Supabase Dashboard → SQL Editor, exécutez :

```sql
-- Créer l'entité "Protocole" (parent)
INSERT INTO entities (name, type, parent_id)
VALUES ('Protocole', 'service', NULL)
ON CONFLICT DO NOTHING;

-- Récupérer l'ID du protocole parent
-- (Notez cet ID pour les étapes suivantes)

-- Créer "Réception Centrale" (Protocole 1)
INSERT INTO entities (name, type, parent_id)
VALUES (
  'Réception Centrale',
  'service',
  (SELECT id FROM entities WHERE name = 'Protocole' AND type = 'service')
)
ON CONFLICT DO NOTHING;

-- Créer "Protocole Orientation" (Protocole 2)
INSERT INTO entities (name, type, parent_id)
VALUES (
  'Protocole Orientation',
  'service',
  (SELECT id FROM entities WHERE name = 'Protocole' AND type = 'service')
)
ON CONFLICT DO NOTHING;
```

### Étape 2 : Créer les Rôles Spécifiques

```sql
-- Option 1 : Utiliser le rôle existant avec entités différentes
-- (Recommandé - Plus simple)

-- Option 2 : Créer de nouveaux rôles (si nécessaire)
INSERT INTO roles (code, name, description, is_active)
VALUES
  ('agent_protocole_reception', 'Agent Protocole Réception', 'Agent chargé de la réception centrale et de la vérification des codes', true),
  ('agent_protocole_orientation', 'Agent Protocole Orientation', 'Agent chargé de l''orientation des visiteurs vers les services', true)
ON CONFLICT (code) DO NOTHING;
```

**Recommandation** : Utilisez le rôle `agent_accueil` existant avec des entités différentes pour simplifier.

### Étape 3 : Créer les Utilisateurs

#### Utilisateur 1 : Agent Réception Centrale

```sql
-- 1. Créer l'utilisateur dans Auth (via l'interface ou script)
-- Email: reception.centrale@misdac.cd
-- Password: [générer un mot de passe sécurisé]

-- 2. Créer le profil (après création de l'utilisateur)
INSERT INTO profiles (id, email, full_name, role, entity_id)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'reception.centrale@misdac.cd'),
  'reception.centrale@misdac.cd',
  'Agent Réception Centrale',
  'agent_accueil',
  (SELECT id FROM entities WHERE name = 'Réception Centrale' AND type = 'service')
);
```

#### Utilisateur 2 : Agent Protocole Orientation

```sql
-- 1. Créer l'utilisateur dans Auth
-- Email: protocole.orientation@misdac.cd

-- 2. Créer le profil
INSERT INTO profiles (id, email, full_name, role, entity_id)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'protocole.orientation@misdac.cd'),
  'protocole.orientation@misdac.cd',
  'Agent Protocole Orientation',
  'agent_accueil',
  (SELECT id FROM entities WHERE name = 'Protocole Orientation' AND type = 'service')
);
```

#### Chef de Service Protocole (Administration)

```sql
-- 1. Créer l'utilisateur dans Auth
-- Email: chef.protocole@misdac.cd

-- 2. Créer le profil
INSERT INTO profiles (id, email, full_name, role, entity_id)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'chef.protocole@misdac.cd'),
  'chef.protocole@misdac.cd',
  'Chef de Service Protocole',
  'chef_service',
  (SELECT id FROM entities WHERE name = 'Protocole' AND type = 'service')
);
```

---

## 🔄 Modifications Nécessaires pour le Workflow

### 1. Ajouter un Champ pour le Transfert

Dans Supabase SQL Editor :

```sql
-- Ajouter une colonne pour suivre le transfert entre protocoles
ALTER TABLE audience_requests
ADD COLUMN IF NOT EXISTS reception_checked_in_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS reception_checked_in_by uuid REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS orientation_checked_in_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS orientation_checked_in_by uuid REFERENCES profiles(id);

-- Ajouter un index pour les performances
CREATE INDEX IF NOT EXISTS idx_audience_reception_checked 
ON audience_requests(reception_checked_in_at);

CREATE INDEX IF NOT EXISTS idx_audience_orientation_checked 
ON audience_requests(orientation_checked_in_at);
```

### 2. Modifier la Logique de Check-in

Le workflow sera :
1. **Réception Centrale** : Vérifie le code → Marque `reception_checked_in_at`
2. **Protocole Orientation** : Voit les visiteurs validés → Marque `orientation_checked_in_at` → Change le statut à `checked_in`

### 3. Créer une Fonction SQL pour le Transfert

```sql
-- Fonction pour transférer un visiteur de la réception au protocole orientation
CREATE OR REPLACE FUNCTION transfer_to_orientation(
  p_audience_id uuid,
  p_agent_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result jsonb;
BEGIN
  -- Vérifier que la réception a validé
  IF NOT EXISTS (
    SELECT 1 FROM audience_requests
    WHERE id = p_audience_id
    AND reception_checked_in_at IS NOT NULL
    AND status = 'confirmed'
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Le visiteur doit d''abord être validé à la réception centrale'
    );
  END IF;

  -- Marquer l'arrivée au protocole orientation
  UPDATE audience_requests
  SET 
    orientation_checked_in_at = now(),
    orientation_checked_in_by = p_agent_id,
    status = 'checked_in',
    check_in_time = COALESCE(check_in_time, now()),
    check_in_method = 'protocol_transfer',
    updated_at = now()
  WHERE id = p_audience_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Visiteur transféré avec succès au protocole orientation'
  );
END;
$$;
```

---

## 🎨 Modifications Frontend

### 1. Créer un Composant pour le Protocole Orientation

Créer `frontend/src/components/Audiences/ProtocolOrientationView.js` :

```javascript
import React, { useState } from 'react';
import { transferToOrientation } from '../../services/audienceService';
import AlertModal from '../Common/AlertModal';
import ConfirmModal from '../Common/ConfirmModal';

const ProtocolOrientationView = ({ audiences, onTransfer, profile }) => {
  const [showTransferConfirm, setShowTransferConfirm] = useState(false);
  const [selectedAudience, setSelectedAudience] = useState(null);
  const [alert, setAlert] = useState(null);

  // Filtrer uniquement les audiences validées à la réception
  const validatedAudiences = audiences.filter(a => 
    a.status === 'confirmed' && 
    a.reception_checked_in_at !== null
  );

  const handleTransfer = (audience) => {
    setSelectedAudience(audience);
    setShowTransferConfirm(true);
  };

  const confirmTransfer = async () => {
    try {
      const response = await transferToOrientation(selectedAudience.id);
      if (response.success) {
        setAlert({
          title: 'Succès',
          message: 'Visiteur transféré avec succès',
          type: 'success'
        });
        if (onTransfer) onTransfer(selectedAudience);
        setShowTransferConfirm(false);
        setSelectedAudience(null);
      } else {
        setAlert({
          title: 'Erreur',
          message: response.message || 'Erreur lors du transfert',
          type: 'error'
        });
      }
    } catch (error) {
      setAlert({
        title: 'Erreur',
        message: error.message || 'Erreur lors du transfert',
        type: 'error'
      });
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Protocole Orientation</h2>
      
      {validatedAudiences.length === 0 ? (
        <div className="bg-gray-50 p-6 rounded-lg text-center">
          <p className="text-gray-600">Aucun visiteur en attente d'orientation</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {validatedAudiences.map((audience) => (
            <div key={audience.id} className="bg-white p-4 rounded-lg shadow border">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-lg">
                    {audience.requester_title} {audience.requester_name}
                  </h3>
                  <p className="text-sm text-gray-600">
                    Service : {audience.service_name}
                  </p>
                  <p className="text-sm text-gray-600">
                    Code : {audience.verification_code}
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    Validé à la réception : {new Date(audience.reception_checked_in_at).toLocaleString('fr-FR')}
                  </p>
                </div>
                <button
                  onClick={() => handleTransfer(audience)}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
                >
                  Orienter
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={showTransferConfirm}
        title="Confirmer l'orientation"
        message={
          selectedAudience ? (
            <>
              <p>Orienter <strong>{selectedAudience.requester_name}</strong> vers le service demandé ?</p>
              <p className="text-sm text-gray-600 mt-2">
                Service : {selectedAudience.service_name}
              </p>
            </>
          ) : ''
        }
        type="info"
        onConfirm={confirmTransfer}
        onClose={() => {
          setShowTransferConfirm(false);
          setSelectedAudience(null);
        }}
        confirmText="Orienter"
      />

      {alert && (
        <AlertModal
          isOpen={!!alert}
          {...alert}
          onClose={() => setAlert(null)}
        />
      )}
    </div>
  );
};

export default ProtocolOrientationView;
```

### 2. Modifier AudienceProtocolView pour la Réception

Modifier `frontend/src/components/Audiences/AudienceProtocolView.js` pour distinguer les deux protocoles :

```javascript
// Ajouter une vérification de l'entité
const isReceptionCentrale = profile?.entity_id === receptionCentraleEntityId;
const isProtocolOrientation = profile?.entity_id === protocolOrientationEntityId;

// Afficher différentes vues selon le protocole
if (isProtocolOrientation) {
  return <ProtocolOrientationView audiences={audiences} profile={profile} />;
}
```

### 3. Ajouter le Service API

Dans `frontend/src/services/audienceService.js` :

```javascript
export const transferToOrientation = async (audienceId) => {
  const response = await api.post('/audiences', {
    action: 'transfer-to-orientation',
    audience_id: audienceId
  });
  return response.data;
};

export const checkInReception = async (audienceId) => {
  const response = await api.post('/audiences', {
    action: 'checkin-reception',
    audience_id: audienceId
  });
  return response.data;
};
```

### 4. Modifier l'API Backend

Dans `frontend/api/audiences/index.js`, ajouter les nouvelles actions :

```javascript
// Action: checkin-reception
if (action === 'checkin-reception') {
  const { audience_id } = actionData;
  const userId = req.user?.id;

  // Vérifier que l'utilisateur est de la réception centrale
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('entity_id, entities!inner(name)')
    .eq('id', userId)
    .single();

  if (!profile || profile.entities.name !== 'Réception Centrale') {
    return res.status(403).json({
      success: false,
      message: 'Seuls les agents de la réception centrale peuvent effectuer cette action'
    });
  }

  // Marquer la réception
  const { data, error } = await supabaseAdmin
    .from('audience_requests')
    .update({
      reception_checked_in_at: new Date().toISOString(),
      reception_checked_in_by: userId,
      updated_at: new Date().toISOString()
    })
    .eq('id', audience_id)
    .select()
    .single();

  if (error) throw error;

  return res.status(200).json({
    success: true,
    message: 'Visiteur validé à la réception centrale',
    data
  });
}

// Action: transfer-to-orientation
if (action === 'transfer-to-orientation') {
  const { audience_id } = actionData;
  const userId = req.user?.id;

  // Vérifier que l'utilisateur est du protocole orientation
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('entity_id, entities!inner(name)')
    .eq('id', userId)
    .single();

  if (!profile || profile.entities.name !== 'Protocole Orientation') {
    return res.status(403).json({
      success: false,
      message: 'Seuls les agents du protocole orientation peuvent effectuer cette action'
    });
  }

  // Utiliser la fonction SQL
  const { data, error } = await supabaseAdmin.rpc('transfer_to_orientation', {
    p_audience_id: audience_id,
    p_agent_id: userId
  });

  if (error) throw error;

  if (!data.success) {
    return res.status(400).json(data);
  }

  return res.status(200).json(data);
}
```

---

## 📊 Workflow Complet

```
1. Visiteur arrive → Réception Centrale
   ↓
2. Agent Réception scanne le code WhatsApp
   ↓
3. Code vérifié → Marque reception_checked_in_at
   ↓
4. Visiteur transféré au Protocole Orientation
   ↓
5. Agent Orientation voit le visiteur validé
   ↓
6. Agent Orientation oriente vers le service
   ↓
7. Marque orientation_checked_in_at + status = 'checked_in'
```

---

## 🔐 Permissions RLS

Modifier les politiques RLS pour permettre le workflow :

```sql
-- Les agents de la réception peuvent voir toutes les audiences confirmées
CREATE POLICY "Reception agents can view confirmed audiences" ON audience_requests
  FOR SELECT
  USING (
    status IN ('confirmed', 'checked_in', 'completed')
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Réception Centrale'
    )
  );

-- Les agents de l'orientation peuvent voir les audiences validées à la réception
CREATE POLICY "Orientation agents can view reception-validated audiences" ON audience_requests
  FOR SELECT
  USING (
    reception_checked_in_at IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN entities e ON p.entity_id = e.id
      WHERE p.id = auth.uid()
      AND p.role = 'agent_accueil'
      AND e.name = 'Protocole Orientation'
    )
  );
```

---

## ✅ Checklist d'Implémentation

- [ ] Créer les entités dans Supabase
- [ ] Créer les utilisateurs (Réception, Orientation, Chef)
- [ ] Ajouter les colonnes de transfert dans `audience_requests`
- [ ] Créer la fonction SQL `transfer_to_orientation`
- [ ] Modifier les politiques RLS
- [ ] Créer le composant `ProtocolOrientationView`
- [ ] Modifier `AudienceProtocolView` pour distinguer les protocoles
- [ ] Ajouter les services API (`transferToOrientation`, `checkInReception`)
- [ ] Modifier l'API backend pour les nouvelles actions
- [ ] Tester le workflow complet

---

## 📝 Notes Importantes

1. **Sécurité** : Les permissions RLS garantissent que chaque protocole ne voit que ce qui lui est nécessaire
2. **Traçabilité** : Tous les transferts sont enregistrés avec timestamps et agents
3. **Flexibilité** : Le système peut être étendu pour plus de protocoles si nécessaire
4. **Compatibilité** : Le système existant continue de fonctionner pour les protocoles simples

---

## 🚀 Prochaines Étapes

Après l'implémentation, vous pouvez :
1. Ajouter des notifications entre protocoles
2. Créer un tableau de bord pour le chef de service
3. Ajouter des statistiques par protocole
4. Implémenter un système de file d'attente

