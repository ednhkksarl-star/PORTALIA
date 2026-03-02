-- ============================================
-- Migration: Création de la table entity_types pour CRUD des types
-- ============================================
-- Description: Permet de gérer dynamiquement les types d'entités (National, Province, etc.)
-- ============================================

-- ============================================
-- 1. CRÉER LA TABLE entity_types
-- ============================================

CREATE TABLE IF NOT EXISTS entity_types (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  code text NOT NULL UNIQUE, -- Code unique (ex: 'national', 'province')
  name text NOT NULL, -- Nom affiché (ex: 'National', 'Province')
  description text, -- Description du type
  icon text, -- Icône FontAwesome (optionnel)
  color text, -- Couleur pour l'affichage (optionnel)
  display_order integer DEFAULT 0, -- Ordre d'affichage
  is_active boolean DEFAULT true, -- Actif ou non
  can_have_parent boolean DEFAULT true, -- Peut avoir un parent
  allowed_parent_types text[], -- Types de parents autorisés (NULL = tous)
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================
-- 2. INSÉRER LES TYPES PAR DÉFAUT
-- ============================================

INSERT INTO entity_types (code, name, description, icon, color, display_order, can_have_parent, allowed_parent_types) VALUES
  ('national', 'National', 'Niveau national - Entité racine', 'fas fa-flag', 'purple', 1, false, NULL),
  ('province', 'Province', 'Province - Sous-entité du niveau national', 'fas fa-map-marked-alt', 'blue', 2, true, ARRAY['national']),
  ('commune', 'Commune', 'Commune - Sous-entité d''une province', 'fas fa-city', 'green', 3, true, ARRAY['province']),
  ('service', 'Service', 'Service ou Département - Peut être sous n''importe quel niveau', 'fas fa-building', 'orange', 4, true, NULL)
ON CONFLICT (code) DO NOTHING;

-- ============================================
-- 3. MODIFIER LA TABLE entities POUR RÉFÉRENCER entity_types
-- ============================================

-- Ajouter une colonne pour référencer entity_types (optionnel, pour validation)
-- On garde aussi la colonne type pour compatibilité
ALTER TABLE entities
ADD COLUMN IF NOT EXISTS entity_type_id uuid REFERENCES entity_types(id);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_entities_type_id ON entities(entity_type_id);

-- ============================================
-- 4. SUPPRIMER LE TRIGGER EXISTANT (S'IL EXISTE)
-- ============================================

-- Supprimer le trigger s'il existe déjà (on le recréera plus tard)
DROP TRIGGER IF EXISTS trigger_validate_entity_type ON entities;

-- ============================================
-- 5. METTRE À JOUR LES ENTITÉS EXISTANTES
-- ============================================

-- Lier les entités existantes à leurs types
UPDATE entities e
SET entity_type_id = et.id
FROM entity_types et
WHERE e.type = et.code
  AND e.entity_type_id IS NULL;

-- ============================================
-- 6. CORRIGER LES ENTITÉS AVEC DES PARENTS INVALIDES
-- ============================================

-- Corriger les entités de type "national" qui ont un parent (ne devrait pas arriver)
UPDATE entities e
SET parent_id = NULL
FROM entity_types et
WHERE e.type = et.code
  AND et.code = 'national'
  AND e.parent_id IS NOT NULL
  AND et.can_have_parent = false;

-- Corriger les entités avec des types de parents non autorisés
UPDATE entities e
SET parent_id = NULL
FROM entity_types et
WHERE e.type = et.code
  AND e.parent_id IS NOT NULL
  AND et.can_have_parent = false;

-- ============================================
-- 7. CRÉER UNE FONCTION DE VALIDATION
-- ============================================

CREATE OR REPLACE FUNCTION validate_entity_type_and_parent()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_type_code text;
  v_parent_type_code text;
  v_type_config entity_types%ROWTYPE;
BEGIN
  -- Récupérer le code du type
  -- D'abord essayer avec entity_type_id, puis avec type
  IF NEW.entity_type_id IS NOT NULL THEN
    SELECT code INTO v_type_code
    FROM entity_types
    WHERE id = NEW.entity_type_id;
  END IF;
  
  -- Si pas trouvé via entity_type_id, utiliser directement NEW.type
  IF v_type_code IS NULL THEN
    v_type_code := NEW.type;
  END IF;
  
  -- Si le type est NULL, on laisse passer (pour compatibilité)
  IF v_type_code IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- Si parent_id existe, récupérer le type du parent
  IF NEW.parent_id IS NOT NULL THEN
    SELECT e.type INTO v_parent_type_code
    FROM entities e
    WHERE e.id = NEW.parent_id;
    
    -- Si le parent n'existe pas, on laisse passer (sera géré par la FK)
    IF v_parent_type_code IS NULL THEN
      RETURN NEW;
    END IF;
    
    -- Récupérer la configuration du type (si elle existe dans entity_types)
    SELECT * INTO v_type_config
    FROM entity_types
    WHERE code = v_type_code;
    
    -- Si la configuration existe, valider
    IF FOUND THEN
      -- Vérifier si ce type peut avoir un parent
      IF NOT v_type_config.can_have_parent THEN
        RAISE EXCEPTION 'Le type % ne peut pas avoir de parent', v_type_code;
      END IF;
      
      -- Vérifier si le type du parent est autorisé
      IF v_type_config.allowed_parent_types IS NOT NULL 
         AND array_length(v_type_config.allowed_parent_types, 1) > 0
         AND NOT (v_parent_type_code = ANY(v_type_config.allowed_parent_types)) THEN
        RAISE EXCEPTION 'Le type % ne peut pas avoir un parent de type %. Types autorisés: %', 
          v_type_code, v_parent_type_code, array_to_string(v_type_config.allowed_parent_types, ', ');
      END IF;
    END IF;
    -- Si la configuration n'existe pas, on laisse passer (compatibilité avec les anciennes données)
  END IF;
  
  RETURN NEW;
END;
$$;

-- ============================================
-- 8. CRÉER LE TRIGGER
-- ============================================

DROP TRIGGER IF EXISTS trigger_validate_entity_type ON entities;

CREATE TRIGGER trigger_validate_entity_type
  BEFORE INSERT OR UPDATE ON entities
  FOR EACH ROW
  EXECUTE FUNCTION validate_entity_type_and_parent();

-- ============================================
-- 9. POLITIQUES RLS
-- ============================================

ALTER TABLE entity_types ENABLE ROW LEVEL SECURITY;

-- Tous les utilisateurs authentifiés peuvent voir les types actifs
CREATE POLICY "Authenticated users can view active entity types" ON entity_types
  FOR SELECT
  USING (auth.role() = 'authenticated' AND is_active = true);

-- Seuls les admins peuvent modifier les types
CREATE POLICY "Admins can manage entity types" ON entity_types
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('admin_national', 'admin_provincial')
    )
  );

-- ============================================
-- 10. COMMENTAIRES
-- ============================================

COMMENT ON TABLE entity_types IS 'Types d''entités configurables (National, Province, Commune, Service, etc.)';
COMMENT ON COLUMN entity_types.code IS 'Code unique du type (utilisé dans la contrainte CHECK)';
COMMENT ON COLUMN entity_types.allowed_parent_types IS 'Types de parents autorisés (NULL = tous les types)';
COMMENT ON COLUMN entity_types.can_have_parent IS 'Si false, ce type ne peut pas avoir de parent (ex: National)';

