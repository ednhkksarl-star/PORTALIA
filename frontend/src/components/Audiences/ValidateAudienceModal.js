import React, { useState, useEffect } from 'react';
import { validateAudience } from '../../services/audienceService';
import ErrorModal from '../Common/ErrorModal';
import { isChefProtocoleRole, fetchRoles } from '../../services/roleService';

const ValidateAudienceModal = ({ audience, onClose, onSuccess, supabaseClient, isReschedule = false, profile }) => {
  // Pré-remplir avec les valeurs existantes si c'est une reprogrammation
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validatedData, setValidatedData] = useState(null);
  const [rolesCache, setRolesCache] = useState([]);
  const [isChefProtocole, setIsChefProtocole] = useState(false);

  // Charger les rôles et vérifier si l'utilisateur est chef de protocole
  useEffect(() => {
    const loadRoles = async () => {
      try {
        const roles = await fetchRoles();
        setRolesCache(roles);
        if (profile?.role) {
          setIsChefProtocole(isChefProtocoleRole(profile.role, roles));
        }
      } catch (error) {
        console.error('Erreur lors du chargement des rôles:', error);
      }
    };
    loadRoles();
  }, [profile]);

  // Mettre à jour les valeurs quand l'audience change ou quand c'est une reprogrammation
  useEffect(() => {
    if (isReschedule && audience?.scheduled_date && audience?.scheduled_time) {
      setScheduledDate(audience.scheduled_date);
      setScheduledTime(audience.scheduled_time);
    } else {
      setScheduledDate('');
      setScheduledTime('');
    }
  }, [audience, isReschedule]);

  // Date minimale : aujourd'hui
  const minDate = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!scheduledDate || !scheduledTime) {
      setError('Veuillez remplir la date et l\'heure');
      return;
    }

    setLoading(true);

    try {
      const response = await validateAudience(
        audience.id,
        scheduledDate,
        scheduledTime,
        notes,
        supabaseClient
      );

      if (response.success) {
        setValidatedData(response.data);
        // Ne pas fermer immédiatement, afficher le QR code et le message
      } else {
        setError(response.message || 'Erreur lors de la validation');
      }
    } catch (error) {
      console.error('Error validating audience:', error);

      // Afficher un message d'erreur plus détaillé
      let errorMessage = 'Erreur lors de la validation. Veuillez réessayer.';

      if (error.response) {
        const serverError = error.response.data;
        if (serverError && serverError.message) {
          errorMessage = serverError.message;
        } else if (serverError && serverError.error) {
          errorMessage = `Erreur: ${serverError.error}`;
        }

        if (error.response.status === 401) {
          errorMessage = 'Vous devez être connecté pour valider une demande.';
        } else if (error.response.status === 404) {
          errorMessage = 'Demande non trouvée.';
        } else if (error.response.status === 400) {
          errorMessage = serverError.message || 'Données invalides.';
        }
      } else if (error.request) {
        errorMessage = 'Impossible de contacter le serveur. Vérifiez votre connexion.';
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const generateWhatsAppMessage = (includeCode = false) => {
    if (!scheduledDate || !scheduledTime) {
      if (isReschedule) {
        return `Votre audience a été reprogrammée. Vous recevrez prochainement les détails de la nouvelle date et de l'heure.`;
      }
      return `Votre demande d'audience a été validée. Vous recevrez prochainement les détails de la date et de l'heure.`;
    }

    const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);
    const formattedDate = scheduledDateTime.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const formattedTime = scheduledTime.substring(0, 5);

    // Message selon le format spécifique du prompt
    // Le service est récupéré dynamiquement depuis la base de données
    const serviceName = audience.service_name || audience.service?.name || 'Service demandé';
    let message = '';
    if (isReschedule) {
      message = `Bonjour ${audience.requester_title || ''} ${audience.requester_name},\n\nVotre audience a été reprogrammée. Vous êtes attendu(e) au bureau du ${serviceName} le ${formattedDate} à ${formattedTime}.\n\n`;
    } else {
      message = `Bonjour ${audience.requester_title || ''} ${audience.requester_name},\n\nVotre demande d'audience a été validée. Vous êtes attendu(e) au bureau du ${serviceName} le ${formattedDate} à ${formattedTime}.\n\n`;
    }

    // Inclure le code de vérification si disponible
    if (includeCode && validatedData && validatedData.verification_code) {
      message += `Votre code de vérification est : ${validatedData.verification_code}. Communiquez ce code au service protocole lors de votre arrivée.\n\n`;
    }

    message += `Présentez-vous avec ce code de vérification et une pièce d'identité.\n\nMerci de votre compréhension.`;

    return message;
  };

  const handleOpenWhatsApp = () => {
    const message = generateWhatsAppMessage();
    const phoneNumber = audience.requester_whatsapp.replace(/[^0-9]/g, '');
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleSendWhatsApp = () => {
    if (!validatedData) return;

    // Utiliser la fonction generateWhatsAppMessage avec le code
    const message = generateWhatsAppMessage(true);

    // Ouvrir WhatsApp avec le message pré-rempli
    const whatsappUrl = `https://wa.me/${audience.requester_whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');

    // TODO: Intégrer avec l'API WhatsApp pour envoi automatique
    // Pour l'instant, on ouvre WhatsApp Web avec le message pré-rempli
  };

  if (validatedData) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Demande validée</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>

          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800">
                <i className="fas fa-check-circle mr-2"></i>
                {isReschedule ? 'L\'audience a été reprogrammée avec succès.' : 'La demande a été validée et programmée avec succès.'}
              </p>
            </div>

            {/* Code de vérification */}
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-4">Code de confirmation</h3>
              {validatedData.verification_code && (
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-lg inline-block border-2 border-blue-300 shadow-lg">
                  <p className="text-sm text-gray-600 mb-3">Votre code unique de vérification</p>
                  <p className="text-5xl font-mono font-bold tracking-widest text-blue-900 mb-3">
                    {validatedData.verification_code}
                  </p>
                  <p className="text-xs text-gray-500">
                    Présentez ce code au service protocole lors de votre arrivée
                  </p>
                </div>
              )}
              {validatedData.id && !validatedData.verification_code && (
                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                  <p className="text-yellow-800">
                    <i className="fas fa-exclamation-triangle mr-2"></i>
                    Le code n'a pas été généré. ID de la demande: {validatedData.id}
                  </p>
                </div>
              )}
            </div>

            {/* Message WhatsApp */}
            <div>
              <h3 className="text-lg font-semibold mb-2">Message WhatsApp</h3>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                <p className="text-gray-800 whitespace-pre-wrap">
                  {generateWhatsAppMessage(true)}
                </p>
              </div>
              {isChefProtocole ? (
                <button
                  onClick={handleSendWhatsApp}
                  className="w-full bg-green-500 text-white py-3 rounded-lg font-medium hover:bg-green-600 transition-colors"
                >
                  <i className="fab fa-whatsapp mr-2"></i>
                  Ouvrir WhatsApp pour envoyer
                </button>
              ) : (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-blue-800 text-sm">
                    <i className="fas fa-info-circle mr-2"></i>
                    Seul le chef de protocole peut envoyer le message WhatsApp. L'audience a été programmée avec succès. Le chef de protocole sera notifié et pourra envoyer le message.
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button
                onClick={onSuccess}
                className="flex-1 bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors"
              >
                Terminer
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {isReschedule ? 'Reprogrammer l\'audience' : 'Valider la demande d\'audience'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Informations du demandeur */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold mb-2">Informations du demandeur</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div><strong>Nom:</strong> {audience.requester_name}</div>
            <div><strong>Email:</strong> {audience.requester_email}</div>
            <div><strong>Téléphone:</strong> {audience.requester_phone}</div>
            <div><strong>WhatsApp:</strong> {audience.requester_whatsapp}</div>
            <div className="col-span-2"><strong>Service:</strong> {audience.service_name}</div>
            <div className="col-span-2"><strong>Objet:</strong> {audience.subject}</div>
            {audience.purpose && (
              <div className="col-span-2"><strong>Détails:</strong> {audience.purpose}</div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date de l'audience <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                min={minDate}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Heure de l'audience <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (optionnel)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="3"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="Notes internes..."
              />
            </div>

            <ErrorModal
              isOpen={!!error}
              title="Erreur de validation"
              message={error}
              type="error"
              onClose={() => setError('')}
              buttonText="Fermer"
            />

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Validation...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check mr-2"></i>
                    {isReschedule ? 'Reprogrammer' : 'Valider et programmer'}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ValidateAudienceModal;

