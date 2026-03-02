/**
 * Service IA pour les prédictions et analyses de projets
 * Moteur de prédiction de retards et analyse des risques
 */

import { supabase } from './supabase';

/**
 * Analyse un projet et prédit les retards potentiels
 */
export const predictProjectDelays = async (project) => {
    try {
        // Vérifier que le projet a un ID
        if (!project || !project.id) {
            throw new Error('Projet invalide: ID manquant');
        }

        // Récupérer les données du projet
        const { data: phases } = await supabase
            .from('project_phases')
            .select('*')
            .eq('project_id', project.id)
            .order('phase_order');

        // Récupérer tous les risques, puis filtrer côté client pour éviter les erreurs
        const { data: allRisks, error: risksError } = await supabase
            .from('project_risks')
            .select('*')
            .eq('project_id', project.id);
        
        // Filtrer les risques non mitigés (gérer les cas où mitigation_status peut être null)
        const risks = (allRisks || []).filter(r => r.mitigation_status !== 'mitigated');
        
        if (risksError && risksError.code !== 'PGRST116') { // Ignorer l'erreur si la table n'existe pas
            console.warn('Erreur lors de la récupération des risques:', risksError);
        }

        const { data: kpis } = await supabase
            .from('project_kpis')
            .select('*')
            .eq('project_id', project.id);

        // Calculer la probabilité de retard basée sur plusieurs facteurs
        let delayProbability = 0;
        let predictedDelayDays = 0;
        const factors = [];

        // Facteur 1: Progression vs délai écoulé
        if (project.start_date && project.planned_end_date) {
            const startDate = new Date(project.start_date);
            const endDate = new Date(project.planned_end_date);
            const today = new Date();
            const totalDays = (endDate - startDate) / (1000 * 60 * 60 * 24);
            const elapsedDays = (today - startDate) / (1000 * 60 * 60 * 24);
            const expectedProgress = (elapsedDays / totalDays) * 100;
            const actualProgress = project.progress_percentage || 0;

            if (actualProgress < expectedProgress) {
                const lag = expectedProgress - actualProgress;
                delayProbability += Math.min(lag / 10, 50); // Max 50%
                factors.push({
                    factor: 'Retard de progression',
                    impact: lag > 20 ? 'high' : lag > 10 ? 'medium' : 'low',
                    description: `Progression réelle: ${actualProgress.toFixed(1)}%, attendue: ${expectedProgress.toFixed(1)}%`
                });

                // Prédire le nombre de jours de retard
                if (totalDays > 0) {
                    predictedDelayDays = Math.ceil((lag / 100) * totalDays);
                }
            }
        }

        // Facteur 2: Risques non mitigés
        const criticalRisks = risks.filter(r => r.risk_level === 'critical').length;
        const highRisks = risks.filter(r => r.risk_level === 'high').length;
        
        delayProbability += criticalRisks * 15; // Chaque risque critique ajoute 15%
        delayProbability += highRisks * 8; // Chaque risque élevé ajoute 8%

        if (criticalRisks > 0 || highRisks > 0) {
            factors.push({
                factor: 'Risques actifs',
                impact: criticalRisks > 0 ? 'critical' : 'high',
                description: `${criticalRisks} risque(s) critique(s), ${highRisks} risque(s) élevé(s)`
            });
        }

        // Facteur 3: KPIs hors piste
        const offTrackKPIs = kpis.filter(k => k.status === 'off_track').length;
        const atRiskKPIs = kpis.filter(k => k.status === 'at_risk').length;

        delayProbability += offTrackKPIs * 10;
        delayProbability += atRiskKPIs * 5;

        if (offTrackKPIs > 0 || atRiskKPIs > 0) {
            factors.push({
                factor: 'KPIs hors piste',
                impact: offTrackKPIs > 0 ? 'high' : 'medium',
                description: `${offTrackKPIs} KPI(s) hors piste, ${atRiskKPIs} KPI(s) à risque`
            });
        }

        // Facteur 4: Budget consommé vs progression
        if (project.budget_allocated > 0 && project.budget_consumed > 0) {
            const budgetProgress = (project.budget_consumed / project.budget_allocated) * 100;
            const workProgress = project.progress_percentage || 0;

            if (budgetProgress > workProgress + 20) {
                delayProbability += 20;
                factors.push({
                    factor: 'Dépassement budgétaire',
                    impact: 'high',
                    description: `Budget consommé: ${budgetProgress.toFixed(1)}%, Travail réalisé: ${workProgress.toFixed(1)}%`
                });
            }
        }

        // Limiter la probabilité à 100%
        delayProbability = Math.min(delayProbability, 100);
        const confidence = Math.max(70 - (factors.length * 5), 30); // Plus de facteurs = moins de confiance

        // Date prévue de fin avec retard
        let predictedEndDate = null;
        if (project.planned_end_date && predictedDelayDays > 0) {
            const plannedEnd = new Date(project.planned_end_date);
            plannedEnd.setDate(plannedEnd.getDate() + predictedDelayDays);
            predictedEndDate = plannedEnd.toISOString().split('T')[0];
        }

        // NOTE: La sauvegarde dans project_ai_predictions est désactivée pour éviter les erreurs
        // La table peut ne pas exister ou avoir des permissions RLS restrictives
        // L'analyse fonctionne parfaitement sans sauvegarde
        // Pour activer la sauvegarde, exécutez d'abord la migration SQL et configurez les permissions RLS

        return {
            delayProbability: Math.round(delayProbability),
            predictedDelayDays,
            predictedEndDate,
            confidence,
            factors,
            recommendation: delayProbability > 70 
                ? 'Action immédiate requise pour éviter les retards'
                : delayProbability > 40
                ? 'Attention nécessaire, surveiller les indicateurs'
                : 'Projet dans les temps, continuer la surveillance'
        };
    } catch (error) {
        console.error('Error predicting delays:', error);
        throw error;
    }
};

