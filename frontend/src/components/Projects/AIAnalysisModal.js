import React from 'react';
import { formatCurrency } from '../../utils/currencyFormatter';

const AIAnalysisModal = ({ analysis, onClose }) => {
    if (!analysis) return null;

    const { delayPrediction, riskAnalysis } = analysis;

    const getRiskLevelColor = (level) => {
        const colors = {
            low: 'bg-green-100 text-green-800 border-green-300',
            medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
            high: 'bg-orange-100 text-orange-800 border-orange-300',
            critical: 'bg-red-100 text-red-800 border-red-300'
        };
        return colors[level] || colors.medium;
    };

    const getDelayProbabilityColor = (probability) => {
        if (probability >= 70) return 'text-red-600';
        if (probability >= 40) return 'text-orange-600';
        return 'text-green-600';
    };

    const getDelayProbabilityBadge = (probability) => {
        if (probability >= 70) return 'bg-red-100 text-red-800 border-red-300';
        if (probability >= 40) return 'bg-orange-100 text-orange-800 border-orange-300';
        return 'bg-green-100 text-green-800 border-green-300';
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-primary to-primary-dark text-white p-6 rounded-t-xl">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-3">
                            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                                <i className="fas fa-brain text-2xl"></i>
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold">Analyse IA du Projet</h2>
                                <p className="text-sm opacity-90">Prédictions et recommandations intelligentes</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                            title="Fermer"
                        >
                            <i className="fas fa-times text-xl"></i>
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Prédiction de Retards */}
                    <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center space-x-3">
                                <div className="bg-blue-500 p-3 rounded-lg">
                                    <i className="fas fa-clock text-white text-xl"></i>
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-800">Prédiction de Retards</h3>
                                    <p className="text-sm text-gray-600">Analyse basée sur la progression et les risques</p>
                                </div>
                            </div>
                            <div className={`px-4 py-2 rounded-full border-2 font-bold text-lg ${getDelayProbabilityBadge(delayPrediction?.delayProbability || 0)}`}>
                                {delayPrediction?.delayProbability || 0}%
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-white rounded-lg p-4">
                                <div className="text-sm text-gray-600 mb-1">Probabilité de Retard</div>
                                <div className={`text-3xl font-bold ${getDelayProbabilityColor(delayPrediction?.delayProbability || 0)}`}>
                                    {delayPrediction?.delayProbability || 0}%
                                </div>
                                <div className="mt-2">
                                    <div className="w-full bg-gray-200 rounded-full h-3">
                                        <div
                                            className={`h-3 rounded-full ${
                                                (delayPrediction?.delayProbability || 0) >= 70 ? 'bg-red-500' :
                                                (delayPrediction?.delayProbability || 0) >= 40 ? 'bg-orange-500' :
                                                'bg-green-500'
                                            }`}
                                            style={{ width: `${Math.min(delayPrediction?.delayProbability || 0, 100)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg p-4">
                                <div className="text-sm text-gray-600 mb-1">Retard Prédit</div>
                                <div className="text-3xl font-bold text-gray-800">
                                    {delayPrediction?.predictedDelayDays || 0} <span className="text-lg text-gray-600">jours</span>
                                </div>
                                <div className="text-sm text-gray-500 mt-1">
                                    {delayPrediction?.predictedDelayDays > 0 
                                        ? 'Retard estimé par rapport au planning'
                                        : 'Projet dans les délais'
                                    }
                                </div>
                            </div>
                        </div>

                        {delayPrediction?.factors && delayPrediction.factors.length > 0 && (
                            <div className="mt-4">
                                <h4 className="font-semibold text-gray-800 mb-2">Facteurs Identifiés :</h4>
                                <ul className="space-y-2">
                                    {delayPrediction.factors.map((factorItem, index) => {
                                        // Gérer le cas où factor est un objet ou une chaîne
                                        const factorText = typeof factorItem === 'string' 
                                            ? factorItem 
                                            : factorItem.factor || factorItem.description || 'Facteur inconnu';
                                        const factorDescription = typeof factorItem === 'object' && factorItem.description 
                                            ? factorItem.description 
                                            : null;
                                        
                                        return (
                                            <li key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                                                <i className="fas fa-exclamation-circle text-orange-500 mt-1"></i>
                                                <div className="flex-1">
                                                    <span className="font-medium">{factorText}</span>
                                                    {factorDescription && (
                                                        <p className="text-xs text-gray-500 mt-0.5">{factorDescription}</p>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}

                        {delayPrediction?.recommendation && (
                            <div className="mt-4 bg-white rounded-lg p-4 border border-blue-200">
                                <div className="flex items-start space-x-2">
                                    <i className="fas fa-lightbulb text-yellow-500 mt-1"></i>
                                    <div>
                                        <div className="font-semibold text-gray-800 mb-1">Recommandation</div>
                                        <p className="text-sm text-gray-700">{delayPrediction.recommendation}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Analyse des Risques */}
                    <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center space-x-3">
                                <div className="bg-red-500 p-3 rounded-lg">
                                    <i className="fas fa-shield-alt text-white text-xl"></i>
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-800">Analyse des Risques</h3>
                                    <p className="text-sm text-gray-600">Évaluation globale des risques du projet</p>
                                </div>
                            </div>
                            <div className={`px-4 py-2 rounded-full border-2 font-bold capitalize ${getRiskLevelColor(riskAnalysis?.overallRiskLevel || 'low')}`}>
                                {riskAnalysis?.overallRiskLevel || 'low'}
                            </div>
                        </div>

                        {riskAnalysis?.riskAnalysis && riskAnalysis.riskAnalysis.length > 0 && (
                            <div className="mt-4 space-y-3">
                                <h4 className="font-semibold text-gray-800">Risques Détectés :</h4>
                                {riskAnalysis.riskAnalysis.slice(0, 5).map((risk, index) => (
                                    <div key={index} className="bg-white rounded-lg p-4 border border-gray-200">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="font-semibold text-gray-800">{risk.riskTitle || 'Risque non spécifié'}</div>
                                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getRiskLevelColor(risk.riskLevel || 'medium')}`}>
                                                {risk.riskLevel || 'medium'}
                                            </span>
                                        </div>
                                        <div className="text-sm text-gray-600">
                                            Score: {risk.riskScore || 0}/16
                                        </div>
                                        {risk.recommendations && risk.recommendations.length > 0 && (
                                            <ul className="mt-2 space-y-1">
                                                {risk.recommendations.slice(0, 2).map((rec, recIndex) => (
                                                    <li key={recIndex} className="text-xs text-gray-600 flex items-start space-x-1">
                                                        <i className="fas fa-arrow-right text-primary mt-1"></i>
                                                        <span>{rec}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {riskAnalysis?.overallRecommendations && riskAnalysis.overallRecommendations.length > 0 && (
                            <div className="mt-4 bg-white rounded-lg p-4 border border-red-200">
                                <div className="flex items-start space-x-2">
                                    <i className="fas fa-clipboard-list text-red-500 mt-1"></i>
                                    <div className="flex-1">
                                        <div className="font-semibold text-gray-800 mb-2">Recommandations Globales</div>
                                        <ul className="space-y-2">
                                            {riskAnalysis.overallRecommendations.map((rec, index) => (
                                                <li key={index} className="text-sm text-gray-700 flex items-start space-x-2">
                                                    <i className="fas fa-check-circle text-red-500 mt-0.5"></i>
                                                    <span>{rec}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Résumé Exécutif */}
                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-6 border border-purple-200">
                        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center">
                            <i className="fas fa-chart-line text-purple-500 mr-2"></i>
                            Résumé Exécutif
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="bg-white rounded-lg p-4 text-center">
                                <div className="text-2xl font-bold text-gray-800">{delayPrediction?.delayProbability || 0}%</div>
                                <div className="text-sm text-gray-600 mt-1">Probabilité de retard</div>
                            </div>
                            <div className="bg-white rounded-lg p-4 text-center">
                                <div className="text-2xl font-bold text-gray-800 capitalize">{riskAnalysis?.overallRiskLevel || 'low'}</div>
                                <div className="text-sm text-gray-600 mt-1">Niveau de risque</div>
                            </div>
                            <div className="bg-white rounded-lg p-4 text-center">
                                <div className="text-2xl font-bold text-gray-800">{delayPrediction?.predictedDelayDays || 0}</div>
                                <div className="text-sm text-gray-600 mt-1">Jours de retard estimés</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 p-4 rounded-b-xl flex justify-end space-x-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                    >
                        Fermer
                    </button>
                    <button
                        onClick={() => {
                            // Option pour exporter l'analyse en PDF
                            console.log('Export analysis to PDF');
                            onClose();
                        }}
                        className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-medium"
                    >
                        <i className="fas fa-download mr-2"></i>
                        Exporter l'Analyse
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AIAnalysisModal;

