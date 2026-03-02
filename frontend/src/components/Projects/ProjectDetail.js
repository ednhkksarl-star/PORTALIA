import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ProjectForm from './ProjectForm';
import PhaseForm from './PhaseForm';
import EvaluationForm from './EvaluationForm';
import RiskForm from './RiskForm';
import KPIForm from './KPIForm';
import EvidenceUpload from './EvidenceUpload';
import ProjectMap from './ProjectMap';
import { generateProjectPDF, generateProjectWord, generateProjectExcel } from '../../services/projectReportService';
import { predictProjectDelays, analyzeProjectRisks } from '../../services/projectAIService';
import { formatCurrency } from '../../utils/currencyFormatter';
import AIAnalysisModal from './AIAnalysisModal';

const ProjectDetail = ({ project: initialProject, profile, onClose, onUpdate }) => {
    const [project, setProject] = useState(initialProject);
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState(false);
    
    // États pour les modals de formulaires
    const [showPhaseForm, setShowPhaseForm] = useState(false);
    const [selectedPhase, setSelectedPhase] = useState(null);
    const [showEvaluationForm, setShowEvaluationForm] = useState(false);
    const [selectedEvaluation, setSelectedEvaluation] = useState(null);
    const [showRiskForm, setShowRiskForm] = useState(false);
    const [selectedRisk, setSelectedRisk] = useState(null);
    const [showKPIForm, setShowKPIForm] = useState(false);
    const [selectedKPI, setSelectedKPI] = useState(null);
    const [showEvidenceUpload, setShowEvidenceUpload] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [aiAnalysis, setAiAnalysis] = useState(null);
    const [showAIModal, setShowAIModal] = useState(false);
    const [loadingAI, setLoadingAI] = useState(false);

    // Données pour les différents onglets
    const [phases, setPhases] = useState([]);
    const [evaluations, setEvaluations] = useState([]);
    const [risks, setRisks] = useState([]);
    const [kpis, setKpis] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [evidences, setEvidences] = useState([]);
    const [activityLog, setActivityLog] = useState([]);
    const [teamMembers, setTeamMembers] = useState([]);

    useEffect(() => {
        if (project?.id) {
            fetchProjectDetails();
        }
    }, [project?.id]);

    const fetchProjectDetails = async () => {
        try {
            // Récupérer toutes les données liées au projet
            await Promise.all([
                fetchPhases(),
                fetchEvaluations(),
                fetchRisks(),
                fetchKPIs(),
                fetchAlerts(),
                fetchEvidences(),
                fetchActivityLog(),
                fetchTeamMembers()
            ]);
        } catch (error) {
            console.error('Error fetching project details:', error);
        }
    };

    const fetchPhases = async () => {
        const { data } = await supabase
            .from('project_phases')
            .select('*')
            .eq('project_id', project.id)
            .order('phase_order');
        setPhases(data || []);
    };

    const fetchEvaluations = async () => {
        const { data } = await supabase
            .from('project_evaluations')
            .select('*, evaluated_by:profiles(full_name, email)')
            .eq('project_id', project.id)
            .order('evaluation_date', { ascending: false });
        setEvaluations(data || []);
    };

    const fetchRisks = async () => {
        const { data } = await supabase
            .from('project_risks')
            .select('*, responsible_person:profiles(full_name, email)')
            .eq('project_id', project.id)
            .order('created_at', { ascending: false });
        setRisks(data || []);
    };

    const fetchKPIs = async () => {
        const { data } = await supabase
            .from('project_kpis')
            .select('*')
            .eq('project_id', project.id)
            .order('created_at', { ascending: false });
        setKpis(data || []);
    };

    const fetchAlerts = async () => {
        const { data } = await supabase
            .from('project_alerts')
            .select('*')
            .eq('project_id', project.id)
            .order('created_at', { ascending: false })
            .limit(20);
        setAlerts(data || []);
    };

    const fetchEvidences = async () => {
        const { data } = await supabase
            .from('project_evidences')
            .select('*, uploaded_by:profiles(full_name)')
            .eq('project_id', project.id)
            .order('created_at', { ascending: false });
        setEvidences(data || []);
    };

    const fetchActivityLog = async () => {
        const { data } = await supabase
            .from('project_activity_log')
            .select('*, performed_by:profiles(full_name, email)')
            .eq('project_id', project.id)
            .order('created_at', { ascending: false })
            .limit(50);
        setActivityLog(data || []);
    };

    const fetchTeamMembers = async () => {
        const { data } = await supabase
            .from('project_team_members')
            .select('*, user_id:profiles(full_name, email, role)')
            .eq('project_id', project.id)
            .eq('is_active', true);
        setTeamMembers(data || []);
    };

    // Handlers pour les exports
    const handleExportPDF = async () => {
        setExporting(true);
        try {
            const relatedData = { phases, evaluations, risks, kpis, evidences, activityLog };
            await generateProjectPDF(project, relatedData);
        } catch (error) {
            console.error('Error exporting PDF:', error);
            alert('Erreur lors de l\'export PDF: ' + error.message);
        } finally {
            setExporting(false);
        }
    };

    const handleExportExcel = async () => {
        setExporting(true);
        try {
            const relatedData = { phases, evaluations, risks, kpis, evidences, activityLog };
            await generateProjectExcel(project, relatedData);
        } catch (error) {
            console.error('Error exporting Excel:', error);
            alert('Erreur lors de l\'export Excel: ' + error.message);
        } finally {
            setExporting(false);
        }
    };

    const handleRunAIAnalysis = async () => {
        setLoadingAI(true);
        try {
            const [delayPrediction, riskAnalysis] = await Promise.all([
                predictProjectDelays(project),
                analyzeProjectRisks(project)
            ]);
            setAiAnalysis({ delayPrediction, riskAnalysis });
            setShowAIModal(true);
        } catch (error) {
            console.error('Error running AI analysis:', error);
            alert('Erreur lors de l\'analyse IA: ' + error.message);
        } finally {
            setLoadingAI(false);
        }
    };

    const tabs = [
        { id: 'overview', label: 'Vue d\'ensemble', icon: 'fa-home' },
        { id: 'lifecycle', label: 'Cycle de Vie', icon: 'fa-sync-alt' },
        { id: 'evaluations', label: 'Évaluations', icon: 'fa-clipboard-check' },
        { id: 'risks', label: 'Risques', icon: 'fa-exclamation-triangle' },
        { id: 'kpis', label: 'Indicateurs (KPIs)', icon: 'fa-chart-line' },
        { id: 'alerts', label: 'Alertes', icon: 'fa-bell' },
        { id: 'evidences', label: 'Preuves', icon: 'fa-images' },
        { id: 'history', label: 'Historique', icon: 'fa-history' },
        { id: 'team', label: 'Équipe', icon: 'fa-users' }
    ];

    return (
        <>
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-7xl max-h-[95vh] flex flex-col my-4">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">{project.title}</h2>
                        <p className="text-sm text-gray-500 mt-1">
                            Réf: {project.reference_number}
                        </p>
                    </div>
                    <div className="flex space-x-2">
                        {!editMode && (
                            <>
                                <button
                                    onClick={handleExportPDF}
                                    disabled={exporting}
                                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50"
                                    title="Exporter en PDF"
                                >
                                    <i className="fas fa-file-pdf mr-2"></i>
                                    PDF
                                </button>
                                <button
                                    onClick={handleExportExcel}
                                    disabled={exporting}
                                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                                    title="Exporter en Excel"
                                >
                                    <i className="fas fa-file-excel mr-2"></i>
                                    Excel
                                </button>
                                <button
                                    onClick={handleRunAIAnalysis}
                                    disabled={loadingAI}
                                    className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50"
                                    title="Analyser avec l'IA"
                                >
                                    <i className={`fas ${loadingAI ? 'fa-spinner fa-spin' : 'fa-brain'} mr-2`}></i>
                                    IA
                                </button>
                                <button
                                    onClick={() => setEditMode(true)}
                                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                                >
                                    <i className="fas fa-edit mr-2"></i>
                                    Modifier
                                </button>
                            </>
                        )}
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-gray-500 hover:text-gray-700"
                        >
                            <i className="fas fa-times text-xl"></i>
                        </button>
                    </div>
                </div>

                {/* Mode édition */}
                {editMode && (
                    <div className="p-6 overflow-y-auto flex-1">
                        <ProjectForm
                            project={project}
                            profile={profile}
                            onClose={() => {
                                setEditMode(false);
                                fetchProjectDetails();
                                onUpdate();
                            }}
                        />
                    </div>
                )}

                {/* Mode consultation */}
                {!editMode && (
                    <>
                        {/* Statistiques rapides */}
                        <div className="p-6 bg-gray-50 border-b">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-white rounded-lg p-4 shadow-sm">
                                    <div className="text-sm text-gray-600 mb-1">Taux d'Exécution</div>
                                    <div className="text-2xl font-bold text-primary">{project.progress_percentage || 0}%</div>
                                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                                        <div
                                            className="bg-primary h-2 rounded-full"
                                            style={{ width: `${project.progress_percentage || 0}%` }}
                                        ></div>
                                    </div>
                                </div>

                                <div className="bg-white rounded-lg p-4 shadow-sm">
                                    <div className="text-sm text-gray-600 mb-1">Budget Consommé</div>
                                    <div className="text-2xl font-bold text-blue-600">
                                        {formatCurrency(project.budget_consumed || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        sur {formatCurrency(project.budget_allocated || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })}
                                    </div>
                                </div>

                                <div className="bg-white rounded-lg p-4 shadow-sm">
                                    <div className="text-sm text-gray-600 mb-1">Risques Actifs</div>
                                    <div className="text-2xl font-bold text-red-600">{risks.filter(r => r.mitigation_status !== 'mitigated').length}</div>
                                </div>

                                <div className="bg-white rounded-lg p-4 shadow-sm">
                                    <div className="text-sm text-gray-600 mb-1">Alertes Non Lues</div>
                                    <div className="text-2xl font-bold text-orange-600">{alerts.filter(a => !a.is_read).length}</div>
                                </div>
                            </div>
                        </div>

                        {/* Onglets */}
                        <div className="border-b overflow-x-auto">
                            <div className="flex space-x-1 px-6">
                                {tabs.map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`px-4 py-3 flex items-center space-x-2 border-b-2 transition-colors ${
                                            activeTab === tab.id
                                                ? 'border-primary text-primary font-medium'
                                                : 'border-transparent text-gray-600 hover:text-gray-800'
                                        }`}
                                    >
                                        <i className={`fas ${tab.icon}`}></i>
                                        <span className="whitespace-nowrap">{tab.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Contenu des onglets */}
                        <div className="p-6 overflow-y-auto flex-1">
                            {activeTab === 'overview' && (
                                <OverviewTab project={project} />
                            )}

                            {activeTab === 'lifecycle' && (
                                <LifecycleTab 
                                    project={project} 
                                    phases={phases}
                                    onAddPhase={() => {
                                        setSelectedPhase(null);
                                        setShowPhaseForm(true);
                                    }}
                                    onEditPhase={(phase) => {
                                        setSelectedPhase(phase);
                                        setShowPhaseForm(true);
                                    }}
                                    onRefresh={fetchProjectDetails}
                                />
                            )}

                            {activeTab === 'evaluations' && (
                                <EvaluationsTab 
                                    project={project} 
                                    evaluations={evaluations}
                                    onAddEvaluation={() => {
                                        setSelectedEvaluation(null);
                                        setShowEvaluationForm(true);
                                    }}
                                    onRefresh={fetchProjectDetails}
                                />
                            )}

                            {activeTab === 'risks' && (
                                <RisksTab 
                                    project={project} 
                                    risks={risks}
                                    onAddRisk={() => {
                                        setSelectedRisk(null);
                                        setShowRiskForm(true);
                                    }}
                                    onEditRisk={(risk) => {
                                        setSelectedRisk(risk);
                                        setShowRiskForm(true);
                                    }}
                                    onRefresh={fetchProjectDetails}
                                />
                            )}

                            {activeTab === 'kpis' && (
                                <KPIsTab 
                                    project={project} 
                                    kpis={kpis}
                                    onAddKPI={() => {
                                        setSelectedKPI(null);
                                        setShowKPIForm(true);
                                    }}
                                    onEditKPI={(kpi) => {
                                        setSelectedKPI(kpi);
                                        setShowKPIForm(true);
                                    }}
                                    onRefresh={fetchProjectDetails}
                                />
                            )}

                            {activeTab === 'alerts' && (
                                <AlertsTab project={project} alerts={alerts} />
                            )}

                            {activeTab === 'evidences' && (
                                <EvidencesTab 
                                    project={project} 
                                    evidences={evidences}
                                    onAddEvidence={() => setShowEvidenceUpload(true)}
                                    onRefresh={fetchProjectDetails}
                                />
                            )}

                            {activeTab === 'history' && (
                                <HistoryTab activityLog={activityLog} />
                            )}

                            {activeTab === 'team' && (
                                <TeamTab project={project} teamMembers={teamMembers} />
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Modals pour les formulaires */}
            {showPhaseForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <PhaseForm
                            projectId={project.id}
                            phase={selectedPhase}
                            onClose={() => {
                                setShowPhaseForm(false);
                                setSelectedPhase(null);
                            }}
                            onSuccess={() => {
                                fetchProjectDetails();
                                setShowPhaseForm(false);
                                setSelectedPhase(null);
                            }}
                        />
                    </div>
                </div>
            )}

            {showEvaluationForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <EvaluationForm
                            projectId={project.id}
                            evaluation={selectedEvaluation}
                            onClose={() => {
                                setShowEvaluationForm(false);
                                setSelectedEvaluation(null);
                            }}
                            onSuccess={() => {
                                fetchProjectDetails();
                                setShowEvaluationForm(false);
                                setSelectedEvaluation(null);
                            }}
                        />
                    </div>
                </div>
            )}

            {showRiskForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <RiskForm
                            projectId={project.id}
                            risk={selectedRisk}
                            onClose={() => {
                                setShowRiskForm(false);
                                setSelectedRisk(null);
                            }}
                            onSuccess={() => {
                                fetchProjectDetails();
                                setShowRiskForm(false);
                                setSelectedRisk(null);
                            }}
                        />
                    </div>
                </div>
            )}

            {showKPIForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <KPIForm
                            projectId={project.id}
                            kpi={selectedKPI}
                            onClose={() => {
                                setShowKPIForm(false);
                                setSelectedKPI(null);
                            }}
                            onSuccess={() => {
                                fetchProjectDetails();
                                setShowKPIForm(false);
                                setSelectedKPI(null);
                            }}
                        />
                    </div>
                </div>
            )}

            {showEvidenceUpload && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        <EvidenceUpload
                            projectId={project.id}
                            onClose={() => setShowEvidenceUpload(false)}
                            onSuccess={() => {
                                fetchProjectDetails();
                                setShowEvidenceUpload(false);
                            }}
                        />
                    </div>
                </div>
            )}
        </div>

        {/* Modal d'Analyse IA */}
        {showAIModal && (
            <AIAnalysisModal
                analysis={aiAnalysis}
                onClose={() => setShowAIModal(false)}
            />
        )}
        </>
    );
};

