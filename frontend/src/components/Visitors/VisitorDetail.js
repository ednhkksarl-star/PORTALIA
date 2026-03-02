import React, { useState, useEffect } from 'react';
import { isAdminRoleSync, isChefServiceRole, isAgentAccueilRole, fetchRoles, isProtocoleOrientationRole, isChefProtocoleRole, isReceptionCentraleRole, isAnyProtocolRole } from '../../services/roleService';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';
import IdentityDocumentUpload from './IdentityDocumentUpload';
import IdentityDocumentSearch from './IdentityDocumentSearch';

// Composant pour gérer le fallback des images
const ImageWithFallback = ({ src, fallbackSrc, originalSrc, alt, ...props }) => {
    const [imgSrc, setImgSrc] = useState(src || fallbackSrc || originalSrc);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setImgSrc(src || fallbackSrc || originalSrc);
        setHasError(false);
    }, [src, fallbackSrc, originalSrc]);

    const handleError = () => {
        if (hasError) return; // Éviter les boucles infinies

        if (imgSrc === src && fallbackSrc) {
            console.log('Image load error (signed), trying fallback:', fallbackSrc);
            setImgSrc(fallbackSrc);
        } else if ((imgSrc === src || imgSrc === fallbackSrc) && originalSrc) {
            console.log('Image load error (fallback), trying original:', originalSrc);
            setImgSrc(originalSrc);
        } else {
            console.error('All image sources failed for:', alt);
            setHasError(true);
        }
    };

    if (hasError) {
        return (
            <div className={`flex items-center justify-center bg-gray-100 text-gray-400 ${props.className}`}>
                <div className="text-center p-2">
                    <i className="fas fa-image-slash text-2xl mb-1"></i>
                    <p className="text-xs">Image non disponible</p>
                </div>
            </div>
        );
    }

    return (
        <img
            {...props}
            src={imgSrc}
            alt={alt}
            onError={handleError}
        />
    );
};

