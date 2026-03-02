import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';

const VisitorForm = ({ onClose }) => {
    // Obtenir l'heure actuelle au format HH:MM
    const getCurrentTime = () => {
        const now = new Date();
        return now.toTimeString().slice(0, 5); // Format HH:MM
    };

    const [formData, setFormData] = useState({
        full_name: '',
        company: '',
        id_type: 'CNI',
        id_number: '',
        host_name: '',
        purpose: '',
        check_in_time: getCurrentTime(), // Heure d'arrivée par défaut
        service_concerné_id: '',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [entities, setEntities] = useState([]);

    useEffect(() => {
        fetchEntities();
    }, []);

    const fetchEntities = async () => {
        try {
            const { data, error } = await supabase
                .from('entities')
                .select('*')
                .eq('type', 'service')
                .order('name');

            if (error) {
                console.error('Error fetching entities:', error);
                setError('Erreur lors du chargement des services : ' + error.message);
                return;
            }
            
            setEntities(data || []);
            
            if (!data || data.length === 0) {
                console.warn('Aucun service trouvé dans la base de données');
            }
        } catch (err) {
            console.error('Error fetching entities:', err);
            setError('Erreur lors du chargement des services : ' + (err.message || err));
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Créer un objet Date avec la date d'aujourd'hui et l'heure saisie
            const today = new Date();
            const [hours, minutes] = formData.check_in_time.split(':');
            today.setHours(parseInt(hours), parseInt(minutes), 0, 0);

            const insertData = {
                full_name: formData.full_name,
                company: formData.company,
                id_type: formData.id_type,
                id_number: formData.id_number,
                host_name: formData.host_name,
                purpose: formData.purpose,
                status: 'present',
                check_in_time: today.toISOString(),
            };

            // Ajouter service_concerné_id seulement s'il est sélectionné
            if (formData.service_concerné_id) {
                insertData.service_concerné_id = formData.service_concerné_id;
            }

            const { error } = await supabase
                .from('visitors')
                .insert([insertData]);

            if (error) throw error;
            onClose();
        } catch (err) {
            setError('Erreur lors de l\'enregistrement : ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
                <h2 className="text-xl font-bold text-gray-800">Enregistrer un Visiteur</h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>

            <ErrorModal
                isOpen={!!error}
                title="Erreur d'enregistrement"
                message={error}
                type="error"
                onClose={() => setError('')}
                buttonText="Fermer"
            />

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nom Complet *</label>
                        <input
                            type="text"
                            name="full_name"
                            required
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.full_name}
                            onChange={handleChange}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Société</label>
                        <input
                            type="text"
                            name="company"
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.company}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Type de Pièce</label>
                        <select
                            name="id_type"
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.id_type}
                            onChange={handleChange}
                        >
                            <option value="CNI">CNI</option>
                            <option value="Passeport">Passeport</option>
                            <option value="Permis">Permis de conduire</option>
                            <option value="Autre">Autre</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Numéro de Pièce</label>
                        <input
                            type="text"
                            name="id_number"
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.id_number}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Hôte (Personne visitée) *</label>
                        <input
                            type="text"
                            name="host_name"
                            required
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.host_name}
                            onChange={handleChange}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Motif de visite *</label>
                        <input
                            type="text"
                            name="purpose"
                            required
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.purpose}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Service concerné
                        </label>
                        <select
                            name="service_concerné_id"
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.service_concerné_id}
                            onChange={handleChange}
                        >
                            <option value="">Sélectionner un service</option>
                            {entities.length === 0 ? (
                                <option value="" disabled>Aucun service disponible</option>
                            ) : (
                                entities.map((entity) => (
                                    <option key={entity.id} value={entity.id}>
                                        {entity.name}
                                    </option>
                                ))
                            )}
                        </select>
                        {entities.length === 0 && (
                            <p className="text-xs text-yellow-600 mt-1">
                                ⚠️ Aucun service disponible. Créez d'abord un service dans la section "Services".
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            <i className="fas fa-clock mr-1 text-primary"></i>
                            Heure d'arrivée *
                        </label>
                        <input
                            type="time"
                            name="check_in_time"
                            required
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.check_in_time}
                            onChange={handleChange}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Heure actuelle pré-remplie, modifiable si nécessaire
                        </p>
                    </div>
                </div>

                <div className="flex justify-end space-x-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50"
                    >
                        {loading ? 'Enregistrement...' : 'Enregistrer Entrée'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default VisitorForm;