// Composants pour chaque onglet
const OverviewTab = ({ project }) => (
    <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Informations Générales</h3>
                <div className="space-y-3">
                    <div>
                        <span className="text-sm text-gray-600">Description:</span>
                        <p className="text-gray-800 mt-1">{project.description || 'Aucune description'}</p>
                    </div>
                    <div>
                        <span className="text-sm text-gray-600">Phase:</span>
                        <span className="ml-2 px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                            {project.lifecycle_stage}
                        </span>
                    </div>
                    <div>
                        <span className="text-sm text-gray-600">Statut:</span>
                        <span className="ml-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                            {project.status}
                        </span>
                    </div>
                    <div>
                        <span className="text-sm text-gray-600">Priorité:</span>
                        <span className="ml-2 px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">
                            {project.priority}
                        </span>
                    </div>
                    <div>
                        <span className="text-sm text-gray-600">Budget alloué:</span>
                        <p className="text-gray-800 mt-1">
                            {formatCurrency(project.budget_allocated || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })}
                        </p>
                    </div>
                    <div>
                        <span className="text-sm text-gray-600">Budget consommé:</span>
                        <p className="text-gray-800 mt-1">
                            {formatCurrency(project.budget_consumed || 0, project.budget_currency || 'CDF', { maximumFractionDigits: 0 })}
                        </p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Dates</h3>
                <div className="space-y-3">
                    <div>
                        <span className="text-sm text-gray-600">Date de début:</span>
                        <p className="text-gray-800 mt-1">{project.start_date || 'Non définie'}</p>
                    </div>
                    <div>
                        <span className="text-sm text-gray-600">Date de fin prévue:</span>
                        <p className="text-gray-800 mt-1">{project.planned_end_date || 'Non définie'}</p>
                    </div>
                    <div>
                        <span className="text-sm text-gray-600">Date de fin réelle:</span>
                        <p className="text-gray-800 mt-1">{project.actual_end_date || 'En cours'}</p>
                    </div>
                </div>
            </div>
        </div>

        {project.location_address && (
            <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Localisation</h3>
                <p className="text-gray-800 mb-4">{project.location_address}</p>
                {project.location_coordinates && (
                    <ProjectMap 
                        projects={[project]}
                        selectedProject={project}
                    />
                )}
            </div>
        )}
    </div>
);

