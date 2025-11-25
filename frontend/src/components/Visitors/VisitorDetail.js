import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const VisitorDetail = ({ visitor, profile, onClose, onUpdate }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [status, setStatus] = useState(visitor?.status || 'expected');
    const [processingNotes, setProcessingNotes] = useState(visitor?.processing_notes || '');
    const [entities, setEntities] = useState([]);
    const [assignedEntity, setAssignedEntity] = useState(visitor?.service_concerné_id || '');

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

            if (error) throw error;
            setEntities(data || []);
        } catch (err) {
            console.error('Error fetching entities:', err);
        }
    };

    const handleStatusChange = async (newStatus) => {
        if (!visitor) return;

        setLoading(true);
        setError('');

        try {
            const updateData = {
                status: newStatus,
                processing_notes: processingNotes || null,
            };

            // Ajouter la date de traitement ou de rejet selon le statut
            if (newStatus === 'processed') {
                updateData.processed_at = new Date().toISOString();
                updateData.processed_by = profile?.id || null;
            } else if (newStatus === 'rejected') {
                updateData.rejected_at = new Date().toISOString();
            } else if (newStatus === 'present') {
                // Si on marque comme présent, enregistrer l'heure d'arrivée si pas déjà fait
                if (!visitor.check_in_time) {
                    updateData.check_in_time = new Date().toISOString();
                }
            } else if (newStatus === 'departed') {
                // Si on marque comme parti, enregistrer l'heure de départ si pas déjà fait
                if (!visitor.check_out_time) {
                    updateData.check_out_time = new Date().toISOString();
                }
            }

            // Si assigné à un service
            if (assignedEntity) {
                updateData.service_concerné_id = assignedEntity;
            }

            const { error } = await supabase
                .from('visitors')
                .update(updateData)
                .eq('id', visitor.id);

            if (error) throw error;

            setStatus(newStatus);
            if (onUpdate) onUpdate();
        } catch (err) {
            setError('Erreur lors de la mise à jour : ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'expected':
                return 'bg-yellow-100 text-yellow-800';
            case 'present':
                return 'bg-green-100 text-green-800';
            case 'departed':
                return 'bg-gray-100 text-gray-800';
            case 'in_progress':
                return 'bg-blue-100 text-blue-800';
            case 'processed':
                return 'bg-green-100 text-green-800';
            case 'rejected':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            'expected': 'Attendu',
            'present': 'Présent',
            'departed': 'Parti',
            'in_progress': 'En cours',
            'processed': 'Traité',
            'rejected': 'Rejeté'
        };
        return labels[status] || status;
    };

    // Vérifier si l'utilisateur peut modifier le statut
    const canModifyStatus = profile?.role === 'admin_national' || 
                           profile?.role === 'chef_service' || 
                           profile?.role === 'agent_accueil';

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6 border-b pb-4">
                        <h2 className="text-2xl font-bold text-gray-800">Détails du Visiteur</h2>
                        <button
                            onClick={onClose}
                            className="text-gray-500 hover:text-gray-700"
                        >
                            <i className="fas fa-times text-xl"></i>
                        </button>
                    </div>

                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                            {error}
                        </div>
                    )}

                    {visitor && (
                        <div className="space-y-6">
                            {/* Informations du visiteur */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Nom complet
                                    </label>
                                    <p className="text-gray-800 font-medium">{visitor.full_name}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Statut actuel
                                    </label>
                                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(visitor.status)}`}>
                                        {getStatusLabel(visitor.status)}
                                    </span>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Société
                                    </label>
                                    <p className="text-gray-800">{visitor.company || '-'}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Hôte (Personne visitée)
                                    </label>
                                    <p className="text-gray-800">{visitor.host_name}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Motif de visite
                                    </label>
                                    <p className="text-gray-800">{visitor.purpose}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Type de pièce
                                    </label>
                                    <p className="text-gray-800">{visitor.id_type || '-'}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Numéro de pièce
                                    </label>
                                    <p className="text-gray-800">{visitor.id_number || '-'}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Heure d'arrivée
                                    </label>
                                    <p className="text-gray-800">
                                        {visitor.check_in_time 
                                            ? new Date(visitor.check_in_time).toLocaleString('fr-FR')
                                            : '-'}
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Heure de départ
                                    </label>
                                    <p className="text-gray-800">
                                        {visitor.check_out_time 
                                            ? new Date(visitor.check_out_time).toLocaleString('fr-FR')
                                            : '-'}
                                    </p>
                                </div>
                            </div>

                            {/* Service concerné */}
                            {canModifyStatus && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Service concerné
                                    </label>
                                    <select
                                        value={assignedEntity}
                                        onChange={(e) => setAssignedEntity(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        disabled={loading}
                                    >
                                        <option value="">Sélectionner un service</option>
                                        {entities.map((entity) => (
                                            <option key={entity.id} value={entity.id}>
                                                {entity.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Notes de traitement */}
                            {canModifyStatus && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Notes de traitement
                                    </label>
                                    <textarea
                                        value={processingNotes}
                                        onChange={(e) => setProcessingNotes(e.target.value)}
                                        rows={4}
                                        className="w-full p-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                        placeholder="Ajouter des notes sur le traitement de ce visiteur..."
                                        disabled={loading}
                                    />
                                </div>
                            )}

                            {/* Actions de changement de statut */}
                            {canModifyStatus && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-3">
                                        Changer le statut
                                    </label>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                        <button
                                            onClick={() => handleStatusChange('present')}
                                            disabled={loading || status === 'present'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'present'
                                                    ? 'bg-green-500 text-white cursor-not-allowed'
                                                    : 'bg-green-100 text-green-800 hover:bg-green-200'
                                            }`}
                                        >
                                            Présent
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange('departed')}
                                            disabled={loading || status === 'departed'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'departed'
                                                    ? 'bg-gray-500 text-white cursor-not-allowed'
                                                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                                            }`}
                                        >
                                            Parti
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange('in_progress')}
                                            disabled={loading || status === 'in_progress'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'in_progress'
                                                    ? 'bg-blue-500 text-white cursor-not-allowed'
                                                    : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                            }`}
                                        >
                                            En cours
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange('processed')}
                                            disabled={loading || status === 'processed'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'processed'
                                                    ? 'bg-green-500 text-white cursor-not-allowed'
                                                    : 'bg-green-100 text-green-800 hover:bg-green-200'
                                            }`}
                                        >
                                            Traité
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange('rejected')}
                                            disabled={loading || status === 'rejected'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'rejected'
                                                    ? 'bg-red-500 text-white cursor-not-allowed'
                                                    : 'bg-red-100 text-red-800 hover:bg-red-200'
                                            }`}
                                        >
                                            Rejeté
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Informations de traitement */}
                            {visitor.processed_at && (
                                <div className="text-sm text-gray-600">
                                    <p><strong>Traité le :</strong> {new Date(visitor.processed_at).toLocaleString('fr-FR')}</p>
                                </div>
                            )}
                            {visitor.rejected_at && (
                                <div className="text-sm text-gray-600">
                                    <p><strong>Rejeté le :</strong> {new Date(visitor.rejected_at).toLocaleString('fr-FR')}</p>
                                </div>
                            )}

                            <div className="flex justify-end space-x-3 pt-4 border-t">
                                <button
                                    onClick={onClose}
                                    className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                                >
                                    Fermer
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VisitorDetail;

