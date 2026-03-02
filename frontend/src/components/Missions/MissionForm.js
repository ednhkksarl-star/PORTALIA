import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';

const MissionForm = ({ onClose, mission }) => {
    const getCurrentDate = () => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    };

    const [formData, setFormData] = useState({
        // Référence
        reference_number: '',
        // Personnes désignées (liste)
        designated_persons: [{ title: 'Hon.', name: '', function: '', role: '' }],
        // Mission
        objective: '',
        locations: '',
        start_date: '',
        end_date: '',
        classification: 'public',
        risk_level: 'low',
        budget_estimated: '',
        budget_currency: 'CDF',
        // Détails administratifs
        mission_fees: 'À charge du MISDAC',
        transport_means: 'Véhicule de service',
        // Signature
        signature_location: 'Kinshasa',
        signature_date: getCurrentDate(),
        signatory_name: 'Le Secrétaire Général',
        signatory_title: 'Pour le Ministre',
    });

    // Préremplir le formulaire en cas d'édition
    useEffect(() => {
        if (mission) {
            const meta = mission.metadata || {};
            setFormData({
                reference_number: meta.reference_number || '',
                designated_persons: meta.designated_persons || [{ title: 'Hon.', name: '', function: '', role: '' }],
                objective: mission.objective || '',
                locations: mission.locations ? mission.locations.join(', ') : '',
                start_date: mission.start_date || '',
                end_date: mission.end_date || '',
                classification: mission.classification || 'public',
                risk_level: mission.risk_level || 'low',
                budget_estimated: mission.budget_estimated || '',
                budget_currency: mission.budget_currency || 'CDF',
                mission_fees: meta.mission_fees || 'À charge du MISDAC',
                transport_means: meta.transport_means || 'Véhicule de service',
                signature_location: meta.signature_location || 'Kinshasa',
                signature_date: meta.signature_date || getCurrentDate(),
                signatory_name: meta.signatory_name || 'Le Secrétaire Général',
                signatory_title: meta.signatory_title || 'Pour le Ministre',
            });
        }
    }, [mission]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handlePersonChange = (index, field, value) => {
        const newPersons = [...formData.designated_persons];
        newPersons[index][field] = value;
        setFormData({ ...formData, designated_persons: newPersons });
    };

    const addPerson = () => {
        setFormData({
            ...formData,
            designated_persons: [...formData.designated_persons, { title: 'Hon.', name: '', function: '', role: '' }],
        });
    };

    const removePerson = (index) => {
        const newPersons = formData.designated_persons.filter((_, i) => i !== index);
        setFormData({ ...formData, designated_persons: newPersons });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Utilisateur non connecté');
            const locationsArray = formData.locations.split(',').map(l => l.trim());
            const missionPayload = {
                objective: formData.objective,
                locations: locationsArray,
                start_date: formData.start_date,
                end_date: formData.end_date,
                classification: formData.classification,
                risk_level: formData.risk_level,
                budget_estimated: formData.budget_estimated,
                budget_currency: formData.budget_currency || 'CDF',
                metadata: {
                    reference_number: formData.reference_number,
                    designated_persons: formData.designated_persons,
                    mission_fees: formData.mission_fees,
                    transport_means: formData.transport_means,
                    signature_location: formData.signature_location,
                    signature_date: formData.signature_date,
                    signatory_name: formData.signatory_name,
                    signatory_title: formData.signatory_title,
                },
            };
            let query;
            if (mission && mission.id) {
                query = supabase.from('missions').update(missionPayload).eq('id', mission.id);
            } else {
                missionPayload.agent_id = user.id;
                missionPayload.created_by = user.id;
                missionPayload.status = 'draft';
                query = supabase.from('missions').insert([missionPayload]);
            }
            const { error } = await query;
            if (error) throw error;
            onClose();
        } catch (err) {
            setError('Erreur lors de ' + (mission && mission.id ? 'la modification' : 'la création') + ' : ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 border-b pb-4 sticky top-0 bg-white z-10">
                <h2 className="text-xl font-bold text-gray-800">
                    <i className="fas fa-file-alt mr-2 text-primary"></i>
                    {mission ? 'Modifier Ordre de Mission' : 'Nouvel Ordre de Mission'}
                </h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>
            <ErrorModal
                isOpen={!!error}
                title="Erreur"
                message={error}
                type="error"
                onClose={() => setError('')}
                buttonText="Fermer"
            />
            <form onSubmit={handleSubmit}>
                {/* SECTION 1: RÉFÉRENCE */}
                <div className="bg-blue-50 p-4 rounded-lg mb-6">
                    <h3 className="font-bold text-gray-800 mb-3 flex items-center">
                        <i className="fas fa-hashtag mr-2 text-blue-600"></i>
                        Numéro de Référence
                    </h3>
                    <input
                        type="text"
                        name="reference_number"
                        required
                        placeholder="Ex: 096/CAB/P/AN/2021"
                        className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                        value={formData.reference_number}
                        onChange={handleChange}
                    />
                    <p className="text-xs text-gray-600 mt-1">Format suggéré : N°/CAB/P/AN/ANNÉE</p>
                </div>
                {/* SECTION 2: PERSONNES DÉSIGNÉES */}
                <div className="bg-green-50 p-4 rounded-lg mb-6">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-gray-800 flex items-center">
                            <i className="fas fa-users mr-2 text-green-600"></i>
                            Personne(s) Désignée(s)
                        </h3>
                        <button
                            type="button"
                            onClick={addPerson}
                            className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                        >
                            <i className="fas fa-plus mr-1"></i>
                            Ajouter une personne
                        </button>
                    </div>
                    {formData.designated_persons.map((person, index) => (
                        <div key={index} className="bg-white p-3 rounded border border-gray-200 mb-3">
                            <div className="flex justify-between items-center mb-2">
                                <span className="font-semibold text-sm text-gray-700">Personne {index + 1}</span>
                                {formData.designated_persons.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removePerson(index)}
                                        className="text-red-500 hover:text-red-700 text-sm"
                                    >
                                        <i className="fas fa-trash"></i>
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Titre</label>
                                    <select
                                        className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        value={person.title}
                                        onChange={(e) => handlePersonChange(index, 'title', e.target.value)}
                                    >
                                        <option value="Hon.">Hon.</option>
                                        <option value="M.">M.</option>
                                        <option value="Mme">Mme</option>
                                        <option value="Dr.">Dr.</option>
                                        <option value="Prof.">Prof.</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Nom complet *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Ex: MAFUTA KABONGO Guy"
                                        className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        value={person.name}
                                        onChange={(e) => handlePersonChange(index, 'name', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Fonction *</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Ex: Député national"
                                        className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        value={person.function}
                                        onChange={(e) => handlePersonChange(index, 'function', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Rôle (optionnel)</label>
                                    <input
                                        type="text"
                                        placeholder="Ex: Chef de la délégation"
                                        className="w-full p-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        value={person.role}
                                        onChange={(e) => handlePersonChange(index, 'role', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {/* SECTION 3: DÉTAILS DE LA MISSION */}
                <div className="bg-yellow-50 p-4 rounded-lg mb-6">
                    <h3 className="font-bold text-gray-800 mb-3 flex items-center">
                        <i className="fas fa-map-marked-alt mr-2 text-yellow-600"></i>
                        Détails de la Mission
                    </h3>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Lieu(x) de la mission *</label>
                        <input
                            type="text"
                            name="locations"
                            required
                            placeholder="Ex: Washington (USA)"
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.locations}
                            onChange={handleChange}
                        />
                        <p className="text-xs text-gray-600 mt-1">Séparez par des virgules si plusieurs lieux</p>
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Objet de la mission *</label>
                        <textarea
                            name="objective"
                            required
                            rows="3"
                            placeholder="Ex: Rencontre entre les parlementaires de la RDC et les politiciens de l'État de Washington."
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.objective}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date de départ *</label>
                            <input
                                type="date"
                                name="start_date"
                                required
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.start_date}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date de retour *</label>
                            <input
                                type="date"
                                name="end_date"
                                required
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.end_date}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </div>
                {/* SECTION 4: FRAIS ET TRANSPORT */}
                <div className="bg-purple-50 p-4 rounded-lg mb-6">
                    <h3 className="font-bold text-gray-800 mb-3 flex items-center">
                        <i className="fas fa-money-bill-wave mr-2 text-purple-600"></i>
                        Frais et Transport
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Frais de mission</label>
                            <input
                                type="text"
                                name="mission_fees"
                                placeholder="Ex: À charge de l'Assemblée nationale"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.mission_fees}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Moyen de transport</label>
                            <select
                                name="transport_means"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.transport_means}
                                onChange={handleChange}
                            >
                                <option value="Véhicule de service">Véhicule de service</option>
                                <option value="Avion">Avion</option>
                                <option value="Train">Train</option>
                                <option value="Bateau">Bateau</option>
                                <option value="Autre">Autre</option>
                            </select>
                        </div>
                    </div>
                    {/* Classification et Niveau de risque */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Classification</label>
                            <select
                                name="classification"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.classification}
                                onChange={handleChange}
                            >
                                <option value="public">Public</option>
                                <option value="confidentiel">Confidentiel</option>
                                <option value="secret">Secret</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Niveau de risque</label>
                            <select
                                name="risk_level"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.risk_level}
                                onChange={handleChange}
                            >
                                <option value="low">Faible</option>
                                <option value="medium">Moyen</option>
                                <option value="high">Élevé</option>
                            </select>
                        </div>
                    </div>
                    {/* Budget Estimé - Ligne séparée */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Budget Estimé</label>
                        <div className="flex gap-2">
                            <input
                                type="number"
                                name="budget_estimated"
                                placeholder="Ex: 55000"
                                className="flex-1 p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.budget_estimated}
                                onChange={handleChange}
                            />
                            <select
                                name="budget_currency"
                                className="w-24 p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.budget_currency}
                                onChange={handleChange}
                            >
                                <option value="CDF">CDF</option>
                                <option value="USD">USD</option>
                            </select>
                        </div>
                    </div>
                </div>
                {/* SECTION 5: SIGNATURE */}
                <div className="bg-gray-50 p-4 rounded-lg mb-6">
                    <h3 className="font-bold text-gray-800 mb-3 flex items-center">
                        <i className="fas fa-signature mr-2 text-gray-600"></i>
                        Informations de Signature
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Fait à</label>
                            <input
                                type="text"
                                name="signature_location"
                                placeholder="Ex: Kinshasa"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.signature_location}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date de signature</label>
                            <input
                                type="date"
                                name="signature_date"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.signature_date}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Titre du signataire</label>
                            <input
                                type="text"
                                name="signatory_title"
                                placeholder="Ex: Pour le Ministre"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.signatory_title}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nom du signataire</label>
                            <input
                                type="text"
                                name="signatory_name"
                                placeholder="Ex: MBOSO N'KODIA PWANGA Christophe"
                                className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                value={formData.signatory_name}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </div>
                {/* BOUTONS */}
                <div className="flex justify-end space-x-3 sticky bottom-0 bg-white pt-4 border-t">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                    >
                        <i className="fas fa-times mr-2"></i>
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-2 bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                {mission ? 'Modification...' : 'Création...'}
                            </>
                        ) : (
                            <>
                                <i className="fas fa-check mr-2"></i>
                                {mission ? 'Modifier Ordre de Mission' : 'Créer Ordre de Mission'}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default MissionForm;
