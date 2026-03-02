# 👥 Script de Création des Utilisateurs Protocole

## 📋 Vue d'Ensemble

Ce script vous guide pour créer les utilisateurs nécessaires au workflow double protocole.

---

## 🔧 Méthode 1 : Via l'Interface Admin (Recommandé)

### 1. Créer l'Agent Réception Centrale

1. Connectez-vous en tant qu'**Admin National**
2. Allez dans **Administration → Utilisateurs**
3. Cliquez sur **"Nouvel Utilisateur"**
4. Remplissez le formulaire :
   - **Email** : `reception.centrale@misdac.cd`
   - **Nom complet** : `Agent Réception Centrale`
   - **Rôle** : `Agent d'Accueil`
   - **Service** : `Réception Centrale`
   - **Mot de passe** : (Générer un mot de passe sécurisé)
5. Cliquez sur **"Créer"**

### 2. Créer l'Agent Protocole Orientation

Même processus avec :
   - **Email** : `protocole.orientation@misdac.cd`
   - **Nom complet** : `Agent Protocole Orientation`
   - **Rôle** : `Agent d'Accueil`
   - **Service** : `Protocole Orientation`

### 3. Créer le Chef de Service Protocole

Même processus avec :
   - **Email** : `chef.protocole@misdac.cd`
   - **Nom complet** : `Chef de Service Protocole`
   - **Rôle** : `Chef de Service`
   - **Service** : `Protocole`

---

## 🔧 Méthode 2 : Via Script SQL (Avancé)

### Prérequis

1. Avoir les IDs des entités créées
2. Avoir accès à Supabase Dashboard → SQL Editor

### Étape 1 : Créer les utilisateurs dans Auth

```sql
-- Note: Ces commandes doivent être exécutées via Supabase Auth API
-- ou via l'interface Supabase Dashboard → Authentication → Users

-- Pour créer via SQL (nécessite des permissions spéciales) :
-- Utilisez plutôt l'interface ou l'API Supabase
```

### Étape 2 : Créer les profils

**⚠️ Important** : Remplacez les IDs d'utilisateurs par les vrais IDs après création dans Auth.

```sql
-- 1. Récupérer les IDs des entités
SELECT id, name FROM entities 
WHERE name IN ('Réception Centrale', 'Protocole Orientation', 'Protocole')
AND type = 'service';

-- 2. Créer le profil pour l'Agent Réception Centrale
-- Remplacez 'USER_ID_RECEPTION' par l'ID réel de l'utilisateur Auth
INSERT INTO profiles (id, email, full_name, role, entity_id)
VALUES (
  'USER_ID_RECEPTION', -- À remplacer
  'reception.centrale@misdac.cd',
  'Agent Réception Centrale',
  'agent_accueil',
  (SELECT id FROM entities WHERE name = 'Réception Centrale' AND type = 'service' LIMIT 1)
)
ON CONFLICT (id) DO UPDATE
SET 
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  entity_id = EXCLUDED.entity_id;

-- 3. Créer le profil pour l'Agent Protocole Orientation
INSERT INTO profiles (id, email, full_name, role, entity_id)
VALUES (
  'USER_ID_ORIENTATION', -- À remplacer
  'protocole.orientation@misdac.cd',
  'Agent Protocole Orientation',
  'agent_accueil',
  (SELECT id FROM entities WHERE name = 'Protocole Orientation' AND type = 'service' LIMIT 1)
)
ON CONFLICT (id) DO UPDATE
SET 
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  entity_id = EXCLUDED.entity_id;

-- 4. Créer le profil pour le Chef de Service
INSERT INTO profiles (id, email, full_name, role, entity_id)
VALUES (
  'USER_ID_CHEF', -- À remplacer
  'chef.protocole@misdac.cd',
  'Chef de Service Protocole',
  'chef_service',
  (SELECT id FROM entities WHERE name = 'Protocole' AND type = 'service' LIMIT 1)
)
ON CONFLICT (id) DO UPDATE
SET 
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  entity_id = EXCLUDED.entity_id;
```

---

## 🔧 Méthode 3 : Via Script Node.js

Créez un fichier `scripts/create-protocol-users.js` :

