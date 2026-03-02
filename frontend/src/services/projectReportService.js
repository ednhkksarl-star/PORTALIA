import html2pdf from 'html2pdf.js';
import * as XLSX from 'xlsx';
import { supabase as supabaseClient } from './supabase';
import { formatCurrency } from '../utils/currencyFormatter';

/**
 * Service de génération de rapports pour les projets
 * Supporte PDF, Word et Excel
 */

/**
 * Génère un rapport PDF complet d'un projet
 */
export const generateProjectPDF = async (project, relatedData) => {
    let element = null;
    try {
        const { phases, evaluations, risks, kpis, evidences, activityLog } = relatedData;

        // Créer le HTML du rapport
        const html = generateProjectHTML(project, relatedData);

        // Créer un élément temporaire avec meilleure configuration
        element = document.createElement('div');
        element.innerHTML = html;
        
        // Style pour rendre l'élément visible mais hors écran
        element.style.width = '794px'; // 210mm en pixels à 96dpi
        element.style.minHeight = '1123px'; // 297mm en pixels
        element.style.position = 'absolute';
        element.style.top = '0';
        element.style.left = '0';
        element.style.backgroundColor = '#ffffff';
        element.style.padding = '40px';
        element.style.zIndex = '9999';
        element.style.visibility = 'visible';
        element.style.opacity = '1';
        element.style.display = 'block';
        element.style.overflow = 'visible';
        
        document.body.appendChild(element);

        // Attendre que le DOM soit complètement rendu
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Vérifier que l'élément a du contenu
        const actualHeight = element.scrollHeight;
        console.log('Hauteur du contenu PDF:', actualHeight);

        const opt = {
            margin: [10, 10, 10, 10],
            filename: `Rapport_Projet_${project.reference_number.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2,
                useCORS: true,
                logging: false,
                letterRendering: true,
                allowTaint: true,
                backgroundColor: '#ffffff',
                width: 794,
                height: Math.max(actualHeight, 1123),
                windowWidth: 794,
                windowHeight: Math.max(actualHeight, 1123),
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0
            },
            jsPDF: { 
                unit: 'mm', 
                format: 'a4', 
                orientation: 'portrait',
                compress: true
            },
            pagebreak: { 
                mode: ['css'],
                avoid: ['.section']
            }
        };

        await html2pdf().set(opt).from(element).save();

        // Enregistrer le document dans la base (optionnel)
        try {
            await saveReportToDatabase(project.id, 'report_pdf', opt.filename);
        } catch (dbError) {
            console.warn('Erreur lors de la sauvegarde en base:', dbError);
        }

        // Nettoyer
        if (element && element.parentNode) {
            document.body.removeChild(element);
        }
    } catch (error) {
        console.error('Error generating PDF:', error);
        // Nettoyer en cas d'erreur
        if (element && element.parentNode) {
            try {
                document.body.removeChild(element);
            } catch (cleanupError) {
                console.warn('Erreur lors du nettoyage:', cleanupError);
            }
        }
        throw error;
    }
};

/**
 * Génère un rapport Word (DOCX) d'un projet
 */
export const generateProjectWord = async (project, relatedData) => {
    try {
        // Créer le contenu du document
        const content = generateProjectWordContent(project, relatedData);

        // Convertir en blob et télécharger
        const blob = new Blob([content], { 
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Rapport_Projet_${project.reference_number.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.docx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        // Pour un vrai DOCX, il faudrait utiliser une bibliothèque comme docx
        // Pour l'instant, on génère un HTML qui peut être ouvert dans Word
        const htmlContent = generateProjectHTML(project, relatedData);
        const htmlBlob = new Blob([htmlContent], { type: 'application/msword' });
        const htmlUrl = window.URL.createObjectURL(htmlBlob);
        const htmlLink = document.createElement('a');
        htmlLink.href = htmlUrl;
        htmlLink.download = `Rapport_Projet_${project.reference_number.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.doc`;
        document.body.appendChild(htmlLink);
        htmlLink.click();
        document.body.removeChild(htmlLink);
        window.URL.revokeObjectURL(htmlUrl);

        await saveReportToDatabase(project.id, 'report_word', htmlLink.download);
    } catch (error) {
        console.error('Error generating Word document:', error);
        throw error;
    }
};

/**
 * Génère un rapport Excel d'un projet
 */
export const generateProjectExcel = async (project, relatedData) => {
    try {
        const workbook = XLSX.utils.book_new();

        // Feuille 1: Vue d'ensemble
        const overviewData = [
            ['Rapport de Projet'],
            [''],
            ['Informations Générales'],
            ['Référence', project.reference_number],
            ['Titre', project.title],
            ['Description', project.description || ''],
            ['Phase', project.lifecycle_stage],
            ['Statut', project.status],
            ['Date de Début', project.start_date || ''],
            ['Date de Fin Prévue', project.planned_end_date || ''],
            ['Budget Alloué', formatCurrency(project.budget_allocated || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })],
            ['Budget Consommé', formatCurrency(project.budget_consumed || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })],
            ['Progression', `${project.progress_percentage || 0}%`]
        ];
        const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
        XLSX.utils.book_append_sheet(workbook, overviewSheet, 'Vue d\'ensemble');

        // Feuille 2: Phases
        if (relatedData.phases && relatedData.phases.length > 0) {
            const phasesData = [
                ['Phase', 'Ordre', 'Début', 'Fin', 'Statut', 'Progression (%)']
            ];
            relatedData.phases.forEach(phase => {
                phasesData.push([
                    phase.phase_name,
                    phase.phase_order,
                    phase.start_date || '',
                    phase.end_date || '',
                    phase.status,
                    phase.progress_percentage || 0
                ]);
            });
            const phasesSheet = XLSX.utils.aoa_to_sheet(phasesData);
            XLSX.utils.book_append_sheet(workbook, phasesSheet, 'Phases');
        }

        // Feuille 3: Risques
        if (relatedData.risks && relatedData.risks.length > 0) {
            const risksData = [
                ['Titre', 'Catégorie', 'Probabilité', 'Impact', 'Niveau', 'Statut', 'Date Identification']
            ];
            relatedData.risks.forEach(risk => {
                risksData.push([
                    risk.risk_title,
                    risk.risk_category,
                    risk.probability,
                    risk.impact,
                    risk.risk_level,
                    risk.mitigation_status,
                    risk.identified_date || ''
                ]);
            });
            const risksSheet = XLSX.utils.aoa_to_sheet(risksData);
            XLSX.utils.book_append_sheet(workbook, risksSheet, 'Risques');
        }

        // Feuille 4: KPIs
        if (relatedData.kpis && relatedData.kpis.length > 0) {
            const kpisData = [
                ['Nom', 'Catégorie', 'Unité', 'Cible', 'Actuel', 'Statut']
            ];
            relatedData.kpis.forEach(kpi => {
                kpisData.push([
                    kpi.kpi_name,
                    kpi.kpi_category,
                    kpi.measurement_unit || '',
                    kpi.target_value || 0,
                    kpi.current_value || 0,
                    kpi.status
                ]);
            });
            const kpisSheet = XLSX.utils.aoa_to_sheet(kpisData);
            XLSX.utils.book_append_sheet(workbook, kpisSheet, 'KPIs');
        }

        // Feuille 5: Évaluations
        if (relatedData.evaluations && relatedData.evaluations.length > 0) {
            const evaluationsData = [
                ['Type', 'Date', 'Score Global', 'Recommandations']
            ];
            relatedData.evaluations.forEach(evaluation => {
                evaluationsData.push([
                    evaluation.evaluation_type,
                    evaluation.evaluation_date || '',
                    evaluation.overall_score || '',
                    evaluation.recommendations || ''
                ]);
            });
            const evaluationsSheet = XLSX.utils.aoa_to_sheet(evaluationsData);
            XLSX.utils.book_append_sheet(workbook, evaluationsSheet, 'Évaluations');
        }

        // Générer et télécharger le fichier
        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Rapport_Projet_${project.reference_number.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.xlsx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        await saveReportToDatabase(project.id, 'report_excel', link.download);
    } catch (error) {
        console.error('Error generating Excel file:', error);
        throw error;
    }
};

/**
 * Génère le HTML pour le rapport PDF/Word
 */
const generateProjectHTML = (project, relatedData) => {
    const { phases, evaluations, risks, kpis, evidences, activityLog } = relatedData;
    const currency = project.budget_currency || 'CDF';
    
    // Fonction pour formater la devise (utilise formatCurrency pour cohérence)
    const formatCurrencyValue = (amount, curr) => {
        if (!amount && amount !== 0) return 'N/A';
        return formatCurrency(amount, curr, { maximumFractionDigits: 0 });
    };
    
    // Échapper les caractères spéciaux pour éviter les problèmes de sécurité
    const escapeHtml = (text) => {
        if (!text && text !== 0) return 'N/A';
        const str = String(text);
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };
    
    return `
        <style>
            .pdf-report { font-family: Arial, sans-serif; font-size: 12px; line-height: 1.6; color: #333; }
            .pdf-report h1 { color: #00A896; border-bottom: 3px solid #00A896; padding-bottom: 10px; margin-bottom: 20px; }
            .pdf-report h2 { color: #333; margin-top: 30px; margin-bottom: 15px; border-bottom: 2px solid #ddd; padding-bottom: 5px; }
            .pdf-report h3 { color: #666; margin-top: 20px; margin-bottom: 10px; }
            .pdf-report table { width: 100%; border-collapse: collapse; margin: 15px 0; }
            .pdf-report th, .pdf-report td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .pdf-report th { background-color: #00A896; color: white; font-weight: bold; }
            .pdf-report .section { margin: 20px 0; page-break-inside: avoid; }
            .pdf-report .info-row { margin: 10px 0; }
            .pdf-report .label { font-weight: bold; display: inline-block; width: 180px; }
            .pdf-report .progress-bar { width: 100%; height: 20px; background-color: #f0f0f0; border-radius: 10px; overflow: hidden; margin: 10px 0; }
            .pdf-report .progress-fill { height: 100%; background-color: #00A896; text-align: center; color: white; line-height: 20px; font-size: 11px; }
            .pdf-report .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 15px 0; }
        </style>
        <div class="pdf-report">
            <h1>Rapport de Projet - ${escapeHtml(project.title || 'N/A')}</h1>
            
            <div class="section">
                <h2>Informations Générales</h2>
                <div class="info-row"><span class="label">Référence:</span> ${escapeHtml(project.reference_number || 'N/A')}</div>
                <div class="info-row"><span class="label">Titre:</span> ${escapeHtml(project.title || 'N/A')}</div>
                <div class="info-row"><span class="label">Description:</span> ${escapeHtml(project.description || 'N/A')}</div>
                <div class="info-row"><span class="label">Phase:</span> ${escapeHtml(project.lifecycle_stage || 'N/A')}</div>
                <div class="info-row"><span class="label">Statut:</span> ${escapeHtml(project.status || 'N/A')}</div>
                <div class="info-row"><span class="label">Priorité:</span> ${escapeHtml(project.priority || 'N/A')}</div>
                <div class="info-row"><span class="label">Progression:</span> ${project.progress_percentage || 0}%</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.min(project.progress_percentage || 0, 100)}%">${project.progress_percentage || 0}%</div>
                </div>
                <div class="info-row"><span class="label">Budget alloué:</span> ${formatCurrencyValue(project.budget_allocated, currency)}</div>
                <div class="info-row"><span class="label">Budget consommé:</span> ${formatCurrencyValue(project.budget_consumed, currency)}</div>
                <div class="info-row"><span class="label">Date de début:</span> ${project.start_date ? new Date(project.start_date).toLocaleDateString('fr-FR') : 'N/A'}</div>
                <div class="info-row"><span class="label">Date de fin prévue:</span> ${project.planned_end_date ? new Date(project.planned_end_date).toLocaleDateString('fr-FR') : 'N/A'}</div>
            </div>

            ${phases && phases.length > 0 ? `
            <div class="section">
                <h2>Phases du Projet</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Phase</th>
                            <th>Statut</th>
                            <th>Progression</th>
                            <th>Dates</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${phases.map(phase => `
                            <tr>
                                <td>${escapeHtml(phase.phase_name || 'N/A')}</td>
                                <td>${escapeHtml(phase.status || 'N/A')}</td>
                                <td>${phase.progress_percentage || 0}%</td>
                                <td>${phase.start_date ? new Date(phase.start_date).toLocaleDateString('fr-FR') : 'N/A'} - ${phase.end_date ? new Date(phase.end_date).toLocaleDateString('fr-FR') : 'N/A'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ` : '<div class="section"><p>Aucune phase définie pour ce projet.</p></div>'}

            ${risks && risks.length > 0 ? `
            <div class="section">
                <h2>Risques Identifiés</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Titre</th>
                            <th>Catégorie</th>
                            <th>Niveau</th>
                            <th>Statut</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${risks.map(risk => `
                            <tr>
                                <td>${escapeHtml(risk.risk_title || 'N/A')}</td>
                                <td>${escapeHtml(risk.risk_category || 'N/A')}</td>
                                <td>${escapeHtml(risk.risk_level || 'N/A')}</td>
                                <td>${escapeHtml(risk.mitigation_status || 'N/A')}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ` : '<div class="section"><p>Aucun risque identifié pour ce projet.</p></div>'}

            ${kpis && kpis.length > 0 ? `
            <div class="section">
                <h2>Indicateurs de Performance (KPIs)</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Nom</th>
                            <th>Catégorie</th>
                            <th>Cible</th>
                            <th>Actuel</th>
                            <th>Statut</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${kpis.map(kpi => `
                            <tr>
                                <td>${escapeHtml(kpi.kpi_name || 'N/A')}</td>
                                <td>${escapeHtml(kpi.kpi_category || 'N/A')}</td>
                                <td>${kpi.target_value || 0}</td>
                                <td>${kpi.current_value || 0}</td>
                                <td>${escapeHtml(kpi.status || 'N/A')}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ` : '<div class="section"><p>Aucun KPI défini pour ce projet.</p></div>'}

            <div class="section">
                <p><strong>Date de génération:</strong> ${new Date().toLocaleString('fr-FR')}</p>
                <p><strong>Généré par:</strong> PORTALIA - Gestion d'accès du Cabinet</p>
            </div>
        </div>
    `;
};

/**
 * Génère le contenu Word
 */
const generateProjectWordContent = (project, relatedData) => {
    return generateProjectHTML(project, relatedData);
};

/**
 * Enregistre le rapport dans la base de données
 */
const saveReportToDatabase = async (projectId, documentType, fileName) => {
    try {
        await supabaseClient.from('project_documents').insert([{
            project_id: projectId,
            document_type: documentType,
            document_title: fileName,
            file_path: fileName, // Dans un vrai système, ce serait l'URL du fichier uploadé
            generated_at: new Date().toISOString(),
            is_automatic: false
        }]);
    } catch (error) {
        console.error('Error saving report to database:', error);
    }
};