/**
 * Analyse les risques d'un projet avec l'IA
 */
export const analyzeProjectRisks = async (project) => {
    try {
        // Vérifier que le projet a un ID
        if (!project || !project.id) {
            throw new Error('Projet invalide: ID manquant');
        }

        // Récupérer tous les risques du projet
        const { data: risks } = await supabase
            .from('project_risks')
            .select('*')
            .eq('project_id', project.id);

        // Récupérer l'historique du projet
        const { data: activityLog } = await supabase
            .from('project_activity_log')
            .select('*')
            .eq('project_id', project.id)
            .order('created_at', { ascending: false })
            .limit(50);

        // Analyser chaque risque
        const riskAnalysis = risks.map(risk => {
            let riskScore = 0;
            const recommendations = [];

            // Calculer le score de risque basé sur probabilité et impact
            const probabilityScores = { low: 1, medium: 2, high: 3, critical: 4 };
            const impactScores = { low: 1, medium: 2, high: 3, critical: 4 };

            riskScore = (probabilityScores[risk.probability] || 1) * (impactScores[risk.impact] || 1);

            // Recommandations basées sur le type de risque
            if (risk.risk_category === 'financier' && risk.mitigation_status === 'identified') {
                recommendations.push('Mettre en place un budget de contingence');
            }

            if (risk.risk_category === 'technique' && risk.risk_level === 'high') {
                recommendations.push('Consulter des experts techniques');
            }

            if (risk.mitigation_status === 'identified' && riskScore >= 9) {
                recommendations.push('Urgence: Mettre en place un plan de mitigation immédiat');
            }

            // Vérifier si le risque est en retard de résolution
            if (risk.expected_resolution_date) {
                const expectedDate = new Date(risk.expected_resolution_date);
                const today = new Date();
                if (expectedDate < today && risk.mitigation_status !== 'mitigated') {
                    recommendations.push('ATTENTION: Date de résolution dépassée');
                    riskScore += 2;
                }
            }

            return {
                risk_id: risk.id,
                risk_title: risk.risk_title,
                risk_score: riskScore,
                current_level: risk.risk_level,
                recommendations,
                urgency: riskScore >= 12 ? 'critical' : riskScore >= 8 ? 'high' : riskScore >= 4 ? 'medium' : 'low'
            };
        });

        // Analyser les tendances de risque
        const criticalRisksCount = risks.filter(r => r.risk_level === 'critical').length;
        const unmitigatedRisksCount = risks.filter(r => r.mitigation_status === 'identified').length;

        // Générer une prédiction de risque global
        const overallRiskLevel = criticalRisksCount > 0 ? 'critical' :
                                 unmitigatedRisksCount > 3 ? 'high' :
                                 unmitigatedRisksCount > 1 ? 'medium' : 'low';

        const overallRecommendations = [];
        if (criticalRisksCount > 0) {
            overallRecommendations.push('Action immédiate requise sur les risques critiques');
        }
        if (unmitigatedRisksCount > 3) {
            overallRecommendations.push('Trop de risques non mitigés, prioriser les actions');
        }

        // NOTE: La sauvegarde dans project_ai_predictions est désactivée pour éviter les erreurs
        // La table peut ne pas exister ou avoir des permissions RLS restrictives
        // L'analyse fonctionne parfaitement sans sauvegarde
        // Pour activer la sauvegarde, exécutez d'abord la migration SQL et configurez les permissions RLS

        return {
            overallRiskLevel,
            riskAnalysis,
            overallRecommendations,
            summary: {
                totalRisks: risks.length,
                criticalRisks: criticalRisksCount,
                unmitigatedRisks: unmitigatedRisksCount,
                averageRiskScore: riskAnalysis.length > 0 
                    ? riskAnalysis.reduce((sum, r) => sum + r.risk_score, 0) / riskAnalysis.length 
                    : 0
            }
        };
    } catch (error) {
        console.error('Error analyzing risks:', error);
        throw error;
    }
};

