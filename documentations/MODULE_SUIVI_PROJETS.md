# 📊 Module de Suivi de Projets - TriGest

## Vue d'ensemble

Le module de Suivi de Projets remplace l'ancien module "Courriers" et offre une gestion complète du cycle de vie des projets avec des fonctionnalités avancées incluant l'IA, les alertes automatiques, et les rapports.

## ✅ Fonctionnalités Implémentées

### 1. **Gestion de Base des Projets**
- ✅ Création et modification de projets
- ✅ Gestion du cycle de vie (Planification → Exécution → Suivi → Clôture)
- ✅ Suivi des statuts (Brouillon, Actif, En pause, Terminé, Annulé)
- ✅ Gestion des budgets (alloué, consommé, restant)
- ✅ Suivi de la progression avec pourcentages
- ✅ Assignation de responsables et entités

### 2. **Tableau de Bord Central**
- ✅ Statistiques en temps réel :
  - Total projets, projets actifs
  - Taux d'exécution moyen
  - Risques actifs
  - Budget alloué vs consommé
  - Projets terminés
- ✅ Filtres avancés (statut, phase, recherche)
- ✅ Vue tableau avec toutes les informations clés

### 3. **Gestion des Phases**
- ✅ Création et modification de phases
- ✅ Ordre des phases
- ✅ Suivi de progression par phase
- ✅ Dates de début et fin par phase
- ✅ Statuts des phases (Non démarrée, En cours, Terminée, Bloquée)

**Composant:** `PhaseForm.js`

### 4. **Système d'Évaluations**
- ✅ Évaluation Physique (progression réelle)
- ✅ Évaluation Financière (budget utilisé vs prévu)
- ✅ Évaluation Qualitative (score qualité, critères)
- ✅ Recommandations et prochaines évaluations
- ✅ Scores globaux

**Composant:** `EvaluationForm.js`

### 5. **Gestionnaire de Risques**
- ✅ Identification des risques
- ✅ Classification par catégorie (technique, financier, opérationnel, juridique, environnemental)
- ✅ Évaluation probabilité × impact
- ✅ Calcul automatique du niveau de risque (Low, Medium, High, Critical)
- ✅ Stratégies de mitigation
- ✅ Suivi du statut de mitigation
- ✅ Responsables assignés
- ✅ Dates d'identification et de résolution

**Composant:** `RiskForm.js`

### 6. **KPI Manager**
- ✅ Création d'indicateurs de performance personnalisés
- ✅ Catégories (Délai, Coût, Qualité, Ressources, Satisfaction)
- ✅ Valeurs cibles vs actuelles
- ✅ Seuils minimum et maximum
- ✅ Calcul automatique du statut (On Track, At Risk, Off Track, Exceeded)
- ✅ Historique des mesures
- ✅ Génération d'alertes automatiques si hors piste

**Composant:** `KPIForm.js`

### 7. **Système de Preuves**
- ✅ Upload de photos
- ✅ Upload de vidéos
- ✅ Upload de documents
- ✅ Géolocalisation GPS automatique
- ✅ Description et métadonnées
- ✅ Association aux phases du projet
- ✅ Stockage sécurisé dans Supabase Storage

**Composant:** `EvidenceUpload.js`

### 8. **Rapports Automatiques**

#### Export PDF
- ✅ Rapport complet avec toutes les informations
- ✅ Graphiques de progression
- ✅ Tableaux des phases, risques, KPIs
- ✅ Format professionnel A4

#### Export Word
- ✅ Document Word compatible
- ✅ Même contenu que le PDF
- ✅ Format DOC/DOCX

#### Export Excel
- ✅ Plusieurs feuilles :
  - Vue d'ensemble
  - Phases
  - Risques
  - KPIs
  - Évaluations
- ✅ Format XLSX

**Service:** `projectReportService.js`

### 9. **Moteur IA**

#### Prédictions de Retards
- ✅ Analyse multi-facteurs :
  - Progression vs délai écoulé
  - Risques non mitigés
  - KPIs hors piste
  - Dépassement budgétaire
- ✅ Probabilité de retard (0-100%)
- ✅ Nombre de jours de retard prévu
- ✅ Date de fin prévue avec retard
- ✅ Niveau de confiance
- ✅ Facteurs considérés
- ✅ Recommandations intelligentes

#### Analyse des Risques
- ✅ Scoring automatique des risques
- ✅ Analyse de tendances
- ✅ Niveau de risque global
- ✅ Recommandations par risque
- ✅ Détection des risques en retard de résolution

**Service:** `projectAIService.js`

### 10. **Cartes Interactives**
- ✅ Intégration OpenStreetMap (gratuit, alternative à Google Maps)
- ✅ Affichage des projets sur carte
- ✅ Marqueurs colorés par statut
- ✅ Popup avec informations du projet
- ✅ Géolocalisation automatique
- ✅ Zoom et navigation
- ✅ Ajustement automatique pour voir tous les projets

**Composant:** `ProjectMap.js`

### 11. **Système d'Alertes Automatiques**

#### Alertes de Budget
- ✅ Budget dépassé (Critical)
- ✅ Budget presque épuisé > 90% (Warning)
- ✅ Dépassement budgétaire vs progression (Warning)

#### Alertes de Délais
- ✅ Délai dépassé (Critical)
- ✅ Délai critique approchant < 7 jours (Warning)
- ✅ Progression en retard vs attendue (Warning)

