import React, { useState } from 'react';
import { supabase } from '../../services/supabase';

const EvaluationForm = ({ projectId, evaluation, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [evaluationType, setEvaluationType] = useState('physique');
    const [formData, setFormData] = useState({
        evaluation_type: 'physique',
        evaluation_date: new Date().toISOString().split('T')[0],
        physical_progress: '',
        physical_notes: '',
        financial_budget_used: '',
        financial_budget_planned: '',
        financial_notes: '',
        quality_score: '',
        quality_criteria: {},
        quality_notes: '',
        overall_score: '',
        recommendations: '',
        next_evaluation_date: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const evaluationData = {
                project_id: projectId,
                evaluation_type: evaluationType,
                evaluation_date: formData.evaluation_date,
                evaluated_by: null, // Sera rempli par le backend avec l'utilisateur connecté
                physical_progress: evaluationType === 'physique' ? parseFloat(formData.physical_progress) : null,
                physical_notes: evaluationType === 'physique' ? formData.physical_notes : null,
                financial_budget_used: evaluationType === 'financiere' ? parseFloat(formData.financial_budget_used) : null,
                financial_budget_planned: evaluationType === 'financiere' ? parseFloat(formData.financial_budget_planned) : null,
                financial_notes: evaluationType === 'financiere' ? formData.financial_notes : null,
                quality_score: evaluationType === 'qualitative' ? parseFloat(formData.quality_score) : null,
                quality_criteria: evaluationType === 'qualitative' ? formData.quality_criteria : null,
                quality_notes: evaluationType === 'qualitative' ? formData.quality_notes : null,
                overall_score: formData.overall_score ? parseFloat(formData.overall_score) : null,
                recommendations: formData.recommendations || null,
                next_evaluation_date: formData.next_evaluation_date || null
            };

            if (evaluation) {
                const { error } = await supabase
                    .from('project_evaluations')
                    .update(evaluationData)
                    .eq('id', evaluation.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('project_evaluations')
                    .insert([evaluationData]);
                if (error) throw error;
            }

            // Enregistrer dans l'historique
            await supabase.from('project_activity_log').insert([{
                project_id: projectId,
                action_type: 'evaluation_added',
                action_description: `Évaluation ${evaluationType} ajoutée`,
                performed_by: null
            }]);

            onSuccess && onSuccess();
            onClose();
        } catch (error) {
            console.error('Error saving evaluation:', error);
            alert('Erreur lors de l\'enregistrement: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">
                    {evaluation ? 'Modifier l\'Évaluation' : 'Nouvelle Évaluation'}
                </h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Type d'Évaluation *
                        </label>
                        <select
                            value={evaluationType}
                            onChange={(e) => setEvaluationType(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                            required
                        >
                            <option value="physique">Physique</option>
                            <option value="financiere">Financière</option>
                            <option value="qualitative">Qualitative</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date d'Évaluation *
                        </label>
                        <input
                            type="date"
                            name="evaluation_date"
                            value={formData.evaluation_date}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                {/* Évaluation Physique */}
                {evaluationType === 'physique' && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Progression Physique (%)
                            </label>
                            <input
                                type="number"
                                name="physical_progress"
                                value={formData.physical_progress}
                                onChange={handleChange}
                                min="0"
                                max="100"
                                step="0.1"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Notes Physique
                            </label>
                            <textarea
                                name="physical_notes"
                                value={formData.physical_notes}
                                onChange={handleChange}
                                rows="4"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                            />
                        </div>
                    </>
                )}

                {/* Évaluation Financière */}
                {evaluationType === 'financiere' && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Budget Utilisé
                                </label>
                                <input
                                    type="number"
                                    name="financial_budget_used"
                                    value={formData.financial_budget_used}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Budget Prévu
                                </label>
                                <input
                                    type="number"
                                    name="financial_budget_planned"
                                    value={formData.financial_budget_planned}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Notes Financières
                            </label>
                            <textarea
                                name="financial_notes"
                                value={formData.financial_notes}
                                onChange={handleChange}
                                rows="4"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                            />
                        </div>
                    </>
                )}

                {/* Évaluation Qualitative */}
                {evaluationType === 'qualitative' && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Score Qualité (0-10)
                            </label>
                            <input
                                type="number"
                                name="quality_score"
                                value={formData.quality_score}
                                onChange={handleChange}
                                min="0"
                                max="10"
                                step="0.1"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Notes Qualitatives
                            </label>
                            <textarea
                                name="quality_notes"
                                value={formData.quality_notes}
                                onChange={handleChange}
                                rows="4"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                            />
                        </div>
                    </>
                )}

                {/* Champs communs */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Score Global
                    </label>
                    <input
                        type="number"
                        name="overall_score"
                        value={formData.overall_score}
                        onChange={handleChange}
                        min="0"
                        max="100"
                        step="0.1"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Recommandations
                    </label>
                    <textarea
                        name="recommendations"
                        value={formData.recommendations}
                        onChange={handleChange}
                        rows="4"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Prochaine Évaluation
                    </label>
                    <input
                        type="date"
                        name="next_evaluation_date"
                        value={formData.next_evaluation_date}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                Enregistrement...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-save mr-2"></i>
                                {evaluation ? 'Enregistrer' : 'Créer'}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EvaluationForm;