const LifecycleTab = ({ project, phases, onAddPhase, onEditPhase, onRefresh }) => (
    <div>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Phases du Projet</h3>
            <button
                onClick={onAddPhase}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
            >
                <i className="fas fa-plus mr-2"></i>
                Ajouter une Phase
            </button>
        </div>
        {phases.length === 0 ? (
            <p className="text-gray-500">Aucune phase définie</p>
        ) : (
            <div className="space-y-4">
                {phases.map((phase, index) => (
                    <div key={phase.id} className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold text-gray-800">{phase.phase_name}</h4>
                            <div className="flex items-center space-x-2">
                                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                                    {phase.status}
                                </span>
                                {onEditPhase && (
                                    <button
                                        onClick={() => onEditPhase(phase)}
                                        className="text-primary hover:text-primary-dark"
                                        title="Modifier"
                                    >
                                        <i className="fas fa-edit"></i>
                                    </button>
                                )}
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{phase.description}</p>
                        <div className="flex items-center">
                            <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                                <div
                                    className="bg-primary h-2 rounded-full"
                                    style={{ width: `${phase.progress_percentage || 0}%` }}
                                ></div>
                            </div>
                            <span className="text-sm font-medium">{phase.progress_percentage || 0}%</span>
                        </div>
                    </div>
                ))}
            </div>
        )}
    </div>
);

