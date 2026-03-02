-- ============================================
-- SCRIPT POUR PERMETTRE L'AFFICHAGE DES SERVICES DANS LA ROUTE /public
-- ============================================
-- Problème: Les services créés ne s'affichent pas dans la route /public
-- Solution: Ajouter une politique RLS publique pour permettre la lecture des services
-- ============================================

-- ============================================
-- ÉTAPE 1: Ajouter une politique publique pour lire les services
-- ============================================
-- Cette politique permet à tout le monde (même non authentifié) 
-- de lire les entités de type 'service'

DROP POLICY IF EXISTS "Public can view services" ON entities;

CREATE POLICY "Public can view services" ON entities
  FOR SELECT 
  USING (type = 'service');

-- ============================================
-- ÉTAPE 2: Vérifier que les services existent
-- ============================================

-- Afficher tous les services existants
SELECT 
  id,
  name,
  type,
  parent_id,
  created_at
FROM entities
WHERE type = 'service'
ORDER BY name;

-- ============================================
-- ÉTAPE 3: Créer des services par défaut s'ils n'existent pas
-- ============================================

-- Insérer les services par défaut s'ils n'existent pas
INSERT INTO entities (name, type, parent_id, created_at)
SELECT 'VPM (Vice-Premier Ministre)', 'service', NULL, now()
WHERE NOT EXISTS (
  SELECT 1 FROM entities WHERE name = 'VPM (Vice-Premier Ministre)' AND type = 'service'
);

INSERT INTO entities (name, type, parent_id, created_at)
SELECT 'Cabinet VPM', 'service', NULL, now()
WHERE NOT EXISTS (
  SELECT 1 FROM entities WHERE name = 'Cabinet VPM' AND type = 'service'
);

INSERT INTO entities (name, type, parent_id, created_at)
SELECT 'Conseiller financier', 'service', NULL, now()
WHERE NOT EXISTS (
  SELECT 1 FROM entities WHERE name = 'Conseiller financier' AND type = 'service'
);

INSERT INTO entities (name, type, parent_id, created_at)
SELECT 'Conseiller juridique', 'service', NULL, now()
WHERE NOT EXISTS (
  SELECT 1 FROM entities WHERE name = 'Conseiller juridique' AND type = 'service'
);

-- ============================================
-- ÉTAPE 4: Vérifier que les politiques sont actives
-- ============================================

-- Vérifier toutes les politiques sur entities
SELECT 
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'entities'
ORDER BY policyname;

-- ============================================
-- ÉTAPE 5: Test de la requête publique
-- ============================================

-- Cette requête devrait fonctionner même sans authentification
-- grâce à la politique "Public can view services"
SELECT 
  id,
  name
FROM entities
WHERE type = 'service'
ORDER BY name;

-- ============================================
-- NOTES
-- ============================================
-- 
-- La politique "Public can view services" permet à n'importe qui
-- (même non authentifié) de lire les entités de type 'service'.
-- 
-- Les autres types d'entités (national, province, commune) restent
-- protégés par les politiques d'authentification.
--
-- Si vous voulez que seuls les services soient publics et que les autres
-- entités restent privées, cette solution est parfaite.
--
-- ============================================

