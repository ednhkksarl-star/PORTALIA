-- ============================================
-- SCRIPT POUR CRÉER LE PROFIL ADMIN (CONTOURNE RLS)
-- ============================================
-- Ce script désactive temporairement RLS pour créer le profil,
-- puis le réactive. Utilisez ce script si les autres échouent.
-- ============================================

-- Étape 1: Désactiver temporairement RLS sur profiles
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Étape 2: Créer ou mettre à jour le profil admin
INSERT INTO profiles (
  id,
  email,
  full_name,
  role,
  entity_id,
  created_at,
  updated_at
) VALUES (
  '04b1de40-cf37-4053-b4b1-4aecf39d8778'::uuid, -- ID de l'utilisateur admin
  'admin@gouv.cd',
  'Administrateur National',
  'admin_national',
  NULL,
  now(),
  now()
)
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  updated_at = now();

-- Étape 3: Réactiver RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Étape 4: Vérifier que le profil a été créé
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.entity_id,
  u.email_confirmed_at,
  p.created_at
FROM profiles p
JOIN auth.users u ON p.id = u.id
WHERE p.email = 'admin@gouv.cd';

-- ============================================
-- RÉSULTAT ATTENDU
-- ============================================
-- Vous devriez voir une ligne avec:
-- - id: 04b1de40-cf37-4053-b4b1-4aecf39d8778
-- - email: admin@gouv.cd
-- - full_name: Administrateur National
-- - role: admin_national
-- ============================================

