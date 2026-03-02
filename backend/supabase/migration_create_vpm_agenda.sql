-- ============================================
-- Migration : Module Agenda du VPM
-- Objectif :
--   - Permettre au VPM, à son assistant, au Directeur de cabinet et au ParSec
--     de gérer l'agenda (emploi du temps) du VPM.
--   - Synchroniser l'agenda avec les audiences existantes.
--   - Fournir une capacité maximale de visiteurs par jour.
-- ============================================

-- Table principale : événements de l'agenda du VPM
CREATE TABLE IF NOT EXISTS vpm_agenda_events (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Date de l'événement (obligatoire)
  event_date date NOT NULL,

  -- Heure(s) (facultatif) pour les vues jour / semaine
  start_time time,
  end_time time,

  -- Informations d'affichage
  title text NOT NULL,
  description text,
  event_type text, -- ex : 'travail', 'reunion', 'deplacement', 'indisponible', etc.
  color text, -- code couleur hex ou nom Tailwind (géré côté front)

  -- Si vrai, la journée est considérée comme bloquée pour les audiences
  is_blocked boolean DEFAULT false,

  -- Capacité maximale spécifique à cet événement / cette journée (facultatif)
  max_visitors integer,

  -- Métadonnées
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Paramètres par jour : capacité maximale planifiée
CREATE TABLE IF NOT EXISTS vpm_agenda_day_settings (
  day date PRIMARY KEY,
  max_visitors integer NOT NULL DEFAULT 4,
  notes text,

  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_vpm_agenda_events_date
  ON vpm_agenda_events(event_date);

CREATE INDEX IF NOT EXISTS idx_vpm_agenda_events_blocked
  ON vpm_agenda_events(event_date, is_blocked);

CREATE INDEX IF NOT EXISTS idx_vpm_agenda_day_settings_day
  ON vpm_agenda_day_settings(day);

-- Triggers pour updated_at
CREATE OR REPLACE FUNCTION update_vpm_agenda_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_vpm_agenda_events_updated_at
  BEFORE UPDATE ON vpm_agenda_events
  FOR EACH ROW
  EXECUTE FUNCTION update_vpm_agenda_events_updated_at();

CREATE OR REPLACE FUNCTION update_vpm_agenda_day_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_vpm_agenda_day_settings_updated_at
  BEFORE UPDATE ON vpm_agenda_day_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_vpm_agenda_day_settings_updated_at();

-- ============================================
-- RLS : seuls le VPM, son assistant, le DirCab, ParSec
--       et les rôles de type "admin" peuvent gérer l'agenda
-- ============================================

ALTER TABLE vpm_agenda_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE vpm_agenda_day_settings ENABLE ROW LEVEL SECURITY;

-- Helper logique de rôle (VPM + équipe)
-- On réutilise le même filtre dans plusieurs policies.
CREATE OR REPLACE FUNCTION is_vpm_team_member(uid uuid)
RETURNS boolean
STABLE
SECURITY DEFINER
AS $$
DECLARE
  r record;
BEGIN
  SELECT p.*
  INTO r
  FROM profiles p
  WHERE p.id = uid;

  IF r IS NULL THEN
    RETURN false;
  END IF;

  -- Rôle VPM / Admin
  IF r.role IN ('admin_national', 'admin_provincial') THEN
    RETURN true;
  END IF;

  -- Assistant VPM explicite ou contenant "assistant" / "vpm"
  IF r.role = 'assistant_vpm'
     OR r.role ILIKE '%assistant%'
     OR r.role ILIKE '%vpm%' THEN
    RETURN true;
  END IF;

  -- Directeur de cabinet, ParSec (basé sur le code de rôle)
  IF r.role ILIKE '%directeur%' OR r.role ILIKE '%dircab%' THEN
    RETURN true;
  END IF;

  IF r.role ILIKE '%parsec%' OR r.role ILIKE '%sec_particulier%' THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$ LANGUAGE plpgsql;

-- Lecture de l'agenda pour l'équipe VPM
CREATE POLICY "VPM team can view agenda events"
ON vpm_agenda_events
FOR SELECT
USING (
  auth.role() = 'authenticated'
  AND is_vpm_team_member(auth.uid())
);

CREATE POLICY "VPM team can manage agenda events"
ON vpm_agenda_events
FOR ALL
USING (
  auth.role() = 'authenticated'
  AND is_vpm_team_member(auth.uid())
)
WITH CHECK (
  auth.role() = 'authenticated'
  AND is_vpm_team_member(auth.uid())
);

CREATE POLICY "VPM team can view day settings"
ON vpm_agenda_day_settings
FOR SELECT
USING (
  auth.role() = 'authenticated'
  AND is_vpm_team_member(auth.uid())
);

CREATE POLICY "VPM team can manage day settings"
ON vpm_agenda_day_settings
FOR ALL
USING (
  auth.role() = 'authenticated'
  AND is_vpm_team_member(auth.uid())
)
WITH CHECK (
  auth.role() = 'authenticated'
  AND is_vpm_team_member(auth.uid())
);

-- Commentaires pour la documentation
COMMENT ON TABLE vpm_agenda_events IS 'Événements de l''agenda du VPM (réunions, déplacements, indisponibilités, etc.)';
COMMENT ON COLUMN vpm_agenda_events.is_blocked IS 'Si vrai, la journée est bloquée pour les audiences (indisponible)';
COMMENT ON TABLE vpm_agenda_day_settings IS 'Capacité maximale de visiteurs par jour pour le VPM';


