-- ============================================
-- SCRIPT POUR CORRIGER L'ERREUR RLS SUR VISITORS (INSERT)
-- ============================================
-- Problème: "new row violates row-level security policy for table 'visitors'"
-- Cause: Pas de politique INSERT sur la table visitors
-- Solution: Ajouter une politique INSERT pour les utilisateurs authentifiés
-- ============================================

-- ============================================
-- ÉTAPE 1: Vérifier les politiques existantes
-- ============================================

SELECT 
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'visitors'
ORDER BY policyname;

-- ============================================
-- ÉTAPE 2: Supprimer l'ancienne politique INSERT si elle existe
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can insert visitors" ON visitors;
DROP POLICY IF EXISTS "Users can insert visitors" ON visitors;

-- ============================================
-- ÉTAPE 3: Créer la politique INSERT
-- ============================================

-- Les utilisateurs authentifiés peuvent créer des visiteurs
CREATE POLICY "Authenticated users can insert visitors" ON visitors
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- ÉTAPE 4: Vérifier que RLS est activé
-- ============================================

-- S'assurer que RLS est activé
ALTER TABLE visitors ENABLE ROW LEVEL SECURITY;

-- Vérifier
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'visitors';

-- ============================================
-- ÉTAPE 5: Vérifier toutes les politiques après création
-- ============================================

SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'visitors'
ORDER BY 
  CASE cmd
    WHEN 'SELECT' THEN 1
    WHEN 'INSERT' THEN 2
    WHEN 'UPDATE' THEN 3
    WHEN 'DELETE' THEN 4
  END,
  policyname;

-- ============================================
-- ÉTAPE 6: Test (optionnel - à exécuter manuellement)
-- ============================================

-- Pour tester, vous pouvez essayer d'insérer un visiteur de test
-- (remplacez auth.uid() par un UUID d'utilisateur valide)
/*
INSERT INTO visitors (
  full_name,
  company,
  id_type,
  id_number,
  host_name,
  purpose,
  status,
  service_concerné_id,
  created_by,
  created_at
) VALUES (
  'Test Visitor',
  'Test Company',
  'CNI',
  'TEST123',
  'Test Host',
  'Test Purpose',
  'expected',
  NULL,
  auth.uid(), -- Utilise l'ID de l'utilisateur connecté
  now()
);
*/

-- ============================================
-- NOTES IMPORTANTES
-- ============================================
-- 
-- ✅ La politique "Authenticated users can insert visitors" permet à
--    tous les utilisateurs authentifiés de créer des visiteurs.
--
-- 🔒 Pour restreindre davantage (par exemple, seuls les agents d'accueil),
--    vous pouvez modifier la politique comme suit:
--
-- CREATE POLICY "Agents can insert visitors" ON visitors
--   FOR INSERT 
--   WITH CHECK (
--     auth.role() = 'authenticated' AND
--     EXISTS (
--       SELECT 1 FROM profiles 
--       WHERE profiles.id = auth.uid() 
--       AND profiles.role IN ('agent_accueil', 'admin_national', 'admin_provincial')
--     )
--   );
--
-- ⚠️  Mais attention: cette politique utilise `EXISTS (SELECT ... FROM profiles)`
--     ce qui peut créer une récursion si les politiques sur profiles ont le même problème.
--     Utilisez la fonction get_user_role() si vous avez des problèmes de récursion.
--
-- ============================================