/**
 * Génère des recommandations intelligentes pour un projet
 */
export const generateSmartRecommendations = async (project) => {
    const recommendations = [];

    // Analyser les retards
    const delayPrediction = await predictProjectDelays(project);
    if (delayPrediction.delayProbability > 50) {
        recommendations.push({
            type: 'delay',
            priority: delayPrediction.delayProbability > 70 ? 'critical' : 'high',
            title: 'Risque de retard détecté',
            message: delayPrediction.recommendation,
            action: 'Revoir le planning et accélérer les phases critiques'
        });
    }

    // Analyser les risques
    const riskAnalysis = await analyzeProjectRisks(project);
    if (riskAnalysis.overallRiskLevel === 'critical' || riskAnalysis.overallRiskLevel === 'high') {
        recommendations.push({
            type: 'risk',
            priority: riskAnalysis.overallRiskLevel,
            title: 'Niveau de risque élevé',
            message: riskAnalysis.overallRecommendations.join('; '),
            action: 'Prioriser la mitigation des risques critiques'
        });
    }

    // Analyser le budget
    if (project.budget_allocated > 0 && project.budget_consumed > 0) {
        const budgetUsage = (project.budget_consumed / project.budget_allocated) * 100;
        const workProgress = project.progress_percentage || 0;

        if (budgetUsage > workProgress + 30) {
            recommendations.push({
                type: 'budget',
                priority: 'high',
                title: 'Dépassement budgétaire',
                message: `Le budget est consommé à ${budgetUsage.toFixed(1)}% alors que seulement ${workProgress.toFixed(1)}% du travail est réalisé`,
                action: 'Réviser le budget et identifier les dépassements'
            });
        }
    }

    return recommendations;
};

