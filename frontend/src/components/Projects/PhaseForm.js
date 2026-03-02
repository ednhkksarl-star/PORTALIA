import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const PhaseForm = ({ projectId, phase, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        phase_name: '',
        phase_order: 1,
        description: '',
        start_date: '',
        end_date: '',
        status: 'not_started',
        progress_percentage: 0
    });

    useEffect(() => {
        if (phase) {
            setFormData({
                phase_name: phase.phase_name || '',
                phase_order: phase.phase_order || 1,
                description: phase.description || '',
                start_date: phase.start_date || '',
                end_date: phase.end_date || '',
                status: phase.status || 'not_started',
                progress_percentage: phase.progress_percentage || 0
            });
        } else {
            // Récupérer le prochain ordre pour une nouvelle phase
            fetchNextPhaseOrder();
        }
    }, [phase]);

    const fetchNextPhaseOrder = async () => {
        try {
            const { data } = await supabase
                .from('project_phases')
                .select('phase_order')
                .eq('project_id', projectId)
                .order('phase_order', { ascending: false })
                .limit(1)
                .single();

            if (data) {
                setFormData(prev => ({ ...prev, phase_order: (data.phase_order || 0) + 1 }));
            }
        } catch (error) {
            console.error('Error fetching next phase order:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const phaseData = {
                ...formData,
                project_id: projectId,
                phase_order: parseInt(formData.phase_order),
                progress_percentage: parseFloat(formData.progress_percentage) || 0
            };

            if (phase) {
                // Mise à jour
                const { error } = await supabase
                    .from('project_phases')
                    .update(phaseData)
                    .eq('id', phase.id);

                if (error) throw error;
            } else {
                // Création
                const { error } = await supabase
                    .from('project_phases')
                    .insert([phaseData]);

                if (error) throw error;
            }

            // Enregistrer dans l'historique
            await supabase.from('project_activity_log').insert([{
                project_id: projectId,
                action_type: phase ? 'phase_updated' : 'phase_created',
                action_description: `${phase ? 'Phase modifiée' : 'Phase créée'}: ${formData.phase_name}`,
                performed_by: null
            }]);

            onSuccess && onSuccess();
            onClose();
        } catch (error) {
            console.error('Error saving phase:', error);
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
                    {phase ? 'Modifier la Phase' : 'Nouvelle Phase'}
                </h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Nom de la Phase *
                        </label>
                        <input
                            type="text"
                            name="phase_name"
                            value={formData.phase_name}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Ordre *
                        </label>
                        <input
                            type="number"
                            name="phase_order"
                            value={formData.phase_order}
                            onChange={handleChange}
                            required
                            min="1"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                    </label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        rows="3"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de Début
                        </label>
                        <input
                            type="date"
                            name="start_date"
                            value={formData.start_date}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de Fin
                        </label>
                        <input
                            type="date"
                            name="end_date"
                            value={formData.end_date}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Statut *
                        </label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="not_started">Non démarrée</option>
                            <option value="in_progress">En cours</option>
                            <option value="completed">Terminée</option>
                            <option value="blocked">Bloquée</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Progression (%)
                    </label>
                    <input
                        type="number"
                        name="progress_percentage"
                        value={formData.progress_percentage}
                        onChange={handleChange}
                        min="0"
                        max="100"
                        step="1"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                        <div
                            className="bg-primary h-2 rounded-full transition-all"
                            style={{ width: `${formData.progress_percentage || 0}%` }}
                        ></div>
                    </div>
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
                                {phase ? 'Enregistrer' : 'Créer'}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default PhaseForm;

