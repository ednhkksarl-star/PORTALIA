# Guide de Configuration - Mise à jour Base de Données

## Ajout de la colonne metadata pour les ordres de mission

Pour supporter tous les champs personnalisables du formulaire d'ordre de mission, vous devez ajouter une colonne `metadata` dans la table `missions`.

### SQL à exécuter dans Supabase

```sql
-- Ajouter la colonne metadata pour stocker les champs personnalisés
ALTER TABLE missions 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_missions_metadata ON missions USING gin(metadata);

-- Commentaire pour documenter la colonne
COMMENT ON COLUMN missions.metadata IS 'Champs personnalisables pour le PDF: reference_number, designated_persons, mission_fees, transport_means, signature_location, signature_date, signatory_name, signatory_title';
```

### Structure de metadata

La colonne `metadata` stockera un objet JSON avec cette structure :

```json
{
  "reference_number": "096/CAB/P/AN/2021",
  "designated_persons": [
    {
      "title": "Hon.",
      "name": "MAFUTA KABONGO Guy",
      "function": "Député national",
      "role": "Chef de la délégation"
    }
  ],
  "mission_fees": "À charge de l'Assemblée nationale",
  "transport_means": "Avion",
  "signature_location": "Kinshasa",
  "signature_date": "2021-09-17",
  "signatory_name": "MBOSO N'KODIA PWANGA Christophe",
  "signatory_title": "Pour le Ministre"
}
```

### Étapes

1. Ouvrez votre projet Supabase
2. Allez dans **SQL Editor**
3. Collez le SQL ci-dessus
4. Cliquez sur **Run**
5. Rechargez votre application

Une fois fait, le formulaire et le PDF fonctionneront avec tous les champs personnalisables !
