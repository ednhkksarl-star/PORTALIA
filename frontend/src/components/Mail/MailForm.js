import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';

const MailForm = ({ type, onClose }) => {
    const [formData, setFormData] = useState({
        reference_number: '', // Manual input
        subject: '',
        sender: '',
        recipient: '',
        classification: 'public',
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
            const { error } = await supabase
                .from('mail_entries')
                .insert([{
                    ...formData,
                    type: type,
                    status: 'registered',
                }]);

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
                <h2 className="text-xl font-bold text-gray-800">
                    {type === 'incoming' ? 'Nouveau Courrier Entrant' : 'Nouveau Courrier Sortant'}
                </h2>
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
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Objet *</label>
                    <input
                        type="text"
                        name="subject"
                        required
                        className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                        value={formData.subject}
                        onChange={handleChange}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Référence *</label>
                        <input
                            type="text"
                            name="reference_number"
                            required
                            placeholder="Ex: REF/2025/001"
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.reference_number}
                            onChange={handleChange}
                        />
                    </div>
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
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            {type === 'incoming' ? 'Expéditeur *' : 'Expéditeur (Interne)'}
                        </label>
                        <input
                            type="text"
                            name="sender"
                            required={type === 'incoming'}
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.sender}
                            onChange={handleChange}
                            placeholder={type === 'incoming' ? 'Ex: Ministère de la Santé' : 'Votre Service'}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            {type === 'incoming' ? 'Destinataire (Interne)' : 'Destinataire *'}
                        </label>
                        <input
                            type="text"
                            name="recipient"
                            required={type === 'outgoing'}
                            className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                            value={formData.recipient}
                            onChange={handleChange}
                            placeholder={type === 'incoming' ? 'Votre Service' : 'Ex: Préfecture de Kinshasa'}
                        />
                    </div>
                </div>

                <div className="mb-6">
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
                        {loading ? 'Enregistrement...' : 'Enregistrer'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default MailForm;
