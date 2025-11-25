import React, { useState, useRef, useEffect } from 'react';
import Select from 'react-select';
import { addAgent, getAllCellules, getAllBureaux } from '../services/api';

const Enrolement = () => {
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    sexe: '',
    date_naissance: '',
    lieu_naissance: '',
    nationalite: 'Congolaise',
    telephone: '',
    email: '',
    adresse: '',
    categorie: '',
    bureau: '',
    cellule: '',
    grade: '',
  });

  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [documentCNI, setDocumentCNI] = useState(null);
  const [documentCarteElecteur, setDocumentCarteElecteur] = useState(null);
  const [empreinteDigitale, setEmpreinteDigitale] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [cellules, setCellules] = useState([]);
  const [bureaux, setBureaux] = useState([]);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    loadCellules();
    loadBureaux();
  }, []);

  const loadCellules = async () => {
    try {
      const data = await getAllCellules();
      console.log('Cellules chargées:', data);
      setCellules(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erreur lors du chargement des cellules:', error);
      setCellules([]);
    }
  };

  const loadBureaux = async () => {
    try {
      const data = await getAllBureaux();
      console.log('Bureaux chargés:', data);
      setBureaux(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erreur lors du chargement des bureaux:', error);
      setBureaux([]);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCelluleChange = (selectedOption) => {
    setFormData((prev) => ({ ...prev, cellule: selectedOption ? selectedOption.value : '' }));
  };

  const handleBureauChange = (selectedOption) => {
    setFormData((prev) => ({ ...prev, bureau: selectedOption ? selectedOption.value : '' }));
  };

  const handlePhotoCapture = () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: true })
        .then((stream) => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch((err) => {
          setMessage({ type: 'error', text: 'Erreur d\'accès à la caméra: ' + err.message });
        });
    } else {
      setMessage({ type: 'error', text: 'La caméra n\'est pas disponible' });
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0);
      canvas.toBlob((blob) => {
        setPhoto(blob);
        setPhotoPreview(URL.createObjectURL(blob));
        stopCamera();
      }, 'image/jpeg', 0.9);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      if (type === 'photo') {
        setPhoto(file);
        setPhotoPreview(URL.createObjectURL(file));
      } else if (type === 'cni') {
        setDocumentCNI(file);
      } else if (type === 'carte') {
        setDocumentCarteElecteur(file);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const data = new FormData();
      
      // Ajouter les champs du formulaire en convertissant toutes les valeurs en chaînes
      Object.keys(formData).forEach((key) => {
        const value = formData[key];
        if (value !== null && value !== undefined && value !== '') {
          // Convertir en chaîne si ce n'est pas déjà une chaîne ou un fichier
          if (typeof value === 'string' || typeof value === 'number') {
            data.append(key, String(value));
          } else if (value instanceof File || value instanceof Blob) {
            data.append(key, value);
          } else {
            // Pour les autres types (objets, etc.), convertir en chaîne JSON ou ignorer
            console.warn(`Valeur non supportée pour ${key}:`, value);
            data.append(key, String(value));
          }
        }
      });

      if (photo) {
        data.append('photo', photo);
      }
      if (documentCNI) {
        data.append('document_cni', documentCNI);
      }
      if (documentCarteElecteur) {
        data.append('document_carte_electeur', documentCarteElecteur);
      }
      if (empreinteDigitale) {
        data.append('empreinte_digitale', empreinteDigitale);
      }

      // Log pour débogage
      console.log('📤 Envoi des données:');
      console.log('  - Photo:', photo ? (photo.name || 'Blob') : 'Aucune');
      console.log('  - Document CNI:', documentCNI ? documentCNI.name : 'Aucun');
      console.log('  - Carte électeur:', documentCarteElecteur ? documentCarteElecteur.name : 'Aucune');
      console.log('  - FormData keys:', Array.from(data.keys()));

      const result = await addAgent(data);
      
      // Gérer la structure de réponse
      const agentData = result.data || result;
      const matricule = agentData.matricule || result.matricule;
      
      setMessage({ type: 'success', text: 'Agent enregistré avec succès! Matricule: ' + matricule });
      
      // Reset form
      setFormData({
        nom: '',
        prenom: '',
        sexe: '',
        date_naissance: '',
        lieu_naissance: '',
        nationalite: 'Congolaise',
        telephone: '',
        email: '',
        adresse: '',
        categorie: '',
        bureau: '',
        cellule: '',
        grade: '',
      });
      setPhoto(null);
      setPhotoPreview(null);
      setDocumentCNI(null);
      setDocumentCarteElecteur(null);
      setEmpreinteDigitale('');
    } catch (error) {
      console.error('Erreur lors de l\'enregistrement:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Erreur lors de l\'enregistrement',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-background min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-text mb-8 flex items-center">
          <i className="fas fa-user-plus mr-3 text-primary"></i>
          Enrôlement d'un Nouvel Agent
        </h1>

        <form onSubmit={handleSubmit} className="bg-cardBg rounded-lg shadow-lg p-8">
          {/* Photo Section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-text mb-4">
              <i className="fas fa-camera mr-2 text-primary"></i>Photo
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                {photoPreview ? (
                  <div className="relative">
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="w-full h-64 object-cover rounded-lg border-2 border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setPhotoPreview(null);
                      }}
                      className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                    <i className="fas fa-image text-4xl text-gray-400 mb-4"></i>
                    <p className="text-text-light mb-4">Aucune photo</p>
                    <div className="space-x-2">
                      <button
                        type="button"
                        onClick={handlePhotoCapture}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
                      >
                        <i className="fas fa-camera mr-2"></i>Prendre une photo
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
                      >
                        <i className="fas fa-upload mr-2"></i>Importer
                      </button>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileChange(e, 'photo')}
                      className="hidden"
                    />
                  </div>
                )}
                {streamRef.current && (
                  <div className="mt-4">
                    <video ref={videoRef} autoPlay className="w-full rounded-lg"></video>
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="mt-2 w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
                    >
                      <i className="fas fa-camera mr-2"></i>Capturer
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Informations Personnelles */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-text mb-4">
              <i className="fas fa-user mr-2 text-primary"></i>Informations Personnelles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text mb-2">Nom *</label>
                <input
                  type="text"
                  name="nom"
                  value={formData.nom}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Prénom *</label>
                <input
                  type="text"
                  name="prenom"
                  value={formData.prenom}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Sexe *</label>
                <select
                  name="sexe"
                  value={formData.sexe}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                >
                  <option value="">Sélectionner</option>
                  <option value="M">Masculin</option>
                  <option value="F">Féminin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Date de naissance</label>
                <input
                  type="date"
                  name="date_naissance"
                  value={formData.date_naissance}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Lieu de naissance</label>
                <input
                  type="text"
                  name="lieu_naissance"
                  value={formData.lieu_naissance}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Nationalité</label>
                <input
                  type="text"
                  name="nationalite"
                  value={formData.nationalite}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Téléphone</label>
                <input
                  type="tel"
                  name="telephone"
                  value={formData.telephone}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-text mb-2">Adresse</label>
                <textarea
                  name="adresse"
                  value={formData.adresse}
                  onChange={handleInputChange}
                  rows="3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
            </div>
          </div>

          {/* Informations Professionnelles */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-text mb-4">
              <i className="fas fa-briefcase mr-2 text-primary"></i>Informations Professionnelles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text mb-2">Catégorie *</label>
                <input
                  type="text"
                  name="categorie"
                  value={formData.categorie}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Bureau</label>
                <Select
                  value={
                    formData.bureau && bureaux.length > 0
                      ? bureaux
                          .filter((b) => {
                            const bureauValue = b.id || b.nom;
                            return bureauValue == formData.bureau || b.nom === formData.bureau;
                          })
                          .map((b) => ({
                            value: b.id || b.nom,
                            label: b.nom || String(b.id || b.nom),
                          }))[0] || null
                      : null
                  }
                  onChange={handleBureauChange}
                  options={bureaux.map((b) => ({
                    value: b.id || b.nom,
                    label: b.nom || String(b.id || b.nom),
                  }))}
                  isClearable
                  isSearchable
                  placeholder={bureaux.length === 0 ? "Chargement des bureaux..." : "Sélectionner un bureau"}
                  isLoading={bureaux.length === 0}
                  className="react-select-container"
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: '#d1d5db',
                      boxShadow: 'none',
                      '&:hover': {
                        borderColor: '#00A896',
                      },
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected
                        ? '#00A896'
                        : state.isFocused
                        ? '#E0F7F5'
                        : 'white',
                      color: state.isSelected ? 'white' : '#333',
                      '&:hover': {
                        backgroundColor: state.isSelected ? '#00A896' : '#E0F7F5',
                      },
                    }),
                  }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Cellule</label>
                <Select
                  value={
                    formData.cellule && cellules.length > 0
                      ? cellules
                          .filter((c) => {
                            const cellValue = c.id || c.nom;
                            return cellValue == formData.cellule || c.nom === formData.cellule;
                          })
                          .map((c) => ({
                            value: c.id || c.nom,
                            label: c.nom || String(c.id || c.nom),
                          }))[0] || null
                      : null
                  }
                  onChange={handleCelluleChange}
                  options={cellules.map((c) => ({
                    value: c.id || c.nom,
                    label: c.nom || String(c.id || c.nom),
                  }))}
                  isClearable
                  isSearchable
                  placeholder={cellules.length === 0 ? "Chargement des cellules..." : "Sélectionner une cellule"}
                  isLoading={cellules.length === 0}
                  className="react-select-container"
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: '#d1d5db',
                      boxShadow: 'none',
                      '&:hover': {
                        borderColor: '#00A896',
                      },
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected
                        ? '#00A896'
                        : state.isFocused
                        ? '#E0F7F5'
                        : 'white',
                      color: state.isSelected ? 'white' : '#333',
                      '&:hover': {
                        backgroundColor: state.isSelected ? '#00A896' : '#E0F7F5',
                      },
                    }),
                  }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Grade</label>
                <input
                  type="text"
                  name="grade"
                  value={formData.grade}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
            </div>
          </div>

          {/* Documents */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-text mb-4">
              <i className="fas fa-file-alt mr-2 text-primary"></i>Documents
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text mb-2">Document CNI</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileChange(e, 'cni')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
                {documentCNI && (
                  <p className="mt-2 text-sm text-text-light">
                    <i className="fas fa-check-circle text-green-500 mr-2"></i>
                    {documentCNI.name}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-2">Carte d'Électeur</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileChange(e, 'carte')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
                {documentCarteElecteur && (
                  <p className="mt-2 text-sm text-text-light">
                    <i className="fas fa-check-circle text-green-500 mr-2"></i>
                    {documentCarteElecteur.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Empreinte Digitale */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-text mb-4">
              <i className="fas fa-fingerprint mr-2 text-primary"></i>Empreinte Digitale
            </h2>
            <textarea
              name="empreinte_digitale"
              value={empreinteDigitale}
              onChange={(e) => setEmpreinteDigitale(e.target.value)}
              placeholder="Données d'empreinte digitale (simulation - à intégrer avec SDK ZKTeco)"
              rows="3"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>

          {/* Message */}
          {message.text && (
            <div
              className={`mb-4 p-4 rounded-lg ${
                message.type === 'success'
                  ? 'bg-green-100 text-green-700 border border-green-400'
                  : 'bg-red-100 text-red-700 border border-red-400'
              }`}
            >
              <i
                className={`fas ${
                  message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'
                } mr-2`}
              ></i>
              {message.text}
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>Enregistrement...
                </>
              ) : (
                <>
                  <i className="fas fa-save mr-2"></i>Enregistrer l'Agent
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Enrolement;

