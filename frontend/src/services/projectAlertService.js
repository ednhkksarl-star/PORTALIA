/**
 * Service de gestion des alertes automatiques pour les projets
 * Surveille budget, délais, risques et génère des alertes automatiquement
 */

import { supabase } from './supabase';
import { formatCurrency } from '../utils/currencyFormatter';

/**
 * Vérifie et génère les alertes automatiques pour un projet
 */
export const checkAndGenerateAlerts = async (project) => {
    const alerts = [];

    // Alerte 1: Budget dépassé ou à risque
    if (project.budget_allocated > 0 && project.budget_consumed > 0) {
        const budgetUsage = (project.budget_consumed / project.budget_allocated) * 100;
        const workProgress = project.progress_percentage || 0;

        const currency = project.budget_currency || 'CDF';
        if (budgetUsage >= 100) {
            alerts.push({
                alert_type: 'budget',
                alert_level: 'critical',
                alert_title: 'Budget Dépassé',
                alert_message: `Le budget alloué a été dépassé. Budget consommé: ${formatCurrency(project.budget_consumed, currency, { maximumFractionDigits: 0 })} sur ${formatCurrency(project.budget_allocated, currency, { maximumFractionDigits: 0 })}.`,
                related_entity_type: 'project',
                related_entity_id: project.id
            });
        } else if (budgetUsage >= 90) {
            alerts.push({
                alert_type: 'budget',
                alert_level: 'warning',
                alert_title: 'Budget Presque Épuisé',
                alert_message: `Le budget est utilisé à ${budgetUsage.toFixed(1)}% (${formatCurrency(project.budget_consumed, currency, { maximumFractionDigits: 0 })} sur ${formatCurrency(project.budget_allocated, currency, { maximumFractionDigits: 0 })}). Attention!`,
                related_entity_type: 'project',
                related_entity_id: project.id
            });
        } else if (budgetUsage > workProgress + 30) {
            alerts.push({
                alert_type: 'budget',
                alert_level: 'warning',
                alert_title: 'Dépassement Budgétaire vs Progression',
                alert_message: `Le budget est consommé à ${budgetUsage.toFixed(1)}% alors que seulement ${workProgress.toFixed(1)}% du travail est réalisé.`,
                related_entity_type: 'project',
                related_entity_id: project.id
            });
        }
    }

    // Alerte 2: Délais dépassés ou à risque
    if (project.planned_end_date) {
        const endDate = new Date(project.planned_end_date);
        const today = new Date();
        const daysRemaining = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
        const progress = project.progress_percentage || 0;

        if (daysRemaining < 0) {
            alerts.push({
                alert_type: 'deadline',
                alert_level: 'critical',
                alert_title: 'Délai Dépassé',
                alert_message: `La date de fin prévue (${new Date(project.planned_end_date).toLocaleDateString('fr-FR')}) est dépassée de ${Math.abs(daysRemaining)} jour(s). Progression actuelle: ${progress}%.`,
                related_entity_type: 'project',
                related_entity_id: project.id
            });
        } else if (daysRemaining <= 7 && progress < 90) {
            alerts.push({
                alert_type: 'deadline',
                alert_level: 'warning',
                alert_title: 'Délai Critique Approchant',
                alert_message: `Il reste ${daysRemaining} jour(s) avant la date de fin prévue. Progression actuelle: ${progress}%.`,
                related_entity_type: 'project',
                related_entity_id: project.id
            });
        }

        // Calculer si le projet est en retard par rapport à la progression attendue
        if (project.start_date) {
            const startDate = new Date(project.start_date);
            const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
            const elapsedDays = Math.ceil((today - startDate) / (1000 * 60 * 60 * 24));
            const expectedProgress = totalDays > 0 ? (elapsedDays / totalDays) * 100 : 0;

            if (progress < expectedProgress - 10) {
                alerts.push({
                    alert_type: 'delay',
                    alert_level: 'warning',
                    alert_title: 'Progression en Retard',
                    alert_message: `La progression réelle (${progress}%) est en retard par rapport à la progression attendue (${expectedProgress.toFixed(1)}%).`,
                    related_entity_type: 'project',
                    related_entity_id: project.id
                });
            }
        }
    }

    // Alerte 3: Risques critiques
    const { data: risks } = await supabase
        .from('project_risks')
        .select('*')
        .eq('project_id', project.id)
        .eq('risk_level', 'critical')
        .neq('mitigation_status', 'mitigated');

    if (risks && risks.length > 0) {
        alerts.push({
            alert_type: 'risk',
            alert_level: 'critical',
            alert_title: `${risks.length} Risque(s) Critique(s) Actif(s)`,
            alert_message: `Il y a ${risks.length} risque(s) critique(s) non mitigé(s) qui nécessitent une attention immédiate.`,
            related_entity_type: 'risk',
            related_entity_id: risks[0].id // Lier à un risque spécifique
        });
    }

    // Alerte 4: KPIs hors piste
    const { data: kpis } = await supabase
        .from('project_kpis')
        .select('*')
        .eq('project_id', project.id)
        .eq('status', 'off_track');

    if (kpis && kpis.length > 0) {
        alerts.push({
            alert_type: 'kpi',
            alert_level: 'warning',
            alert_title: `${kpis.length} KPI(s) Hors Piste`,
            alert_message: `${kpis.length} indicateur(s) de performance sont hors piste et nécessitent une action.`,
            related_entity_type: 'kpi',
            related_entity_id: kpis[0].id
        });
    }

    // Insérer les alertes dans la base de données
    if (alerts.length > 0) {
        // Supprimer les alertes similaires existantes pour éviter les doublons
        for (const alert of alerts) {
            const { data: existing } = await supabase
                .from('project_alerts')
                .select('id')
                .eq('project_id', project.id)
                .eq('alert_type', alert.alert_type)
                .eq('alert_level', alert.alert_level)
                .eq('resolved', false)
                .single();

            if (!existing) {
                await supabase.from('project_alerts').insert([{
                    ...alert,
                    project_id: project.id,
                    resolved: false,
                    is_read: false
                }]);
            }
        }
    }

    return alerts;
};

