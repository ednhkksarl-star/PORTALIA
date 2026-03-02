-- ============================================
-- SCRIPT DIRECT POUR CRÉER LE PROFIL ADMIN
-- ============================================
-- Utilisez ce script si vous connaissez l'ID exact de l'utilisateur
-- ID visible dans les erreurs: 04b1de40-cf37-4053-b4b1-4aecf39d8778
-- ============================================

-- Créer ou mettre à jour le profil pour l'utilisateur admin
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
  NULL, -- Admin national n'a pas d'entité spécifique
  now(),
  now()
)
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  updated_at = now();

-- Vérifier le résultat
SELECT 
  id,
  email,
  full_name,
  role,
  entity_id,
  created_at
FROM profiles
WHERE id = '04b1de40-cf37-4053-b4b1-4aecf39d8778'::uuid;

-- ============================================
-- Si vous obtenez une erreur de permission RLS:
-- ============================================
-- 
-- Option 1: Désactiver temporairement RLS
-- ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
-- -- Exécutez le INSERT ci-dessus
-- ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
--
-- Option 2: Utiliser le script Node.js avec Service Role Key
-- node CREER_ADMIN.js
--
-- ============================================

