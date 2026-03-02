import React, { useState, useEffect } from 'react';
import { isAdminRoleSync, isChefServiceRole, isAgentCourrierRole, fetchRoles } from '../../services/roleService';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';

const MailDetail = ({ mail, profile, onClose, onUpdate }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [status, setStatus] = useState(mail?.status || 'registered');
    const [processingNotes, setProcessingNotes] = useState(mail?.processing_notes || '');
    const [entities, setEntities] = useState([]);
    const [assignedEntity, setAssignedEntity] = useState(mail?.service_concerné_id || '');
    const [rolesCache, setRolesCache] = useState([]);

    useEffect(() => {
        fetchEntities();
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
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
        if (!mail) return;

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
            } else if (newStatus === 'rejected') {
                updateData.rejected_at = new Date().toISOString();
            }

            // Si assigné à un service
            if (assignedEntity) {
                updateData.service_concerné_id = assignedEntity;
            }

            const { error } = await supabase
                .from('mail_entries')
                .update(updateData)
                .eq('id', mail.id);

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
            case 'registered':
                return 'bg-gray-100 text-gray-800';
            case 'assigned':
                return 'bg-blue-100 text-blue-800';
            case 'in_progress':
                return 'bg-yellow-100 text-yellow-800';
            case 'processed':
                return 'bg-green-100 text-green-800';
            case 'rejected':
                return 'bg-red-100 text-red-800';
            case 'closed':
                return 'bg-purple-100 text-purple-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            'registered': 'Enregistré',
            'assigned': 'Assigné',
            'in_progress': 'En cours',
            'processed': 'Traité',
            'rejected': 'Rejeté',
            'closed': 'Fermé'
        };
        return labels[status] || status;
    };

    // Vérifier si l'utilisateur peut modifier le statut
    const canModifyStatus = isAdminRoleSync(profile?.role, rolesCache) || 
                           (profile?.role && rolesCache.find(r => r.code === profile.role && (r.code.includes('chef') || r.code.includes('courrier'))));

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6 border-b pb-4">
                        <h2 className="text-2xl font-bold text-gray-800">Détails du Courrier</h2>
                        <button
                            onClick={onClose}
                            className="text-gray-500 hover:text-gray-700"
                        >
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

                    {mail && (
                        <div className="space-y-6">
                            {/* Informations du courrier */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Référence
                                    </label>
                                    <p className="text-gray-800 font-mono">{mail.reference_number}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Statut actuel
                                    </label>
                                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(mail.status)}`}>
                                        {getStatusLabel(mail.status)}
                                    </span>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Objet
                                    </label>
                                    <p className="text-gray-800">{mail.subject}</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Type
                                    </label>
                                    <p className="text-gray-800 capitalize">
                                        {mail.type === 'incoming' ? 'Entrant' : 'Sortant'}
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        {mail.type === 'incoming' ? 'Expéditeur' : 'Destinataire'}
                                    </label>
                                    <p className="text-gray-800">
                                        {mail.type === 'incoming' ? mail.sender : mail.recipient}
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Classification
                                    </label>
                                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                                        mail.classification === 'secret' ? 'bg-red-100 text-red-800' :
                                        mail.classification === 'confidentiel' ? 'bg-orange-100 text-orange-800' :
                                        'bg-green-100 text-green-800'
                                    }`}>
                                        {mail.classification}
                                    </span>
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
                                        placeholder="Ajouter des notes sur le traitement de ce courrier..."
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
                                            onClick={() => handleStatusChange('assigned')}
                                            disabled={loading || status === 'assigned'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'assigned'
                                                    ? 'bg-blue-500 text-white cursor-not-allowed'
                                                    : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                            }`}
                                        >
                                            Assigné
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange('in_progress')}
                                            disabled={loading || status === 'in_progress'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'in_progress'
                                                    ? 'bg-yellow-500 text-white cursor-not-allowed'
                                                    : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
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
                                        <button
                                            onClick={() => handleStatusChange('closed')}
                                            disabled={loading || status === 'closed'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                                                status === 'closed'
                                                    ? 'bg-purple-500 text-white cursor-not-allowed'
                                                    : 'bg-purple-100 text-purple-800 hover:bg-purple-200'
                                            }`}
                                        >
                                            Fermé
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Informations de traitement */}
                            {mail.processed_at && (
                                <div className="text-sm text-gray-600">
                                    <p><strong>Traité le :</strong> {new Date(mail.processed_at).toLocaleString('fr-FR')}</p>
                                </div>
                            )}
                            {mail.rejected_at && (
                                <div className="text-sm text-gray-600">
                                    <p><strong>Rejeté le :</strong> {new Date(mail.rejected_at).toLocaleString('fr-FR')}</p>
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

export default MailDetail;