/**
 * Vérifie tous les projets actifs et génère les alertes
 */
export const checkAllProjectsForAlerts = async () => {
    try {
        const { data: projects } = await supabase
            .from('projects')
            .select('*')
            .in('status', ['active', 'on_hold']);

        if (!projects) return [];

        const allAlerts = [];
        for (const project of projects) {
            const alerts = await checkAndGenerateAlerts(project);
            allAlerts.push(...alerts);
        }

        return allAlerts;
    } catch (error) {
        console.error('Error checking all projects for alerts:', error);
        throw error;
    }
};

/**
 * Marque une alerte comme lue
 */
export const markAlertAsRead = async (alertId, userId) => {
    try {
        await supabase
            .from('project_alerts')
            .update({
                is_read: true,
                read_at: new Date().toISOString(),
                read_by: userId
            })
            .eq('id', alertId);
    } catch (error) {
        console.error('Error marking alert as read:', error);
        throw error;
    }
};

/**
 * Résout une alerte
 */
export const resolveAlert = async (alertId, userId, resolutionNotes) => {
    try {
        await supabase
            .from('project_alerts')
            .update({
                resolved: true,
                resolved_at: new Date().toISOString(),
                resolved_by: userId,
                resolution_notes: resolutionNotes
            })
            .eq('id', alertId);
    } catch (error) {
        console.error('Error resolving alert:', error);
        throw error;
    }
};

/**
 * Surveille un projet en continu (à appeler périodiquement)
 */
export const monitorProject = async (projectId) => {
    try {
        const { data: project } = await supabase
            .from('projects')
            .select('*')
            .eq('id', projectId)
            .single();

        if (!project) return;

        return await checkAndGenerateAlerts(project);
    } catch (error) {
        console.error('Error monitoring project:', error);
        throw error;
    }
};

