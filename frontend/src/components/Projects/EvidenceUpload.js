import React, { useState } from 'react';
import { supabase } from '../../services/supabase';

const EvidenceUpload = ({ projectId, phaseId, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [formData, setFormData] = useState({
        evidence_type: 'photo',
        description: '',
        file: null,
        location_coordinates: null,
        taken_at: new Date().toISOString().split('T')[0]
    });
    const [preview, setPreview] = useState(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData(prev => ({ ...prev, file }));
            
            // Créer une preview pour les images
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPreview(reader.result);
                };
                reader.readAsDataURL(file);
            } else {
                setPreview(null);
            }
        }
    };

    const getLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setFormData(prev => ({
                        ...prev,
                        location_coordinates: {
                            lat: position.coords.latitude,
                            lng: position.coords.longitude
                        }
                    }));
                },
                (error) => {
                    console.error('Error getting location:', error);
                }
            );
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.file) {
            alert('Veuillez sélectionner un fichier');
            return;
        }

        setLoading(true);
        setUploading(true);

        try {
            // Uploader le fichier vers Supabase Storage
            const fileExt = formData.file.name.split('.').pop();
            const fileName = `${projectId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
            
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('project-evidences')
                .upload(fileName, formData.file, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (uploadError) throw uploadError;

            // Obtenir l'URL publique du fichier
            const { data: urlData } = supabase.storage
                .from('project-evidences')
                .getPublicUrl(fileName);

            // Enregistrer les métadonnées dans la base de données
            const evidenceData = {
                project_id: projectId,
                phase_id: phaseId || null,
                evidence_type: formData.evidence_type,
                file_path: urlData.publicUrl,
                file_name: formData.file.name,
                file_size: formData.file.size,
                mime_type: formData.file.type,
                description: formData.description || null,
                location_coordinates: formData.location_coordinates,
                taken_at: formData.taken_at ? new Date(formData.taken_at).toISOString() : null,
                uploaded_by: null // Sera rempli par le backend
            };

            const { error: dbError } = await supabase
                .from('project_evidences')
                .insert([evidenceData]);

            if (dbError) throw dbError;

            // Enregistrer dans l'historique
            await supabase.from('project_activity_log').insert([{
                project_id: projectId,
                action_type: 'evidence_added',
                action_description: `Preuve ajoutée: ${formData.file.name}`,
                performed_by: null
            }]);

            onSuccess && onSuccess();
            onClose();
        } catch (error) {
            console.error('Error uploading evidence:', error);
            alert('Erreur lors de l\'upload: ' + error.message);
        } finally {
            setLoading(false);
            setUploading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">Ajouter une Preuve</h2>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-times text-xl"></i>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Type de Preuve *
                        </label>
                        <select
                            name="evidence_type"
                            value={formData.evidence_type}
                            onChange={handleChange}
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        >
                            <option value="photo">Photo</option>
                            <option value="video">Vidéo</option>
                            <option value="document">Document</option>
                            <option value="audio">Audio</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date de Capture
                        </label>
                        <input
                            type="date"
                            name="taken_at"
                            value={formData.taken_at}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Fichier *
                    </label>
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-primary transition-colors">
                        <div className="space-y-1 text-center">
                            {preview ? (
                                <div className="mt-2">
                                    <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded-lg" />
                                </div>
                            ) : (
                                <i className="fas fa-cloud-upload-alt text-4xl text-gray-400"></i>
                            )}
                            <div className="flex text-sm text-gray-600">
                                <label className="relative cursor-pointer bg-white rounded-md font-medium text-primary hover:text-primary-dark focus-within:outline-none">
                                    <span>Téléverser un fichier</span>
                                    <input
                                        type="file"
                                        className="sr-only"
                                        accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                                        onChange={handleFileChange}
                                        required
                                    />
                                </label>
                                <p className="pl-1">ou glisser-déposer</p>
                            </div>
                            <p className="text-xs text-gray-500">
                                PNG, JPG, MP4, PDF, DOC jusqu'à 10MB
                            </p>
                            {formData.file && (
                                <p className="text-sm text-gray-700 mt-2">
                                    Fichier sélectionné: {formData.file.name} ({(formData.file.size / 1024 / 1024).toFixed(2)} MB)
                                </p>
                            )}
                        </div>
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
                        placeholder="Décrivez cette preuve..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    />
                </div>

                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={getLocation}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                        <i className="fas fa-map-marker-alt mr-2"></i>
                        Obtenir la localisation GPS
                    </button>
                    {formData.location_coordinates && (
                        <span className="text-sm text-gray-600">
                            <i className="fas fa-check text-green-500 mr-1"></i>
                            Localisation: {formData.location_coordinates.lat.toFixed(6)}, {formData.location_coordinates.lng.toFixed(6)}
                        </span>
                    )}
                </div>

                {uploading && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center">
                            <i className="fas fa-spinner fa-spin text-blue-500 mr-3"></i>
                            <span className="text-blue-700">Upload en cours...</span>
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
                        disabled={loading || !formData.file}
                        className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                Upload...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-upload mr-2"></i>
                                Téléverser
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EvidenceUpload;

