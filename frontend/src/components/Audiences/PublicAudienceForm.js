import React, { useState, useEffect } from 'react';
import { createAudienceRequest } from '../../services/audienceService';
import axios from 'axios';
import logo from '../../assets/logo-kinshasa.png';
import ErrorModal from '../Common/ErrorModal';

const PublicAudienceForm = () => {
  // Mettre à jour les meta tags pour PWA et charger le manifest
  useEffect(() => {
    // Mettre à jour le titre
    document.title = 'PORTALIA - Demande d\'Audience';
    
    // Mettre à jour les meta tags
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', 'Faire une demande d\'audience auprès des services du Cabinet - PORTALIA');

    // Mettre à jour le theme-color
    let themeColor = document.querySelector('meta[name="theme-color"]');
    if (!themeColor) {
      themeColor = document.createElement('meta');
      themeColor.setAttribute('name', 'theme-color');
      document.head.appendChild(themeColor);
    }
    themeColor.setAttribute('content', '#00A896');

    // Mettre à jour Apple touch icon
    let appleTouchIcon = document.querySelector('link[rel="apple-touch-icon"]');
    if (!appleTouchIcon) {
      appleTouchIcon = document.createElement('link');
      appleTouchIcon.setAttribute('rel', 'apple-touch-icon');
      document.head.appendChild(appleTouchIcon);
    }
    appleTouchIcon.setAttribute('href', '/icons/apple-touch-icon.png');

    // Charger le manifest spécifique pour cette route
    let manifestLink = document.querySelector('link[rel="manifest"]');
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.setAttribute('rel', 'manifest');
      document.head.appendChild(manifestLink);
    }
    manifestLink.setAttribute('href', '/manifest-public.json');

    // Gérer le prompt d'installation PWA
    let deferredPrompt = null;

    const handleBeforeInstallPrompt = (e) => {
      // Empêcher le prompt automatique
      e.preventDefault();
      deferredPrompt = e;
      
      // Afficher un bouton personnalisé pour installer (optionnel)
      // Ici on peut ajouter un bouton d'installation dans l'UI si souhaité
    };

    const handleAppInstalled = () => {
      console.log('PWA installed');
      deferredPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Nettoyage
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);
  const [formData, setFormData] = useState({
    requester_title: 'Mr',
    requester_name: '',
    requester_email: '',
    requester_phone: '',
    requester_whatsapp: '',
    requester_company: '',
    service_id: '',
    subject: '',
    purpose: '',
    accompanying_persons_count: 0,
    accompanying_persons_names: []
  });
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loadingServices, setLoadingServices] = useState(true);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      // Récupérer les services depuis Supabase via une API publique
      // En production, les routes /api/ sont gérées par Vercel
      // En dev local, utiliser vercel dev pour tester les fonctions
      const baseUrl = window.location.origin;
      const response = await axios.get(`${baseUrl}/api/entities/services`);
      if (response.data && response.data.success) {
        setServices(response.data.data || []);
      } else {
        throw new Error('Invalid response');
      }
    } catch (error) {
      console.error('Error fetching services:', error);
      // Services par défaut si l'API n'est pas disponible
      setServices([
        { id: 'vpm', name: 'VPM (Vice-Premier Ministre)' },
        { id: 'cabinet-vpm', name: 'Cabinet VPM' },
        { id: 'conseiller-financier', name: 'Conseiller financier' },
        { id: 'conseiller-juridique', name: 'Conseiller juridique' }
      ]);
    } finally {
      setLoadingServices(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.requester_title || !formData.requester_name || !formData.requester_email || 
        !formData.requester_phone || !formData.requester_whatsapp ||
        !formData.service_id || !formData.subject) {
      setError('Veuillez remplir tous les champs obligatoires');
      setLoading(false);
      return;
    }

    // Validation des noms des personnes accompagnantes
    if (formData.accompanying_persons_count > 0) {
      const emptyNames = formData.accompanying_persons_names.filter(name => !name || name.trim() === '');
      if (emptyNames.length > 0) {
        setError('Veuillez remplir tous les noms des personnes accompagnantes');
        setLoading(false);
        return;
      }
    }

    // Validation email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.requester_email)) {
      setError('Email invalide');
      setLoading(false);
      return;
    }

    try {
      // Trouver le nom du service
      const selectedService = services.find(s => s.id === formData.service_id);
      const serviceName = selectedService ? selectedService.name : formData.service_id;

      const response = await createAudienceRequest({
        ...formData,
        service_name: serviceName
      });

      if (response.success) {
        setSubmitted(true);
        // Réinitialiser le formulaire
        setFormData({
          requester_title: 'Mr',
          requester_name: '',
          requester_email: '',
          requester_phone: '',
          requester_whatsapp: '',
          requester_company: '',
          service_id: '',
          subject: '',
          purpose: '',
          accompanying_persons_count: 0,
          accompanying_persons_names: []
        });
      } else {
        setError(response.message || 'Erreur lors de l\'envoi de la demande');
      }
    } catch (error) {
      console.error('Error submitting request:', error);
      
      // Afficher un message d'erreur plus détaillé
      let errorMessage = 'Erreur lors de l\'envoi de la demande. Veuillez réessayer.';
      
      if (error.response) {
        // Erreur avec réponse du serveur
        const serverError = error.response.data;
        if (serverError && serverError.message) {
          errorMessage = serverError.message;
        } else if (serverError && serverError.error) {
          errorMessage = `Erreur: ${serverError.error}`;
        }
        
        // Messages spécifiques selon le code
        if (error.response.status === 500) {
          errorMessage = 'Erreur serveur. La base de données n\'est peut-être pas configurée. Contactez l\'administrateur.';
        } else if (error.response.status === 400) {
          errorMessage = serverError.message || 'Données invalides. Vérifiez vos informations.';
        }
      } else if (error.request) {
        // Pas de réponse du serveur
        errorMessage = 'Impossible de contacter le serveur. Vérifiez votre connexion internet.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <div className="mb-6">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-check text-green-500 text-3xl"></i>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Demande enregistrée</h2>
            <p className="text-gray-600">
              Votre demande d'audience a été enregistrée avec succès.
              <br />
              <strong>Vous recevrez une réponse sous 48 heures</strong> par email ou WhatsApp.
            </p>
          </div>
          <button
            onClick={() => setSubmitted(false)}
            className="bg-primary text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors"
          >
            Faire une autre demande
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-primary-dark py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <img src={logo} alt="Logo" className="w-24 h-24 object-contain mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-2">Demande d'Audience</h1>
          <p className="text-white/90">
            Gestion d'accès du Cabinet
          </p>
        </div>

        {/* Formulaire */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Informations personnelles */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                <i className="fas fa-user mr-2 text-primary"></i>
                Informations personnelles
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="requester_title" className="block text-sm font-medium text-gray-700 mb-2">
                    Titre <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="requester_title"
                    name="requester_title"
                    value={formData.requester_title}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  >
                    <option value="Mr">Mr</option>
                    <option value="Mme">Mme</option>
                    <option value="Mlle">Mlle</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="requester_name" className="block text-sm font-medium text-gray-700 mb-2">
                    Nom complet <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="requester_name"
                    type="text"
                    name="requester_name"
                    value={formData.requester_name}
                    onChange={handleChange}
                    required
                    autoComplete="name"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Votre nom complet"
                  />
                </div>

                <div>
                  <label htmlFor="requester_email" className="block text-sm font-medium text-gray-700 mb-2">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="requester_email"
                    type="email"
                    name="requester_email"
                    value={formData.requester_email}
                    onChange={handleChange}
                    required
                    autoComplete="email"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="votre@email.com"
                  />
                </div>

                <div>
                  <label htmlFor="requester_phone" className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="requester_phone"
                    type="tel"
                    name="requester_phone"
                    value={formData.requester_phone}
                    onChange={handleChange}
                    required
                    autoComplete="tel"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="+243 XXX XXX XXX"
                  />
                </div>

                <div>
                  <label htmlFor="requester_whatsapp" className="block text-sm font-medium text-gray-700 mb-2">
                    WhatsApp <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="requester_whatsapp"
                    type="tel"
                    name="requester_whatsapp"
                    value={formData.requester_whatsapp}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="+243 XXX XXX XXX"
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="requester_company" className="block text-sm font-medium text-gray-700 mb-2">
                    Entreprise/Organisation (optionnel)
                  </label>
                  <input
                    id="requester_company"
                    type="text"
                    name="requester_company"
                    value={formData.requester_company}
                    onChange={handleChange}
                    autoComplete="organization"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Nom de votre entreprise ou organisation"
                  />
                </div>
              </div>
            </div>

            {/* Détails de la demande */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                <i className="fas fa-handshake mr-2 text-primary"></i>
                Détails de la demande
              </h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="service_id" className="block text-sm font-medium text-gray-700 mb-2">
                    Service souhaité <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="service_id"
                    name="service_id"
                    value={formData.service_id}
                    onChange={handleChange}
                    required
                    disabled={loadingServices}
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  >
                    <option value="">Sélectionnez un service</option>
                    {services.map((service) => (
                      <option key={service.id} value={service.id}>
                        {service.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
                    Objet de la demande <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="subject"
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Objet de votre demande d'audience"
                  />
                </div>

                <div>
                  <label htmlFor="purpose" className="block text-sm font-medium text-gray-700 mb-2">
                    Détails (optionnel)
                  </label>
                  <textarea
                    id="purpose"
                    name="purpose"
                    value={formData.purpose}
                    onChange={handleChange}
                    rows="4"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Décrivez brièvement la raison de votre demande d'audience..."
                  />
                </div>

                <div>
                  <label htmlFor="accompanying_persons_count" className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre de personnes accompagnantes (optionnel)
                  </label>
                  <input
                    id="accompanying_persons_count"
                    type="number"
                    name="accompanying_persons_count"
                    value={formData.accompanying_persons_count === 0 ? '' : formData.accompanying_persons_count}
                    onChange={(e) => {
                      const inputValue = e.target.value;
                      // Permettre au champ d'être vide pendant la saisie
                      if (inputValue === '') {
                        setFormData({
                          ...formData,
                          accompanying_persons_count: 0,
                          accompanying_persons_names: []
                        });
                      } else {
                        const count = parseInt(inputValue, 10);
                        if (!isNaN(count) && count >= 0) {
                          setFormData({
                            ...formData,
                            accompanying_persons_count: count,
                            accompanying_persons_names: Array(count).fill('').map((_, i) => formData.accompanying_persons_names[i] || '')
                          });
                        }
                      }
                    }}
                    onFocus={(e) => {
                      // Sélectionner tout le contenu quand l'utilisateur clique dedans si la valeur est 0
                      // Cela permet à l'utilisateur de taper directement pour remplacer le 0
                      if (formData.accompanying_persons_count === 0) {
                        e.target.select();
                      }
                    }}
                    onBlur={(e) => {
                      // Si le champ est vide après le blur, remettre à 0
                      if (e.target.value === '' || e.target.value === '0') {
                        setFormData({
                          ...formData,
                          accompanying_persons_count: 0,
                          accompanying_persons_names: []
                        });
                      }
                    }}
                    min="0"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="0"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Indiquez le nombre de personnes qui vous accompagneront (sans vous compter)
                  </p>
                </div>

                {formData.accompanying_persons_count > 0 && (
                  <div className="md:col-span-2">
                    <span className="block text-sm font-medium text-gray-700 mb-2" id="accompanying_names_label">
                      Noms des personnes accompagnantes <span className="text-red-500">*</span>
                    </span>
                    <div className="space-y-2" role="group" aria-labelledby="accompanying_names_label">
                      {Array.from({ length: formData.accompanying_persons_count }).map((_, index) => (
                        <input
                          key={index}
                          id={`accompanying_persons_name_${index}`}
                          name={`accompanying_persons_names_${index}`}
                          type="text"
                          value={formData.accompanying_persons_names[index] || ''}
                          onChange={(e) => {
                            const newNames = [...formData.accompanying_persons_names];
                            newNames[index] = e.target.value;
                            setFormData({
                              ...formData,
                              accompanying_persons_names: newNames
                            });
                          }}
                          required
                          autoComplete="off"
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                          placeholder={`Nom complet de la personne ${index + 1}`}
                          aria-label={`Nom complet de la personne accompagnante ${index + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <ErrorModal
              isOpen={!!error}
              title="Erreur"
              message={error}
              type="error"
              onClose={() => setError('')}
              buttonText="Fermer"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white py-4 rounded-lg font-medium hover:bg-primary-dark transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Envoi en cours...
                </>
              ) : (
                <>
                  <i className="fas fa-paper-plane mr-2"></i>
                  Envoyer la demande
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">
            <p>
              <i className="fas fa-shield-alt mr-2"></i>
              Vos données sont protégées et utilisées uniquement pour traiter votre demande
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicAudienceForm;