#### Alertes de Risques
- ✅ Risques critiques actifs (Critical)
- ✅ KPIs hors piste (Warning)

**Fonctionnalités:**
- ✅ Génération automatique d'alertes
- ✅ Marquage comme lue
- ✅ Résolution avec notes
- ✅ Notification aux utilisateurs concernés
- ✅ Vérification périodique de tous les projets

**Service:** `projectAlertService.js`

### 12. **Historique Complet**
- ✅ Log de toutes les actions sur un projet
- ✅ Qui a fait quoi et quand
- ✅ Détails des changements
- ✅ Entités liées (risques, KPIs, phases, etc.)
- ✅ Affichage chronologique

### 13. **Gestion d'Équipe**
- ✅ Assignation de membres d'équipe
- ✅ Rôles (Manager, Member, Consultant, Observer)
- ✅ Dates d'assignation
- ✅ Statut actif/inactif

## 📁 Structure des Fichiers

```
frontend/src/
├── components/
│   └── Projects/
│       ├── ProjectList.js          # Liste principale avec tableau de bord
│       ├── ProjectForm.js          # Formulaire création/modification
│       ├── ProjectDetail.js        # Vue détaillée avec tous les onglets
│       ├── PhaseForm.js            # Formulaire phases
│       ├── EvaluationForm.js       # Formulaire évaluations
│       ├── RiskForm.js             # Formulaire risques
│       ├── KPIForm.js              # Formulaire KPIs
│       ├── EvidenceUpload.js       # Upload de preuves
│       └── ProjectMap.js           # Carte interactive
│
└── services/
    ├── projectReportService.js     # Exports PDF/Word/Excel
    ├── projectAIService.js         # Prédictions IA et analyses
    └── projectAlertService.js      # Alertes automatiques

backend/supabase/
└── migration_create_projects_module.sql  # Schéma de base de données
```

## 🗄️ Schéma de Base de Données

### Tables Principales
1. **projects** - Informations principales des projets
2. **project_phases** - Phases individuelles
3. **project_evaluations** - Évaluations physique/financière/qualitative
4. **project_risks** - Gestionnaire de risques
5. **project_kpis** - Indicateurs de performance
6. **project_kpi_history** - Historique des KPIs
7. **project_alerts** - Système d'alertes
8. **project_documents** - Rapports et documents générés
9. **project_evidences** - Preuves photos/vidéos
10. **project_activity_log** - Historique des actions
11. **project_team_members** - Membres d'équipe
12. **project_ai_predictions** - Prédictions IA
13. **project_integrations** - Intégrations avec autres systèmes

## 🚀 Utilisation

### Créer un Nouveau Projet
1. Aller dans "Suivi de projets"
2. Cliquer sur "Nouveau Projet"
3. Remplir le formulaire
4. Génération automatique de référence

### Gérer les Phases
1. Ouvrir un projet
2. Aller dans l'onglet "Cycle de Vie"
3. Cliquer sur "Ajouter une Phase"
4. Remplir les informations

### Ajouter des Risques
1. Onglet "Risques"
2. Cliquer sur "Nouveau Risque"
3. Évaluer probabilité et impact
4. Le système calcule automatiquement le niveau de risque

### Générer des Rapports
Dans la vue détaillée d'un projet, boutons d'export disponibles pour PDF, Word, Excel.

### Utiliser l'IA
Les prédictions sont automatiquement calculées. Vous pouvez déclencher une analyse manuelle depuis la vue détaillée.

### Voir sur la Carte
Dans la liste des projets, un bouton permet d'afficher tous les projets sur une carte interactive.

## 📦 Dépendances à Installer

```bash
npm install xlsx
```

La bibliothèque Leaflet est chargée dynamiquement pour les cartes.

## 🔄 Prochaines Étapes Recommandées

1. **Installer les dépendances manquantes**
2. **Exécuter la migration SQL** dans Supabase
3. **Configurer Supabase Storage** pour les preuves (bucket: `project-evidences`)
4. **Tester les fonctionnalités** une par une
5. **Configurer les alertes automatiques** (cron job ou fonction serverless)
6. **Personnaliser les templates** de rapports si nécessaire

## 📝 Notes Importantes

- Le système d'alertes automatiques nécessite une tâche périodique (cron) pour vérifier tous les projets
- Les cartes utilisent OpenStreetMap (gratuit), mais peuvent être changées pour Google Maps si nécessaire
- Le moteur IA est basique et peut être amélioré avec des modèles ML plus sophistiqués
- Les exports Word sont actuellement au format HTML compatible Word (pour un vrai DOCX, utiliser la bibliothèque `docx`)

## 🎯 Conformité avec les Exigences

✅ Tableau de bord central  
✅ Gestion du cycle complet (planification, exécution, suivi, clôture)  
✅ Évaluations (physique, financière, qualitative)  
✅ Gestionnaire de risques  
✅ KPI Manager  
✅ Rapports automatiques (PDF, Word, Excel)  
✅ Système d'alertes  
✅ Intégrations sécurisées (structure prête)  
✅ Gestion des rôles utilisateurs  
✅ Moteur IA (prédictions retards, analyse risques)  
✅ Affichage: taux d'exécution, état d'avancement, budget, risques, KPIs, cartes, preuves, historique  

## 🔐 Sécurité

- Row Level Security (RLS) activé sur toutes les tables
- Politiques basées sur les rôles utilisateurs
- Validation des données côté client et serveur
- Stockage sécurisé des fichiers dans Supabase Storage

