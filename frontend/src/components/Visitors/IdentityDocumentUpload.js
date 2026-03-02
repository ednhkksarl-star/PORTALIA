import React, { useState, useRef } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';

/**
 * Composant pour scanner, capturer et uploader des pièces d'identité
 * Supporte : caméra, upload de fichier, et saisie manuelle
 */
const IdentityDocumentUpload = ({ visitorId, visitor, onSuccess, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState({ front: null, back: null });

  // Initialiser les données du formulaire avec les informations du visiteur si disponibles
  const getInitialFormData = () => {
    // Mapper id_type vers document_type (CNI, Passeport, etc.)
    const mapIdTypeToDocumentType = (idType) => {
      if (!idType) return 'CNI';
      const typeMap = {
        'CNI': 'CNI',
        'Carte Nationale d\'Identité': 'CNI',
        'Passeport': 'Passport',
        'Passport': 'Passport',
        'Permis de conduire': 'Permis',
        'Permis': 'Permis',
        'Carte consulaire': 'Carte_Electeur',
        'Carte_Electeur': 'Carte_Electeur',
        'Carte d\'Électeur': 'Carte_Electeur',
        'Autre': 'Autre'
      };
      return typeMap[idType] || idType || 'CNI';
    };

    return {
      document_type: mapIdTypeToDocumentType(visitor?.id_type),
      document_number: visitor?.id_number || '',
      full_name: visitor?.full_name || '',
      date_of_birth: '',
      place_of_birth: '',
      nationality: 'RDC',
      issue_date: '',
      expiry_date: '',
      issuing_authority: '',
      scan_method: 'upload',
      front_image: null,
      back_image: null
    };
  };

  const [formData, setFormData] = useState(getInitialFormData());

  const fileInputFrontRef = useRef(null);
  const fileInputBackRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [stream, setStream] = useState(null);
  const [extracting, setExtracting] = useState(false);

  const [facingMode, setFacingMode] = useState('environment'); // 'user' (front) or 'environment' (back)

  // Activer la caméra
  const startCamera = async () => {
    try {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facingMode }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setCameraActive(true);
      setFormData(prev => ({ ...prev, scan_method: 'camera' }));
    } catch (err) {
      setError('Impossible d\'accéder à la caméra. Veuillez autoriser l\'accès.');
      console.error('Erreur caméra:', err);
    }
  };

  // Basculer la caméra (avant/arrière)
  const toggleCamera = () => {
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    if (cameraActive) {
      setTimeout(() => {
        restartCameraWithMode(newMode);
      }, 100);
    }
  };

  const restartCameraWithMode = async (mode) => {
    try {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      setError('Erreur lors du changement de caméra.');
      console.error('Erreur switch caméra:', err);
    }
  };

  // Arrêter la caméra
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraActive(false);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Capturer une photo depuis la caméra
  const capturePhoto = (side) => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      const file = new File([blob], `photo_${side}_${Date.now()}.jpg`, { type: 'image/jpeg' });
      handleFileSelect(file, side);
    }, 'image/jpeg', 0.9);
  };

  // Extraire les informations depuis l'image (simulation OCR)
  const extractDocumentInfo = async (imageDataUrl) => {
    setExtracting(true);
    try {
      // Pour l'instant, on simule l'extraction
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        document_number: '',
        full_name: ''
      };
    } catch (err) {
      console.error('Erreur extraction:', err);
      return {
        document_number: '',
        full_name: ''
      };
    } finally {
      setExtracting(false);
    }
  };

  // Gérer la sélection de fichier
  const handleFileSelect = async (file, side) => {
    if (!file) return;

    // Vérifier le type
    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner une image');
      return;
    }

    // Vérifier la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('L\'image est trop volumineuse (max 5MB)');
      return;
    }

    // Créer une preview
    const reader = new FileReader();
    reader.onload = async (e) => {
      const imageDataUrl = e.target.result;
      setPreview(prev => ({ ...prev, [side]: imageDataUrl }));

      // Si c'est le recto, essayer d'extraire les informations automatiquement
      if (side === 'front') {
        const extracted = await extractDocumentInfo(imageDataUrl);
        if (extracted.document_number || extracted.full_name) {
          setFormData(prev => ({
            ...prev,
            document_number: extracted.document_number || prev.document_number,
            full_name: extracted.full_name || prev.full_name
          }));
        }
      }
    };
    reader.readAsDataURL(file);

    // Stocker le fichier
    if (side === 'front') {
      setFormData(prev => ({ ...prev, front_image: file }));
    } else {
      setFormData(prev => ({ ...prev, back_image: file }));
    }
  };

  // Upload vers Supabase Storage
  const uploadToStorage = async (file, path) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${path}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from('identity-documents')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) throw error;

    // Pour un bucket privé, on stocke le chemin du fichier
    // Les URLs signées seront générées lors de l'affichage
    return fileName;
  };

  // Soumettre le formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!formData.front_image) {
        setError('Veuillez ajouter au moins l\'image recto du document');
        setLoading(false);
        return;
      }

      // Upload des images
      let frontImageUrl = null;
      let backImageUrl = null;

      if (formData.front_image) {
        frontImageUrl = await uploadToStorage(formData.front_image, `visitor_${visitorId}/front`);
      }

      if (formData.back_image) {
        backImageUrl = await uploadToStorage(formData.back_image, `visitor_${visitorId}/back`);
      }

      // Enregistrer dans la base de données
      const documentData = {
        visitor_id: visitorId,
        document_type: formData.document_type,
        document_number: formData.document_number || null,
        full_name: formData.full_name || null,
        date_of_birth: formData.date_of_birth || null,
        place_of_birth: formData.place_of_birth || null,
        nationality: formData.nationality || null,
        issue_date: formData.issue_date || null,
        expiry_date: formData.expiry_date || null,
        issuing_authority: formData.issuing_authority || null,
        front_image_url: frontImageUrl,
        back_image_url: backImageUrl || null,
        scan_method: formData.scan_method,
        scan_quality: 'high',
        file_size_bytes: formData.front_image?.size || 0,
        mime_type: formData.front_image?.type || 'image/jpeg',
        uploaded_by: (await supabase.auth.getUser()).data.user?.id || null
      };

      const { error: dbError } = await supabase
        .from('identity_documents')
        .insert([documentData]);

      if (dbError) throw dbError;

      // Succès
      if (onSuccess) onSuccess();
      if (onClose) onClose();
    } catch (err) {
      console.error('Erreur upload:', err);
      setError(err.message || 'Erreur lors de l\'enregistrement du document');
    } finally {
      setLoading(false);
      stopCamera();
    }
  };

  // Mettre à jour les données du formulaire quand le visiteur change
  React.useEffect(() => {
    if (visitor) {
      // Mapper id_type vers document_type
      const mapIdTypeToDocumentType = (idType) => {
        if (!idType) return 'CNI';
        const typeMap = {
          'CNI': 'CNI',
          'Carte Nationale d\'Identité': 'CNI',
          'Passeport': 'Passport',
          'Passport': 'Passport',
          'Permis de conduire': 'Permis',
          'Permis': 'Permis',
          'Carte consulaire': 'Carte_Electeur',
          'Carte_Electeur': 'Carte_Electeur',
          'Carte d\'Électeur': 'Carte_Electeur',
          'Autre': 'Autre'
        };
        return typeMap[idType] || idType || 'CNI';
      };

      setFormData(prev => ({
        ...prev,
        document_type: mapIdTypeToDocumentType(visitor.id_type),
        document_number: visitor.id_number || '',
        full_name: visitor.full_name || ''
      }));
    }
  }, [visitor]);

  // Nettoyer à la fermeture
  React.useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h2 className="text-xl font-bold text-gray-800">
              Ajouter une Pièce d'Identité
            </h2>
            <button
              onClick={() => {
                stopCamera();
                if (onClose) onClose();
              }}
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

          <form onSubmit={handleSubmit}>
            {/* Type de document */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type de document *
              </label>
              <select
                value={formData.document_type}
                onChange={(e) => setFormData(prev => ({ ...prev, document_type: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                required
              >
                <option value="CNI">CNI (Carte Nationale d'Identité)</option>
                <option value="Passport">Passeport</option>
                <option value="Permis">Permis de Conduire</option>
                <option value="Carte_Electeur">Carte d'Électeur</option>
                <option value="Autre">Autre</option>
              </select>
            </div>

            {/* Méthode de capture */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Méthode de capture
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={cameraActive}
                  className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <i className="fas fa-camera mr-2"></i>
                  Utiliser la caméra
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setFormData(prev => ({ ...prev, scan_method: 'upload' }));
                    fileInputFrontRef.current?.click();
                  }}
                  className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
                >
                  <i className="fas fa-upload mr-2"></i>
                  Télécharger
                </button>
              </div>
            </div>

            {/* Caméra */}
            {cameraActive && (
              <div className="mb-4 p-4 bg-gray-100 rounded-lg">
                <div className="relative">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full rounded-lg"
                    style={{ maxHeight: '300px', objectFit: 'contain' }}
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Bouton pour changer de caméra */}
                  <button
                    type="button"
                    onClick={toggleCamera}
                    className="absolute top-2 right-2 bg-white bg-opacity-75 text-gray-800 p-2 rounded-full hover:bg-opacity-100 shadow-md transition-all"
                    title="Changer de caméra"
                  >
                    <i className="fas fa-sync-alt"></i>
                  </button>
                </div>
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => capturePhoto('front')}
                    className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                  >
                    <i className="fas fa-camera mr-2"></i>
                    Capturer Recto
                  </button>
                  <button
                    type="button"
                    onClick={() => capturePhoto('back')}
                    className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                  >
                    <i className="fas fa-camera mr-2"></i>
                    Capturer Verso
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    <i className="fas fa-stop mr-2"></i>
                    Arrêter
                  </button>
                </div>
              </div>
            )}

            {/* Inputs fichiers cachés */}
            <input
              ref={fileInputFrontRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files[0], 'front')}
            />
            <input
              ref={fileInputBackRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files[0], 'back')}
            />

            {/* Previews */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recto *
                </label>
                {preview.front ? (
                  <div className="relative">
                    <img
                      src={preview.front}
                      alt="Recto"
                      className="w-full h-48 object-contain border border-gray-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPreview(prev => ({ ...prev, front: null }));
                        setFormData(prev => ({ ...prev, front_image: null }));
                      }}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputFrontRef.current?.click()}
                    className="w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:border-primary"
                  >
                    <div className="text-center">
                      <i className="fas fa-image text-4xl text-gray-400 mb-2"></i>
                      <p className="text-sm text-gray-500">Cliquez pour ajouter</p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Verso (optionnel)
                </label>
                {preview.back ? (
                  <div className="relative">
                    <img
                      src={preview.back}
                      alt="Verso"
                      className="w-full h-48 object-contain border border-gray-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPreview(prev => ({ ...prev, back: null }));
                        setFormData(prev => ({ ...prev, back_image: null }));
                      }}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputBackRef.current?.click()}
                    className="w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:border-primary"
                  >
                    <div className="text-center">
                      <i className="fas fa-image text-4xl text-gray-400 mb-2"></i>
                      <p className="text-sm text-gray-500">Cliquez pour ajouter</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Informations du document (optionnel) */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Numéro du document
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.document_number}
                    onChange={(e) => setFormData(prev => ({ ...prev, document_number: e.target.value }))}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Ex: 123456789"
                  />
                  {preview.front && (
                    <button
                      type="button"
                      onClick={async () => {
                        const extracted = await extractDocumentInfo(preview.front);
                        if (extracted.document_number) {
                          setFormData(prev => ({ ...prev, document_number: extracted.document_number }));
                        }
                      }}
                      disabled={extracting}
                      className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Extraire automatiquement depuis l'image"
                    >
                      {extracting ? (
                        <i className="fas fa-spinner fa-spin"></i>
                      ) : (
                        <i className="fas fa-magic"></i>
                      )}
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {extracting ? 'Extraction en cours...' : 'Cliquez sur l\'icône pour extraire automatiquement'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom complet
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.full_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Nom complet"
                  />
                  {preview.front && (
                    <button
                      type="button"
                      onClick={async () => {
                        const extracted = await extractDocumentInfo(preview.front);
                        if (extracted.full_name) {
                          setFormData(prev => ({ ...prev, full_name: extracted.full_name }));
                        }
                      }}
                      disabled={extracting}
                      className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Extraire automatiquement depuis l'image"
                    >
                      {extracting ? (
                        <i className="fas fa-spinner fa-spin"></i>
                      ) : (
                        <i className="fas fa-magic"></i>
                      )}
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {extracting ? 'Extraction en cours...' : 'Cliquez sur l\'icône pour extraire automatiquement'}
                </p>
              </div>
            </div>

            {/* Boutons */}
            <div className="flex gap-3 justify-end mt-6">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  if (onClose) onClose();
                }}
                className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading || !formData.front_image}
                className="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save mr-2"></i>
                    Enregistrer
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default IdentityDocumentUpload;
