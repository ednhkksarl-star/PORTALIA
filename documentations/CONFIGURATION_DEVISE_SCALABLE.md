# 💱 Configuration des Devises Scalables - TriGest

## Vue d'ensemble

Le système supporte maintenant plusieurs devises (CDF et USD) pour les budgets des ordres de mission et des projets. La devise est stockée avec chaque budget et affichée automatiquement.

## ✅ Modifications Effectuées

### 1. **Base de Données**
- ✅ Ajout du champ `budget_currency` dans la table `missions`
- ✅ Ajout du champ `budget_currency` dans la table `projects`
- ✅ Ajout du champ `financial_currency` dans la table `project_evaluations`
- ✅ Migration SQL créée : `backend/supabase/migration_add_currency_support.sql`

### 2. **Utilitaire de Formatage**
- ✅ Création de `frontend/src/utils/currencyFormatter.js`
- ✅ Fonction `formatCurrency()` pour formater les montants avec la devise
- ✅ Support CDF et USD avec formatage approprié
- ✅ Fonctions utilitaires pour conversion et symboles

### 3. **Formulaires**
- ✅ **MissionForm** : Ajout du sélecteur de devise pour le budget estimé
- ✅ **ProjectForm** : Ajout du sélecteur de devise pour le budget alloué
- ✅ Valeur par défaut : CDF

### 4. **Affichages Mis à Jour**
- ✅ **ProjectList** : Affichage des budgets avec la devise du projet
- ✅ **ProjectDetail** : Affichage des budgets avec la devise
- ✅ Utilisation de `formatCurrency()` partout

## 🚀 Installation

### Étape 1 : Exécuter la Migration SQL

Dans Supabase, exécutez le fichier :
```sql
backend/supabase/migration_add_currency_support.sql
```

Ou exécutez directement dans l'éditeur SQL de Supabase :

```sql
-- Pour Missions
ALTER TABLE missions 
ADD COLUMN IF NOT EXISTS budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF';

-- Pour Projects
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF';

-- Pour Évaluations Financières
ALTER TABLE project_evaluations 
ADD COLUMN IF NOT EXISTS financial_currency text CHECK (financial_currency IN ('CDF', 'USD')) DEFAULT 'CDF';
```

### Étape 2 : Mettre à Jour les Données Existantes (Optionnel)

Si vous avez des données existantes, elles auront automatiquement CDF comme devise par défaut. Si vous voulez changer certaines :

```sql
-- Changer une mission spécifique en USD
UPDATE missions 
SET budget_currency = 'USD' 
WHERE id = 'votre-id-mission';

-- Changer un projet spécifique en USD
UPDATE projects 
SET budget_currency = 'USD' 
WHERE id = 'votre-id-projet';
```

## 📝 Utilisation

### Dans les Formulaires

#### Ordre de Mission
1. Ouvrir le formulaire de création/modification d'ordre de mission
2. Dans la section "Frais et Transport"
3. Le champ Budget Estimé a maintenant un sélecteur de devise à côté
4. Choisir CDF ou USD

#### Projet
1. Ouvrir le formulaire de création/modification de projet
2. Dans la section "Budget et classification"
3. Le champ Budget Alloué a maintenant un sélecteur de devise
4. Choisir CDF ou USD

### Dans l'Affichage

Les budgets sont automatiquement formatés avec :
- **CDF** : Format français, pas de décimales (ex: 1 000 000 CDF)
- **USD** : Format américain, avec 2 décimales (ex: $1,000.00)

### Formatage dans le Code

```javascript
import { formatCurrency } from '../../utils/currencyFormatter';

// Formater un montant
formatCurrency(1000000, 'CDF')  // "1 000 000 CDF"
formatCurrency(1000, 'USD')      // "$1,000.00"

// Utiliser la devise du projet
formatCurrency(project.budget_allocated, project.budget_currency || 'CDF')
```

## 🔄 Conversion de Devise (Optionnel)

L'utilitaire inclut une fonction de conversion basique :

```javascript
import { convertCurrency } from '../../utils/currencyFormatter';

// Convertir USD en CDF (taux par défaut: 1 USD = 2800 CDF)
convertCurrency(100, 'USD', 'CDF')  // 280000

// Convertir CDF en USD
convertCurrency(280000, 'CDF', 'USD')  // 100

// Utiliser un taux personnalisé
convertCurrency(100, 'USD', 'CDF', 3000)  // 300000
```

⚠️ **Note** : Pour un vrai système de conversion, il faudrait intégrer un service de taux de change en temps réel.

## 📊 Structure des Données

### Table `missions`
```sql
budget_estimated numeric,
budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF'
```

### Table `projects`
```sql
budget_allocated numeric,
budget_consumed numeric,
budget_currency text CHECK (budget_currency IN ('CDF', 'USD')) DEFAULT 'CDF'
```

### Table `project_evaluations`
```sql
financial_budget_used numeric,
financial_budget_planned numeric,
financial_currency text CHECK (financial_currency IN ('CDF', 'USD')) DEFAULT 'CDF'
```

## 🎯 Exemples d'Affichage

### CDF (Franc Congolais)
- 1 000 000 CDF
- 550 000 CDF
- Pas de décimales

### USD (Dollar US)
- $1,000.00
- $550.50
- 2 décimales

## 🔮 Extensions Futures Possibles

1. **Ajouter plus de devises** : EUR, XAF, etc.
2. **Taux de change automatiques** : Intégration API de taux de change
3. **Conversion automatique** : Bouton pour convertir entre devises
4. **Historique des taux** : Stocker les taux de change utilisés
5. **Rapports multi-devises** : Regrouper les budgets par devise dans les exports

## 📝 Notes Importantes

- ✅ Les devises existantes (sans champ currency) auront automatiquement CDF par défaut
- ✅ La devise est stockée avec chaque budget, permettant des projets en devises différentes
- ✅ Le formatage est automatique selon la devise choisie
- ✅ Pour ajouter d'autres devises, modifier le CHECK constraint dans la migration SQL

## ✅ Vérification

Pour vérifier que tout fonctionne :

1. ✅ Créer un ordre de mission avec budget en USD
2. ✅ Créer un projet avec budget en CDF
3. ✅ Vérifier que les devises s'affichent correctement dans les listes
4. ✅ Vérifier que les devises s'affichent correctement dans les détails

Tous les budgets sont maintenant scalables et peuvent être en CDF ou USD ! 🎉