const EvaluationsTab = ({ project, evaluations, onAddEvaluation, onRefresh }) => (
    <div>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Évaluations du Projet</h3>
            <button
                onClick={onAddEvaluation}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
            >
                <i className="fas fa-plus mr-2"></i>
                Nouvelle Évaluation
            </button>
        </div>
        {evaluations.length === 0 ? (
            <p className="text-gray-500">Aucune évaluation effectuée</p>
        ) : (
            <div className="space-y-4">
                {evaluations.map(evaluation => (
                    <div key={evaluation.id} className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h4 className="font-semibold text-gray-800">{evaluation.evaluation_type}</h4>
                                <p className="text-sm text-gray-500">{new Date(evaluation.evaluation_date).toLocaleDateString('fr-FR')}</p>
                            </div>
                            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                                {evaluation.overall_score || 'N/A'}
                            </span>
                        </div>
                        {evaluation.recommendations && (
                            <p className="text-sm text-gray-700">{evaluation.recommendations}</p>
                        )}
                    </div>
                ))}
            </div>
        )}
    </div>
);

const RisksTab = ({ project, risks, onAddRisk, onEditRisk, onRefresh }) => (
    <div>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Risques Identifiés</h3>
            <button
                onClick={onAddRisk}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
                <i className="fas fa-plus mr-2"></i>
                Nouveau Risque
            </button>
        </div>
        {risks.length === 0 ? (
            <p className="text-gray-500">Aucun risque identifié</p>
        ) : (
            <div className="space-y-4">
                {risks.map(risk => (
                    <div key={risk.id} className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
                        <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold text-gray-800">{risk.risk_title}</h4>
                            <div className="flex items-center space-x-2">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                risk.risk_level === 'critical' ? 'bg-red-100 text-red-800' :
                                risk.risk_level === 'high' ? 'bg-orange-100 text-orange-800' :
                                risk.risk_level === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                            }`}>
                                    {risk.risk_level}
                                </span>
                                {onEditRisk && (
                                    <button
                                        onClick={() => onEditRisk(risk)}
                                        className="text-primary hover:text-primary-dark"
                                        title="Modifier"
                                    >
                                        <i className="fas fa-edit"></i>
                                    </button>
                                )}
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{risk.risk_description}</p>
                        {risk.mitigation_strategy && (
                            <div className="mt-3 pt-3 border-t">
                                <p className="text-sm text-gray-700"><strong>Stratégie de mitigation:</strong> {risk.mitigation_strategy}</p>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        )}
    </div>
);

const KPIsTab = ({ project, kpis, onAddKPI, onEditKPI, onRefresh }) => (
    <div>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Indicateurs de Performance (KPIs)</h3>
            <button
                onClick={onAddKPI}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
            >
                <i className="fas fa-plus mr-2"></i>
                Nouveau KPI
            </button>
        </div>
        {kpis.length === 0 ? (
            <p className="text-gray-500">Aucun KPI défini</p>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {kpis.map(kpi => (
                    <div key={kpi.id} className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold text-gray-800">{kpi.kpi_name}</h4>
                            <div className="flex items-center space-x-2">
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                kpi.status === 'on_track' ? 'bg-green-100 text-green-800' :
                                kpi.status === 'at_risk' ? 'bg-yellow-100 text-yellow-800' :
                                kpi.status === 'off_track' ? 'bg-red-100 text-red-800' :
                                'bg-blue-100 text-blue-800'
                            }`}>
                                    {kpi.status}
                                </span>
                                {onEditKPI && (
                                    <button
                                        onClick={() => onEditKPI(kpi)}
                                        className="text-primary hover:text-primary-dark"
                                        title="Modifier"
                                    >
                                        <i className="fas fa-edit"></i>
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="flex justify-between text-sm text-gray-600 mb-1">
                                <span>Valeur actuelle</span>
                                <span className="font-semibold text-gray-800">{kpi.current_value || 0} {kpi.measurement_unit || ''}</span>
                            </div>
                            <div className="flex justify-between text-sm text-gray-600">
                                <span>Cible</span>
                                <span>{kpi.target_value || 0} {kpi.measurement_unit || ''}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )}
    </div>
);

const AlertsTab = ({ project, alerts }) => (
    <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Alertes</h3>
        {alerts.length === 0 ? (
            <p className="text-gray-500">Aucune alerte</p>
        ) : (
            <div className="space-y-4">
                {alerts.map(alert => (
                    <div key={alert.id} className={`bg-white rounded-lg shadow-md p-6 border-l-4 ${
                        alert.alert_level === 'critical' ? 'border-red-500' :
                        alert.alert_level === 'warning' ? 'border-orange-500' :
                        'border-blue-500'
                    }`}>
                        <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold text-gray-800">{alert.alert_title}</h4>
                            {!alert.is_read && (
                                <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs">
                                    Non lue
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{alert.alert_message}</p>
                        <p className="text-xs text-gray-500">{new Date(alert.created_at).toLocaleString('fr-FR')}</p>
                    </div>
                ))}
            </div>
        )}
    </div>
);

const EvidencesTab = ({ project, evidences, onAddEvidence, onRefresh }) => (
    <div>
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Preuves (Photos/Vidéos)</h3>
            <button
                onClick={onAddEvidence}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
            >
                <i className="fas fa-upload mr-2"></i>
                Ajouter une Preuve
            </button>
        </div>
        {evidences.length === 0 ? (
            <p className="text-gray-500">Aucune preuve ajoutée</p>
        ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {evidences.map(evidence => (
                    <div key={evidence.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                        {evidence.evidence_type === 'photo' ? (
                            <img src={evidence.file_path} alt={evidence.description} className="w-full h-32 object-cover" />
                        ) : (
                            <div className="w-full h-32 bg-gray-200 flex items-center justify-center">
                                <i className="fas fa-file text-4xl text-gray-400"></i>
                            </div>
                        )}
                        <div className="p-3">
                            <p className="text-xs text-gray-600 truncate">{evidence.description || 'Sans description'}</p>
                            <p className="text-xs text-gray-400 mt-1">{new Date(evidence.created_at).toLocaleDateString('fr-FR')}</p>
                        </div>
                    </div>
                ))}
            </div>
        )}
    </div>
);

const HistoryTab = ({ activityLog }) => (
    <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Historique des Actions</h3>
        {activityLog.length === 0 ? (
            <p className="text-gray-500">Aucun historique disponible</p>
        ) : (
            <div className="space-y-3">
                {activityLog.map(activity => (
                    <div key={activity.id} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-primary">
                        <div className="flex justify-between items-start mb-2">
                            <p className="text-sm font-medium text-gray-800">{activity.action_description}</p>
                            <span className="text-xs text-gray-500">{new Date(activity.created_at).toLocaleString('fr-FR')}</span>
                        </div>
                        {activity.performed_by && (
                            <p className="text-xs text-gray-500">
                                Par: {activity.performed_by.full_name || activity.performed_by.email}
                            </p>
                        )}
                    </div>
                ))}
            </div>
        )}
    </div>
);

const TeamTab = ({ project, teamMembers }) => (
    <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Équipe du Projet</h3>
        {teamMembers.length === 0 ? (
            <p className="text-gray-500">Aucun membre d'équipe assigné</p>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {teamMembers.map(member => (
                    <div key={member.id} className="bg-white rounded-lg shadow-md p-6">
                        <div className="flex items-center mb-3">
                            <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-bold mr-3">
                                {(member.user_id?.full_name || member.user_id?.email || 'U')[0].toUpperCase()}
                            </div>
                            <div>
                                <p className="font-semibold text-gray-800">{member.user_id?.full_name || member.user_id?.email}</p>
                                <p className="text-xs text-gray-500">{member.role}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )}
    </div>
);

export default ProjectDetail;

