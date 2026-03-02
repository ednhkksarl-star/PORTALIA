import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const RiskForm = ({ projectId, risk, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [users, setUsers] = useState([]);
    const [formData, setFormData] = useState({
        risk_title: '',
        risk_description: '',
        risk_category: 'technique',
        probability: 'medium',
        impact: 'medium',
        mitigation_strategy: '',
        mitigation_status: 'identified',
        responsible_person_id: '',
        identified_date: new Date().toISOString().split('T')[0],
        expected_resolution_date: ''
    });

    useEffect(() => {
        if (risk) {
            setFormData({
                risk_title: risk.risk_title || '',
                risk_description: risk.risk_description || '',
                risk_category: risk.risk_category || 'technique',
                probability: risk.probability || 'medium',
                impact: risk.impact || 'medium',
                mitigation_strategy: risk.mitigation_strategy || '',
                mitigation_status: risk.mitigation_status || 'identified',
                responsible_person_id: risk.responsible_person_id || '',
                identified_date: risk.identified_date || new Date().toISOString().split('T')[0],
                expected_resolution_date: risk.expected_resolution_date || ''
            });
        }
        fetchUsers();
    }, [risk]);

    const fetchUsers = async () => {
        try {
            const { data } = await supabase
                .from('profiles')
                .select('id, full_name, email')
                .order('full_name');
            setUsers(data || []);
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const calculateRiskLevel = (probability, impact) => {
        if (probability === 'critical' || impact === 'critical') return 'critical';
        if ((probability === 'high' && ['high', 'medium'].includes(impact)) || 
            (impact === 'high' && ['high', 'medium'].includes(probability))) return 'high';
        if (probability === 'medium' && impact === 'medium') return 'medium';
        return 'low';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const riskData = {
                ...formData,
                project_id: projectId,
                responsible_person_id: formData.responsible_person_id || null,
                expected_resolution_date: formData.expected_resolution_date || null,
                created_by: null // Sera rempli par le backend
            };

            if (risk) {
                const { error } = await supabase
                    .from('project_risks')
                    .update(riskData)
                    .eq('id', risk.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('project_risks')
                    .insert([riskData]);
                if (error) throw error;
            }

            // Créer une alerte si le risque est critique ou élevé
            const riskLevel = calculateRiskLevel(formData.probability, formData.impact);
            if (riskLevel === 'critical' || riskLevel === 'high') {
                await supabase.from('project_alerts').insert([{
                    project_id: projectId,
                    alert_type: 'risk',
                    alert_level: riskLevel === 'critical' ? 'critical' : 'warning',
                    alert_title: `Risque identifié: ${formData.risk_title}`,
                    alert_message: `Un risque ${riskLevel} a été identifié: ${formData.risk_description}`,
                    related_entity_type: 'risk',
                    resolved: false
                }]);
            }

            // Enregistrer dans l'historique
            await supabase.from('project_activity_log').insert([{
                project_id: projectId,
                action_type: risk ? 'risk_updated' : 'risk_created',
                action_description: `${risk ? 'Risque modifié' : 'Risque créé'}: ${formData.risk_title}`,
                performed_by: null
            }]);

            onSuccess && onSuccess();
            onClose();
        } catch (error) {
            console.error('Error saving risk:', error);
            alert('Erreur lors de l\'enregistrement: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const riskLevel = calculateRiskLevel(formData.probability, formData.impact);
    const riskLevelColors = {
        critical: 'bg-red-100 text-red-800 border-red-500',
        high: 'bg-orange-100 text-orange-800 border-orange-500',
        medium: 'bg-yellow-100 text-yellow-800 border-yellow-500',
        low: 'bg-green-100 text-green-800 border-green-500'
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">
                    {risk ? 'Modifier le Risque' : 'Nouveau Risque'}
                </h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Titre du Risque *
                    </label>
                    <input
                        type="text"
                        name="risk_title"
                        value={formData.risk_title}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description *
                    </label>
                    <textarea
                        name="risk_description"
                        value={formData.risk_description}
                        onChange={handleChange}
                        required
                        rows="4"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Catégorie *
                        </label>
                        <select
                            name="risk_category"
                            value={formData.risk_category}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="technique">Technique</option>
                            <option value="financier">Financier</option>
                            <option value="operationnel">Opérationnel</option>
                            <option value="juridique">Juridique</option>
                            <option value="environnemental">Environnemental</option>
                            <option value="autre">Autre</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Probabilité *
                        </label>
                        <select
                            name="probability"
                            value={formData.probability}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="low">Faible</option>
                            <option value="medium">Moyenne</option>
                            <option value="high">Élevée</option>
                            <option value="critical">Critique</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Impact *
                        </label>
                        <select
                            name="impact"
                            value={formData.impact}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="low">Faible</option>
                            <option value="medium">Moyen</option>
                            <option value="high">Élevé</option>
                            <option value="critical">Critique</option>
                        </select>
                    </div>
                </div>

                {/* Niveau de risque calculé */}
                <div className={`p-4 rounded-lg border-2 ${riskLevelColors[riskLevel]}`}>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-semibold">Niveau de Risque Calculé</p>
                            <p className="text-sm">Basé sur la probabilité et l'impact</p>
                        </div>
                        <span className="text-2xl font-bold uppercase">{riskLevel}</span>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Stratégie de Mitigation
                    </label>
                    <textarea
                        name="mitigation_strategy"
                        value={formData.mitigation_strategy}
                        onChange={handleChange}
                        rows="4"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Statut de Mitigation *
                        </label>
                        <select
                            name="mitigation_status"
                            value={formData.mitigation_status}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="identified">Identifié</option>
                            <option value="mitigating">En cours de mitigation</option>
                            <option value="mitigated">Mitigé</option>
                            <option value="accepted">Accepté</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Personne Responsable
                        </label>
                        <select
                            name="responsible_person_id"
                            value={formData.responsible_person_id}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="">Sélectionner une personne</option>
                            {users.map(user => (
                                <option key={user.id} value={user.id}>
                                    {user.full_name || user.email}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date d'Identification *
                        </label>
                        <input
                            type="date"
                            name="identified_date"
                            value={formData.identified_date}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de Résolution Prévue
                        </label>
                        <input
                            type="date"
                            name="expected_resolution_date"
                            value={formData.expected_resolution_date}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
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
                                {risk ? 'Enregistrer' : 'Créer'}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default RiskForm;

