import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const KPIForm = ({ projectId, kpi, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        kpi_name: '',
        kpi_description: '',
        kpi_category: 'delai',
        measurement_unit: '',
        target_value: '',
        current_value: '',
        threshold_min: '',
        threshold_max: ''
    });

    useEffect(() => {
        if (kpi) {
            setFormData({
                kpi_name: kpi.kpi_name || '',
                kpi_description: kpi.kpi_description || '',
                kpi_category: kpi.kpi_category || 'delai',
                measurement_unit: kpi.measurement_unit || '',
                target_value: kpi.target_value || '',
                current_value: kpi.current_value || '',
                threshold_min: kpi.threshold_min || '',
                threshold_max: kpi.threshold_max || ''
            });
        }
    }, [kpi]);

    const calculateKPIStatus = (current, target, min, max) => {
        if (current >= target) return 'exceeded';
        if (current >= (target * 0.9)) return 'on_track';
        if (current >= (target * 0.7)) return 'at_risk';
        return 'off_track';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const current = parseFloat(formData.current_value) || 0;
            const target = parseFloat(formData.target_value) || 0;
            const min = parseFloat(formData.threshold_min) || 0;
            const max = parseFloat(formData.threshold_max) || 0;

            const status = calculateKPIStatus(current, target, min, max);

            const kpiData = {
                ...formData,
                project_id: projectId,
                target_value: target,
                current_value: current,
                threshold_min: min || null,
                threshold_max: max || null,
                status: status,
                last_measured_at: new Date().toISOString()
            };

            let kpiId;
            if (kpi) {
                const { error } = await supabase
                    .from('project_kpis')
                    .update(kpiData)
                    .eq('id', kpi.id);
                if (error) throw error;
                kpiId = kpi.id;
            } else {
                const { data, error } = await supabase
                    .from('project_kpis')
                    .insert([kpiData])
                    .select()
                    .single();
                if (error) throw error;
                kpiId = data.id;
            }

            // Enregistrer dans l'historique des KPIs
            await supabase.from('project_kpi_history').insert([{
                kpi_id: kpiId,
                measured_value: current,
                measured_at: new Date().toISOString(),
                measured_by: null
            }]);

            // Créer une alerte si le KPI est à risque ou hors piste
            if (status === 'at_risk' || status === 'off_track') {
                await supabase.from('project_alerts').insert([{
                    project_id: projectId,
                    alert_type: 'kpi',
                    alert_level: status === 'off_track' ? 'warning' : 'info',
                    alert_title: `KPI ${formData.kpi_name}: ${status === 'off_track' ? 'Hors piste' : 'À risque'}`,
                    alert_message: `Le KPI "${formData.kpi_name}" a une valeur de ${current} ${formData.measurement_unit || ''}, en dessous de la cible de ${target}`,
                    related_entity_type: 'kpi',
                    related_entity_id: kpiId,
                    resolved: false
                }]);
            }

            // Enregistrer dans l'historique
            await supabase.from('project_activity_log').insert([{
                project_id: projectId,
                action_type: kpi ? 'kpi_updated' : 'kpi_created',
                action_description: `${kpi ? 'KPI modifié' : 'KPI créé'}: ${formData.kpi_name}`,
                performed_by: null
            }]);

            onSuccess && onSuccess();
            onClose();
        } catch (error) {
            console.error('Error saving KPI:', error);
            alert('Erreur lors de l\'enregistrement: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const current = parseFloat(formData.current_value) || 0;
    const target = parseFloat(formData.target_value) || 0;
    const status = target > 0 ? calculateKPIStatus(current, target, 
        parseFloat(formData.threshold_min) || 0, 
        parseFloat(formData.threshold_max) || 0) : 'on_track';

    const statusColors = {
        exceeded: 'bg-green-100 text-green-800',
        on_track: 'bg-blue-100 text-blue-800',
        at_risk: 'bg-yellow-100 text-yellow-800',
        off_track: 'bg-red-100 text-red-800'
    };

    const statusLabels = {
        exceeded: 'Objectif dépassé',
        on_track: 'Sur la bonne voie',
        at_risk: 'À risque',
        off_track: 'Hors piste'
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">
                    {kpi ? 'Modifier le KPI' : 'Nouveau KPI'}
                </h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nom du KPI *
                    </label>
                    <input
                        type="text"
                        name="kpi_name"
                        value={formData.kpi_name}
                        onChange={handleChange}
                        required
                        placeholder="Ex: Taux de complétion, Délai moyen, etc."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                    </label>
                    <textarea
                        name="kpi_description"
                        value={formData.kpi_description}
                        onChange={handleChange}
                        rows="3"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Catégorie *
                        </label>
                        <select
                            name="kpi_category"
                            value={formData.kpi_category}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="delai">Délai</option>
                            <option value="cout">Coût</option>
                            <option value="qualite">Qualité</option>
                            <option value="ressources">Ressources</option>
                            <option value="satisfaction">Satisfaction</option>
                            <option value="autre">Autre</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Unité de Mesure
                        </label>
                        <input
                            type="text"
                            name="measurement_unit"
                            value={formData.measurement_unit}
                            onChange={handleChange}
                            placeholder="Ex: %, jours, CDF, etc."
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Valeur Cible *
                        </label>
                        <input
                            type="number"
                            name="target_value"
                            value={formData.target_value}
                            onChange={handleChange}
                            required
                            step="0.01"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Valeur Actuelle *
                        </label>
                        <input
                            type="number"
                            name="current_value"
                            value={formData.current_value}
                            onChange={handleChange}
                            required
                            step="0.01"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Seuil Minimum
                        </label>
                        <input
                            type="number"
                            name="threshold_min"
                            value={formData.threshold_min}
                            onChange={handleChange}
                            step="0.01"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Seuil Maximum
                        </label>
                        <input
                            type="number"
                            name="threshold_max"
                            value={formData.threshold_max}
                            onChange={handleChange}
                            step="0.01"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                {/* Affichage du statut calculé */}
                {target > 0 && (
                    <div className={`p-4 rounded-lg ${statusColors[status]}`}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-semibold">Statut du KPI</p>
                                <p className="text-sm">Basé sur la valeur actuelle vs la cible</p>
                            </div>
                            <span className="text-lg font-bold">{statusLabels[status]}</span>
                        </div>
                        <div className="mt-3">
                            <div className="flex justify-between text-sm mb-1">
                                <span>Progression</span>
                                <span>{target > 0 ? Math.round((current / target) * 100) : 0}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                    className="bg-current h-2 rounded-full transition-all"
                                    style={{ width: `${Math.min((current / target) * 100, 100)}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>
                )}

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
                                {kpi ? 'Enregistrer' : 'Créer'}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default KPIForm;