const VisitorDetail = ({ visitor, profile, onClose, onUpdate }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [status, setStatus] = useState(visitor?.status || 'expected');
    const [processingNotes, setProcessingNotes] = useState(visitor?.processing_notes || '');
    const [entities, setEntities] = useState([]);
    const [assignedEntity, setAssignedEntity] = useState(visitor?.service_concerné_id || '');
    const [showUploadDocument, setShowUploadDocument] = useState(false);
    const [identityDocuments, setIdentityDocuments] = useState([]);
    const [loadingDocuments, setLoadingDocuments] = useState(false);
    const [rolesCache, setRolesCache] = useState([]);
    const [isProtocoleOrientation, setIsProtocoleOrientation] = useState(false);
    const [isProtocolRole, setIsProtocolRole] = useState(false);
    const [editingArrivalTime, setEditingArrivalTime] = useState(false);
    const [editingDepartureTime, setEditingDepartureTime] = useState(false);
    const [arrivalTime, setArrivalTime] = useState('');
    const [departureTime, setDepartureTime] = useState('');

    useEffect(() => {
        fetchEntities();
        if (visitor?.id) {
            fetchIdentityDocuments();
        }
        // Charger les rôles pour les vérifications
        fetchRoles().then(setRolesCache).catch(console.error);
    }, [visitor]);

    useEffect(() => {
        if (profile?.role && rolesCache.length > 0) {
            setIsProtocoleOrientation(isProtocoleOrientationRole(profile.role, rolesCache));
            setIsProtocolRole(isAnyProtocolRole(profile.role, rolesCache));
        }
    }, [profile?.role, rolesCache]);

    useEffect(() => {
        // Initialiser les heures d'arrivée et de départ pour l'édition
        if (visitor) {
            const formatTimeForInput = (timestamp) => {
                if (!timestamp) return '';
                const date = new Date(timestamp);
                const hours = String(date.getHours()).padStart(2, '0');
                const minutes = String(date.getMinutes()).padStart(2, '0');
                return `${hours}:${minutes}`;
            };
            setArrivalTime(formatTimeForInput(visitor.check_in_time));
            setDepartureTime(formatTimeForInput(visitor.check_out_time));
        }
    }, [visitor]);

    const fetchIdentityDocuments = async () => {
        if (!visitor?.id) return;

        try {
            setLoadingDocuments(true);
            const { data, error } = await supabase
                .from('identity_documents')
                .select('*')
                .eq('visitor_id', visitor.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Générer des URLs signées pour chaque document
            const documentsWithSignedUrls = await Promise.all(
                (data || []).map(async (doc) => {
                    const docWithUrls = { ...doc };

                    // Fonction pour traiter l'URL/Chemin de l'image
                    const processImageUrl = async (urlOrPath) => {
                        if (!urlOrPath) return null;

                        // Cas 1: Base64 (Legacy ou spécifique)
                        if (urlOrPath.startsWith('data:')) {
                            return urlOrPath;
                        }

                        // Cas 2: URL publique complète (http/https)
                        if (urlOrPath.startsWith('http')) {
                            return urlOrPath;
                        }

                        // Cas 3: Chemin Supabase Storage
                        // Nettoyer le chemin
                        let path = urlOrPath;

                        if (path.includes('/storage/v1/object/public/')) {
                            path = path.split('/storage/v1/object/public/')[1];
                        } else if (path.includes('/storage/v1/object/sign/')) {
                            path = path.split('/storage/v1/object/sign/')[1];
                        }

                        if (path.startsWith('identity-documents/')) {
                            path = path.replace('identity-documents/', '');
                        }

                        path = path.split('?')[0];

                        // Essayer de signer l'URL
                        try {
                            const { data: signedUrlData, error: signedError } = await supabase.storage
                                .from('identity-documents')
                                .createSignedUrl(path, 3600);

                            if (!signedError && signedUrlData) {
                                return signedUrlData.signedUrl;
                            } else {
                                console.warn('Error creating signed URL:', signedError);
                                // Fallback: retourner le chemin original ou essayer de construire une URL publique
                                return urlOrPath;
                            }
                        } catch (err) {
                            console.error('Error generating signed URL:', err);
                            return urlOrPath;
                        }
                    };

                    // Traiter recto
                    if (doc.front_image_url) {
                        docWithUrls.front_image_url_signed = await processImageUrl(doc.front_image_url);
                    }

                    // Traiter verso
                    if (doc.back_image_url) {
                        docWithUrls.back_image_url_signed = await processImageUrl(doc.back_image_url);
                    }

                    return docWithUrls;
                })
            );

            setIdentityDocuments(documentsWithSignedUrls);
        } catch (err) {
            console.error('Error fetching identity documents:', err);
        } finally {
            setLoadingDocuments(false);
        }
    };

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

    const handleSaveArrivalTime = async () => {
        if (!visitor) return;

        setLoading(true);
        setError('');

        try {
            const scheduledDate = visitor.scheduled_date ? new Date(visitor.scheduled_date) : new Date();
            let checkInTimestamp = null;

            if (arrivalTime) {
                const [hours, minutes] = arrivalTime.split(':');
                checkInTimestamp = new Date(scheduledDate);
                checkInTimestamp.setHours(parseInt(hours), parseInt(minutes), 0, 0);
            }

            // Déterminer le statut automatiquement
            let newStatus = visitor.status;
            if (checkInTimestamp && !visitor.check_out_time) {
                // Si arrivée enregistrée et pas de départ → Présent
                newStatus = 'present';
            } else if (!checkInTimestamp && !visitor.check_out_time) {
                // Si pas d'arrivée et pas de départ → Attendu
                newStatus = 'expected';
            }

            const updateData = {
                check_in_time: checkInTimestamp ? checkInTimestamp.toISOString() : null,
                updated_at: new Date().toISOString()
            };

            // Mettre à jour le statut seulement si nécessaire
            if (newStatus !== visitor.status) {
                updateData.status = newStatus;
            }

            const { error } = await supabase
                .from('visitors')
                .update(updateData)
                .eq('id', visitor.id);

            if (error) throw error;

            // Mettre à jour le statut local si nécessaire
            if (newStatus !== visitor.status) {
                setStatus(newStatus);
            }

            setEditingArrivalTime(false);
            if (onUpdate) {
                onUpdate();
            }
        } catch (err) {
            console.error('Error updating arrival time:', err);
            setError(err.message || 'Erreur lors de la mise à jour de l\'heure d\'arrivée');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveDepartureTime = async () => {
        if (!visitor) return;

        setLoading(true);
        setError('');

        try {
            const scheduledDate = visitor.scheduled_date ? new Date(visitor.scheduled_date) : new Date();
            let checkOutTimestamp = null;

            if (departureTime) {
                const [hours, minutes] = departureTime.split(':');
                checkOutTimestamp = new Date(scheduledDate);
                checkOutTimestamp.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                
                // Si l'heure de départ est avant l'heure d'arrivée, c'est le lendemain
                const checkInTime = visitor.check_in_time || (arrivalTime ? (() => {
                    const [h, m] = arrivalTime.split(':');
                    const date = new Date(scheduledDate);
                    date.setHours(parseInt(h), parseInt(m), 0, 0);
                    return date;
                })() : null);

                if (checkInTime && checkOutTimestamp < new Date(checkInTime)) {
                    checkOutTimestamp.setDate(checkOutTimestamp.getDate() + 1);
                }
            }

            // Déterminer le statut automatiquement
            let newStatus = visitor.status;
            const hasCheckIn = visitor.check_in_time || arrivalTime;
            
            if (checkOutTimestamp && hasCheckIn) {
                // Si départ enregistré et arrivée existe → Parti
                newStatus = 'departed';
            } else if (hasCheckIn && !checkOutTimestamp) {
                // Si arrivée existe et pas de départ → Présent
                newStatus = 'present';
            } else if (!hasCheckIn && !checkOutTimestamp) {
                // Si ni arrivée ni départ → Attendu
                newStatus = 'expected';
            }

            const updateData = {
                check_out_time: checkOutTimestamp ? checkOutTimestamp.toISOString() : null,
                updated_at: new Date().toISOString()
            };

            // Mettre à jour le statut seulement si nécessaire
            if (newStatus !== visitor.status) {
                updateData.status = newStatus;
            }

            const { error } = await supabase
                .from('visitors')
                .update(updateData)
                .eq('id', visitor.id);

            if (error) throw error;

            // Mettre à jour le statut local si nécessaire
            if (newStatus !== visitor.status) {
                setStatus(newStatus);
            }

            setEditingDepartureTime(false);
            if (onUpdate) {
                onUpdate();
            }
        } catch (err) {
            console.error('Error updating departure time:', err);
            setError(err.message || 'Erreur lors de la mise à jour de l\'heure de départ');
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
    const canModifyStatus = isAdminRoleSync(profile?.role, rolesCache) ||
        (profile?.role && rolesCache.find(r => r.code === profile.role && (r.code.includes('chef') || r.code.includes('accueil')))) ||
        isProtocoleOrientation;

    // Fonction pour marquer le visiteur comme "en cours" (protocole orientation)
    const handleMarkInProgress = async () => {
        if (!visitor) return;
        setLoading(true);
        setError('');

        try {
            const updateData = {
                status: 'in_progress',
                processing_notes: processingNotes || `Visiteur orienté vers le bureau de ${visitor.host_name} le ${new Date().toLocaleString('fr-FR')}`,
            };

            // Si assigné à un service
            if (assignedEntity) {
                updateData.service_concerné_id = assignedEntity;
            }

            const { error } = await supabase
                .from('visitors')
                .update(updateData)
                .eq('id', visitor.id);

            if (error) throw error;

            setStatus('in_progress');
            if (onUpdate) onUpdate();
        } catch (err) {
            setError('Erreur lors de la mise à jour : ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    // Fonction pour orienter le visiteur (protocole orientation)
    const handleOrientVisitor = async () => {
        if (!visitor) return;
        setLoading(true);
        setError('');

        try {
            const updateData = {
                status: 'in_progress',
                processing_notes: processingNotes || `Visiteur orienté vers le bureau de ${visitor.host_name} le ${new Date().toLocaleString('fr-FR')}. Le hôte a été contacté.`,
            };

            // Si assigné à un service
            if (assignedEntity) {
                updateData.service_concerné_id = assignedEntity;
            }

            const { error } = await supabase
                .from('visitors')
                .update(updateData)
                .eq('id', visitor.id);

            if (error) throw error;

            setStatus('in_progress');
            if (onUpdate) onUpdate();
        } catch (err) {
            setError('Erreur lors de l\'orientation : ' + err.message);
        } finally {
            setLoading(false);
        }
    };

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

                    <ErrorModal
                        isOpen={!!error}
                        title="Erreur"
                        message={error}
                        type="error"
                        onClose={() => setError('')}
                        buttonText="Fermer"
                    />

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
                                {/* Informations programmées (pour les visiteurs issus d'audiences) */}
                                {visitor.audience_request_id && (visitor.scheduled_date || visitor.scheduled_time) && (
                                    <>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                <i className="fas fa-calendar-alt mr-1"></i>
                                                Date programmée
                                            </label>
                                            <p className="text-gray-800">
                                                {visitor.scheduled_date
                                                    ? new Date(visitor.scheduled_date).toLocaleDateString('fr-FR', {
                                                        weekday: 'long',
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric'
                                                    })
                                                    : '-'}
                                            </p>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                <i className="fas fa-clock mr-1"></i>
                                                Heure programmée
                                            </label>
                                            <p className="text-gray-800">
                                                {visitor.scheduled_time
                                                    ? visitor.scheduled_time.substring(0, 5)
                                                    : '-'}
                                            </p>
                                        </div>
                                    </>
                                )}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        <i className="fas fa-sign-in-alt mr-1"></i>
                                        Heure d'arrivée
                                    </label>
                                    {isProtocolRole && editingArrivalTime ? (
                                        <div className="flex gap-2 items-center">
                                            <input
                                                type="time"
                                                value={arrivalTime}
                                                onChange={(e) => setArrivalTime(e.target.value)}
                                                className="px-3 py-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                                disabled={loading}
                                            />
                                            <button
                                                onClick={handleSaveArrivalTime}
                                                disabled={loading}
                                                className="px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                title="Enregistrer"
                                            >
                                                <i className="fas fa-check"></i>
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setEditingArrivalTime(false);
                                                    setArrivalTime(visitor.check_in_time ? (() => {
                                                        const date = new Date(visitor.check_in_time);
                                                        const hours = String(date.getHours()).padStart(2, '0');
                                                        const minutes = String(date.getMinutes()).padStart(2, '0');
                                                        return `${hours}:${minutes}`;
                                                    })() : '');
                                                }}
                                                disabled={loading}
                                                className="px-3 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                title="Annuler"
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <p className="text-gray-800 flex-1">
                                                {visitor.check_in_time
                                                    ? new Date(visitor.check_in_time).toLocaleString('fr-FR', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })
                                                    : '-'}
                                            </p>
                                            {isProtocolRole && (
                                                <button
                                                    onClick={() => setEditingArrivalTime(true)}
                                                    className="px-2 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                                                    title="Modifier l'heure d'arrivée"
                                                >
                                                    <i className="fas fa-edit"></i>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        <i className="fas fa-sign-out-alt mr-1"></i>
                                        Heure de départ
                                    </label>
                                    {isProtocolRole && editingDepartureTime ? (
                                        <div className="flex gap-2 items-center">
                                            <input
                                                type="time"
                                                value={departureTime}
                                                onChange={(e) => setDepartureTime(e.target.value)}
                                                className="px-3 py-2 border border-gray-300 rounded focus:ring-primary focus:border-primary"
                                                disabled={loading}
                                            />
                                            <button
                                                onClick={handleSaveDepartureTime}
                                                disabled={loading}
                                                className="px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                title="Enregistrer"
                                            >
                                                <i className="fas fa-check"></i>
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setEditingDepartureTime(false);
                                                    setDepartureTime(visitor.check_out_time ? (() => {
                                                        const date = new Date(visitor.check_out_time);
                                                        const hours = String(date.getHours()).padStart(2, '0');
                                                        const minutes = String(date.getMinutes()).padStart(2, '0');
                                                        return `${hours}:${minutes}`;
                                                    })() : '');
                                                }}
                                                disabled={loading}
                                                className="px-3 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                title="Annuler"
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <p className="text-gray-800 flex-1">
                                                {visitor.check_out_time
                                                    ? new Date(visitor.check_out_time).toLocaleString('fr-FR', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })
                                                    : '-'}
                                            </p>
                                            {isProtocolRole && (
                                                <button
                                                    onClick={() => setEditingDepartureTime(true)}
                                                    className="px-2 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                                                    title="Modifier l'heure de départ"
                                                >
                                                    <i className="fas fa-edit"></i>
                                                </button>
                                            )}
                                        </div>
                                    )}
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

                            {/* Actions spécifiques pour Protocole Orientation */}
                            {isProtocoleOrientation && visitor.status !== 'departed' && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <h3 className="text-sm font-semibold text-blue-800 mb-3">
                                        <i className="fas fa-route mr-2"></i>
                                        Actions Protocole Orientation
                                    </h3>
                                    <div className="flex flex-wrap gap-3">
                                        {visitor.status !== 'in_progress' && (
                                            <button
                                                onClick={handleMarkInProgress}
                                                disabled={loading}
                                                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                                            >
                                                <i className="fas fa-clock mr-2"></i>
                                                Marquer en cours
                                            </button>
                                        )}
                                        <button
                                            onClick={handleOrientVisitor}
                                            disabled={loading || visitor.status === 'departed'}
                                            className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                                        >
                                            <i className="fas fa-directions mr-2"></i>
                                            Orienter vers le bureau
                                        </button>
                                    </div>
                                    <p className="text-xs text-blue-600 mt-2">
                                        <i className="fas fa-info-circle mr-1"></i>
                                        Après avoir orienté le visiteur, contactez le hôte concerné via votre téléphone fixe.
                                    </p>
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
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${status === 'present'
                                                ? 'bg-green-500 text-white cursor-not-allowed'
                                                : 'bg-green-100 text-green-800 hover:bg-green-200'
                                                }`}
                                        >
                                            Présent
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange('departed')}
                                            disabled={loading || status === 'departed'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${status === 'departed'
                                                ? 'bg-gray-500 text-white cursor-not-allowed'
                                                : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                                                }`}
                                        >
                                            Parti
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange('in_progress')}
                                            disabled={loading || status === 'in_progress'}
                                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${status === 'in_progress'
                                                ? 'bg-blue-500 text-white cursor-not-allowed'
                                                : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                                }`}
                                        >
                                            En cours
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

                            {/* Section Pièces d'Identité */}
                            <div className="border-t pt-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-bold text-gray-800">
                                        <i className="fas fa-id-card mr-2"></i>
                                        Pièces d'Identité
                                    </h3>
                                    <button
                                        onClick={() => setShowUploadDocument(true)}
                                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors text-sm"
                                    >
                                        <i className="fas fa-plus mr-2"></i>
                                        Ajouter/Scanner
                                    </button>
                                </div>

                                {loadingDocuments ? (
                                    <p className="text-gray-500 text-center py-4">Chargement...</p>
                                ) : identityDocuments.length === 0 ? (
                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                                        <i className="fas fa-id-card text-gray-400 text-3xl mb-2"></i>
                                        <p className="text-gray-600">Aucune pièce d'identité enregistrée</p>
                                        <p className="text-sm text-gray-500 mt-1">Cliquez sur "Ajouter/Scanner" pour enregistrer une pièce d'identité</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {identityDocuments.map((doc) => (
                                            <div key={doc.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div>
                                                        <h4 className="font-semibold text-gray-800">{doc.document_type}</h4>
                                                        {doc.document_number && (
                                                            <p className="text-sm text-gray-600">N° {doc.document_number}</p>
                                                        )}
                                                    </div>
                                                    {doc.is_verified && (
                                                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                                                            <i className="fas fa-check-circle mr-1"></i>
                                                            Vérifié
                                                        </span>
                                                    )}
                                                </div>

                                                {(doc.front_image_url_signed || doc.front_image_url) && (
                                                    <div className="mb-2">
                                                        <ImageWithFallback
                                                            src={doc.front_image_url_signed}
                                                            fallbackSrc={doc.front_image_url_public}
                                                            originalSrc={doc.front_image_url}
                                                            alt="Recto"
                                                            className="w-full h-32 object-cover rounded border border-gray-300 cursor-pointer hover:opacity-80"
                                                            onClick={() => window.open(doc.front_image_url_signed || doc.front_image_url_public || doc.front_image_url, '_blank')}
                                                        />
                                                        <p className="text-xs text-gray-500 mt-1">Recto</p>
                                                    </div>
                                                )}

                                                {(doc.back_image_url_signed || doc.back_image_url) && (
                                                    <div>
                                                        <ImageWithFallback
                                                            src={doc.back_image_url_signed}
                                                            fallbackSrc={doc.back_image_url_public}
                                                            originalSrc={doc.back_image_url}
                                                            alt="Verso"
                                                            className="w-full h-32 object-cover rounded border border-gray-300 cursor-pointer hover:opacity-80"
                                                            onClick={() => window.open(doc.back_image_url_signed || doc.back_image_url_public || doc.back_image_url, '_blank')}
                                                        />
                                                        <p className="text-xs text-gray-500 mt-1">Verso</p>
                                                    </div>
                                                )}

                                                <div className="mt-3 text-xs text-gray-500">
                                                    <p>Méthode: {doc.scan_method === 'camera' ? 'Caméra' : doc.scan_method === 'upload' ? 'Upload' : 'Manuel'}</p>
                                                    <p>Date: {new Date(doc.created_at).toLocaleDateString('fr-FR')}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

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

                    {/* Modal Upload Document */}
                    {showUploadDocument && visitor?.id && (
                        <IdentityDocumentUpload
                            visitorId={visitor.id}
                            visitor={visitor}
                            onSuccess={() => {
                                fetchIdentityDocuments();
                                setShowUploadDocument(false);
                                if (onUpdate) onUpdate();
                            }}
                            onClose={() => setShowUploadDocument(false)}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default VisitorDetail;

