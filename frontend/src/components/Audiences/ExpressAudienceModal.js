import React, { useState, useEffect } from 'react';
import { createAudienceRequest } from '../../services/audienceService';
import axios from 'axios';
import ErrorModal from '../Common/ErrorModal';
import AlertModal from '../Common/AlertModal';

/**
 * Modal pour créer rapidement une demande d'audience express
 * Utilisé par la réception centrale pour aider les nouveaux demandeurs
 */
const ExpressAudienceModal = ({ isOpen, onClose, onSuccess }) => {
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
  const [error, setError] = useState('');
  const [loadingServices, setLoadingServices] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchServices();
      // Réinitialiser le formulaire quand le modal s'ouvre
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
      setError('');
      setShowSuccess(false);
    }
  }, [isOpen]);

  const fetchServices = async () => {
    try {
      const baseUrl = window.location.origin;
      const response = await axios.get(`${baseUrl}/api/entities/services`);
      if (response.data && response.data.success) {
        setServices(response.data.data || []);
      } else {
        throw new Error('Invalid response');
      }
    } catch (error) {
      console.error('Error fetching services:', error);
      setServices([]);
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
        setShowSuccess(true);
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
        
        // Appeler onSuccess si fourni
        if (onSuccess) {
          onSuccess(response.data);
        }
        
        // Fermer le modal après 2 secondes
        setTimeout(() => {
          setShowSuccess(false);
          onClose();
        }, 2000);
      } else {
        setError(response.message || 'Erreur lors de l\'envoi de la demande');
      }
    } catch (error) {
      console.error('Error submitting request:', error);
      let errorMessage = 'Erreur lors de l\'envoi de la demande. Veuillez réessayer.';
      
      if (error.response) {
        const serverError = error.response.data;
        if (serverError && serverError.message) {
          errorMessage = serverError.message;
        }
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h2 className="text-2xl font-bold text-gray-800">
              <i className="fas fa-plus-circle mr-2 text-primary"></i>
              Créer une demande express
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          {showSuccess ? (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-check text-green-500 text-3xl"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Demande créée avec succès</h3>
              <p className="text-gray-600">
                La demande d'audience a été enregistrée. Le demandeur recevra une réponse sous 48 heures.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Informations personnelles */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  <i className="fas fa-user mr-2 text-primary"></i>
                  Informations personnelles
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Titre <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="requester_title"
                      value={formData.requester_title}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    >
                      <option value="Mr">Mr</option>
                      <option value="Mme">Mme</option>
                      <option value="Mlle">Mlle</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom complet <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="requester_name"
                      value={formData.requester_name}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="Nom complet"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="requester_email"
                      value={formData.requester_email}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="email@exemple.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Téléphone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="requester_phone"
                      value={formData.requester_phone}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="+243 XXX XXX XXX"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      WhatsApp <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="requester_whatsapp"
                      value={formData.requester_whatsapp}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="+243 XXX XXX XXX"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Entreprise/Organisation (optionnel)
                    </label>
                    <input
                      type="text"
                      name="requester_company"
                      value={formData.requester_company}
                      onChange={handleChange}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="Nom de l'entreprise"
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
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Service souhaité <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="service_id"
                      value={formData.service_id}
                      onChange={handleChange}
                      required
                      disabled={loadingServices}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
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
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Objet de la demande <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      required
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="Objet de la demande"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Détails (optionnel)
                    </label>
                    <textarea
                      name="purpose"
                      value={formData.purpose}
                      onChange={handleChange}
                      rows="3"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="Détails de la demande..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre de personnes accompagnantes (optionnel)
                    </label>
                    <input
                      type="number"
                      name="accompanying_persons_count"
                      value={formData.accompanying_persons_count}
                      onChange={(e) => {
                        const count = parseInt(e.target.value) || 0;
                        setFormData({
                          ...formData,
                          accompanying_persons_count: count,
                          accompanying_persons_names: Array(count).fill('').map((_, i) => formData.accompanying_persons_names[i] || '')
                        });
                      }}
                      min="0"
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                      placeholder="0"
                    />
                  </div>

                  {formData.accompanying_persons_count > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Noms des personnes accompagnantes <span className="text-red-500">*</span>
                      </label>
                      <div className="space-y-2">
                        {Array.from({ length: formData.accompanying_persons_count }).map((_, index) => (
                          <input
                            key={index}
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
                            className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                            placeholder={`Nom complet de la personne ${index + 1}`}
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

              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Création...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check mr-2"></i>
                      Créer la demande
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExpressAudienceModal;