```javascript
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: require('path').resolve(__dirname, '../frontend/.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('❌ Variables d\'environnement manquantes');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

async function createProtocolUsers() {
  console.log('🚀 Création des utilisateurs protocole...\n');

  // 1. Récupérer les IDs des entités
  const { data: entities, error: entitiesError } = await supabaseAdmin
    .from('entities')
    .select('id, name')
    .in('name', ['Réception Centrale', 'Protocole Orientation', 'Protocole'])
    .eq('type', 'service');

  if (entitiesError) {
    console.error('❌ Erreur lors de la récupération des entités:', entitiesError);
    return;
  }

  const receptionEntity = entities.find(e => e.name === 'Réception Centrale');
  const orientationEntity = entities.find(e => e.name === 'Protocole Orientation');
  const protocolEntity = entities.find(e => e.name === 'Protocole');

  if (!receptionEntity || !orientationEntity || !protocolEntity) {
    console.error('❌ Entités manquantes. Exécutez d\'abord migration_workflow_protocole_double.sql');
    return;
  }

  const users = [
    {
      email: 'reception.centrale@misdac.cd',
      password: 'TempPassword123!', // À changer après la première connexion
      full_name: 'Agent Réception Centrale',
      role: 'agent_accueil',
      entity_id: receptionEntity.id
    },
    {
      email: 'protocole.orientation@misdac.cd',
      password: 'TempPassword123!',
      full_name: 'Agent Protocole Orientation',
      role: 'agent_accueil',
      entity_id: orientationEntity.id
    },
    {
      email: 'chef.protocole@misdac.cd',
      password: 'TempPassword123!',
      full_name: 'Chef de Service Protocole',
      role: 'chef_service',
      entity_id: protocolEntity.id
    }
  ];

  for (const userData of users) {
    try {
      console.log(`📝 Création de ${userData.email}...`);

      // Créer l'utilisateur dans Auth
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        email_confirm: true,
        user_metadata: {
          full_name: userData.full_name,
          role: userData.role
        }
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          console.log(`   ⚠️  Utilisateur ${userData.email} existe déjà, mise à jour du profil...`);
          
          // Récupérer l'utilisateur existant
          const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
          const existingUser = existingUsers.users.find(u => u.email === userData.email);
          
          if (existingUser) {
            // Mettre à jour le profil
            const { error: profileError } = await supabaseAdmin
              .from('profiles')
              .upsert({
                id: existingUser.id,
                email: userData.email,
                full_name: userData.full_name,
                role: userData.role,
                entity_id: userData.entity_id
              });

            if (profileError) {
              console.error(`   ❌ Erreur profil: ${profileError.message}`);
            } else {
              console.log(`   ✅ Profil mis à jour`);
            }
          }
        } else {
          console.error(`   ❌ Erreur Auth: ${authError.message}`);
        }
        continue;
      }

      // Créer le profil
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: authUser.user.id,
          email: userData.email,
          full_name: userData.full_name,
          role: userData.role,
          entity_id: userData.entity_id
        });

      if (profileError) {
        console.error(`   ❌ Erreur profil: ${profileError.message}`);
      } else {
        console.log(`   ✅ Utilisateur créé avec succès`);
        console.log(`      - ID: ${authUser.user.id}`);
        console.log(`      - Email: ${userData.email}`);
        console.log(`      - Mot de passe temporaire: ${userData.password}`);
      }
    } catch (error) {
      console.error(`   ❌ Erreur: ${error.message}`);
    }
  }

  console.log('\n✅ Processus terminé !');
  console.log('\n⚠️  IMPORTANT: Demandez aux utilisateurs de changer leur mot de passe lors de la première connexion.');
}

createProtocolUsers().catch(console.error);
```

Exécutez le script :

```bash
cd frontend
node scripts/create-protocol-users.js
```

---

## ✅ Vérification

Après création, vérifiez que tout fonctionne :

```sql
-- Vérifier les profils créés
SELECT 
  p.email,
  p.full_name,
  p.role,
  e.name as entity_name
FROM profiles p
JOIN entities e ON p.entity_id = e.id
WHERE p.email IN (
  'reception.centrale@misdac.cd',
  'protocole.orientation@misdac.cd',
  'chef.protocole@misdac.cd'
);
```

---

## 🔐 Sécurité

1. **Mots de passe** : Utilisez des mots de passe forts et uniques
2. **Première connexion** : Forcez le changement de mot de passe
3. **Permissions** : Vérifiez que les RLS fonctionnent correctement
4. **Tests** : Testez chaque rôle pour vérifier les permissions

---

## 📝 Notes

- Les utilisateurs doivent se connecter au moins une fois pour activer leur compte
- Les mots de passe temporaires doivent être changés immédiatement
- Les emails doivent être valides pour recevoir les notifications
- Les entités doivent exister avant de créer les utilisateurs

