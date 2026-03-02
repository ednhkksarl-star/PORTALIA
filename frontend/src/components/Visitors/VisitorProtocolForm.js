import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';
import AlertModal from '../Common/AlertModal';
import { useModal } from '../../hooks/useModal';
import { verifyAudienceByCode } from '../../services/audienceService';

/**
 * Formulaire pour que le protocole remplisse les informations d'arrivée/départ
 * pour les visiteurs créés automatiquement depuis les audiences
 * 
 * IMPORTANT : Le protocole doit vérifier le code avant de valider l'arrivée
 */
const VisitorProtocolForm = ({ visitor, onClose, onUpdate }) => {
  const [verificationCode, setVerificationCode] = useState('');
  const [codeVerified, setCodeVerified] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [verifiedAudience, setVerifiedAudience] = useState(null);
  const [formData, setFormData] = useState({
    check_in_time: '',
    check_out_time: '',
    protocol_notes: '',
    status: 'expected'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { alertModal, showAlert } = useModal();

  useEffect(() => {
    if (visitor) {
      // Formater les heures pour l'input time
      const formatTimeForInput = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
      };

      setFormData({
        check_in_time: formatTimeForInput(visitor.check_in_time),
        check_out_time: formatTimeForInput(visitor.check_out_time),
        protocol_notes: visitor.protocol_notes || '',
        status: visitor.status || 'expected'
      });

      // Si le visiteur a déjà été vérifié (check_in_time existe), considérer comme vérifié
      if (visitor.check_in_time || visitor.reception_checked_in_at) {
        setCodeVerified(true);
      }
    }
  }, [visitor]);

  // Vérifier le code de vérification
  const handleVerifyCode = async () => {
    if (!verificationCode || verificationCode.trim().length !== 5) {
      setVerificationError('Le code doit contenir exactement 5 caractères');
      return;
    }

    setVerifyingCode(true);
    setVerificationError('');

    try {
      const response = await verifyAudienceByCode(verificationCode.trim().toUpperCase());

      if (response && response.success) {
        // Vérifier que c'est bien le bon visiteur
        if (visitor.audience_request_id && response.data.id === visitor.audience_request_id) {
          setCodeVerified(true);
          setVerifiedAudience(response.data);
          setVerificationCode(''); // Effacer le code après vérification
          showAlert({
            title: 'Code vérifié',
            message: `Code valide pour ${response.data.requester_name}`,
            type: 'success'
          });
        } else {
          setVerificationError('Ce code ne correspond pas à ce visiteur');
        }
      } else {
        setVerificationError(response?.message || 'Code invalide');
      }
    } catch (err) {
      console.error('Error verifying code:', err);
      setVerificationError(err.response?.data?.message || 'Erreur lors de la vérification du code');
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Vérifier que le code a été vérifié (sauf si le visiteur a déjà été vérifié)
    if (visitor.audience_request_id && !codeVerified && !visitor.check_in_time) {
      setError('Vous devez d\'abord vérifier le code de vérification avant d\'enregistrer les informations');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Construire les timestamps complets
      const today = new Date();
      const scheduledDate = visitor.scheduled_date ? new Date(visitor.scheduled_date) : today;

      let checkInTimestamp = null;
      let checkOutTimestamp = null;

      if (formData.check_in_time) {
        const [hours, minutes] = formData.check_in_time.split(':');
        checkInTimestamp = new Date(scheduledDate);
        checkInTimestamp.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      }

      if (formData.check_out_time) {
        const [hours, minutes] = formData.check_out_time.split(':');
        checkOutTimestamp = new Date(scheduledDate);
        checkOutTimestamp.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        // Si l'heure de départ est avant l'heure d'arrivée, c'est le lendemain
        if (checkInTimestamp && checkOutTimestamp < checkInTimestamp) {
          checkOutTimestamp.setDate(checkOutTimestamp.getDate() + 1);
        }
      }

      // Déterminer le statut automatiquement
      let newStatus = formData.status;
      if (checkInTimestamp && !checkOutTimestamp) {
        newStatus = 'present';
      } else if (checkInTimestamp && checkOutTimestamp) {
        newStatus = 'departed';
      }

      // Mettre à jour le visiteur
      const updateData = {
        check_in_time: checkInTimestamp ? checkInTimestamp.toISOString() : null,
        check_out_time: checkOutTimestamp ? checkOutTimestamp.toISOString() : null,
        protocol_notes: formData.protocol_notes,
        status: newStatus,
        updated_at: new Date().toISOString()
      };

      const { error: updateError } = await supabase
        .from('visitors')
        .update(updateData)
        .eq('id', visitor.id);

      if (updateError) throw updateError;

      // Si le visiteur est lié à une audience, mettre à jour aussi l'audience
      if (visitor.audience_request_id) {
        const { error: audienceError } = await supabase.rpc('update_visitor_from_audience_checkin', {
          p_audience_id: visitor.audience_request_id,
          p_check_in_time: checkInTimestamp ? checkInTimestamp.toISOString() : null,
          p_check_out_time: checkOutTimestamp ? checkOutTimestamp.toISOString() : null,
          p_protocol_notes: formData.protocol_notes
        });

        if (audienceError) {
          console.warn('Erreur lors de la mise à jour de l\'audience:', audienceError);
          // Ne pas bloquer si l'audience ne peut pas être mise à jour
        }
      }

      showAlert({
        title: 'Succès',
        message: 'Informations du visiteur mises à jour avec succès',
        type: 'success'
      });

      if (onUpdate) {
        onUpdate();
      }

      if (onClose) {
        setTimeout(() => onClose(), 1500);
      }
    } catch (err) {
      console.error('Erreur:', err);
      setError(err.message || 'Erreur lors de la mise à jour');
    } finally {
      setLoading(false);
    }
  };

  if (!visitor) return null;

  return (
    <div className="p-6 bg-white rounded-xl shadow-lg max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">
          <i className="fas fa-user-clock mr-2"></i>
          Informations Protocole - {visitor.full_name}
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        )}
      </div>

      {/* Étape 1 : Vérification du code (si pas encore vérifié) */}
      {!codeVerified && visitor.audience_request_id && (
        <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-6 mb-6">
          <div className="flex items-start mb-4">
            <div className="flex-shrink-0 w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mr-4">
              <i className="fas fa-key text-yellow-600 text-xl"></i>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-yellow-900 mb-2">
                Vérification du code requise
              </h3>
              <p className="text-sm text-yellow-800 mb-4">
                Vous devez vérifier le code de vérification reçu par WhatsApp avant de pouvoir enregistrer l'arrivée du visiteur.
              </p>
              
              {visitor.verification_code && (
                <div className="bg-white p-3 rounded-lg mb-4 border border-yellow-200">
                  <p className="text-xs text-gray-600 mb-1">Code attendu pour ce visiteur :</p>
                  <p className="text-2xl font-mono font-bold text-yellow-900 text-center">
                    {visitor.verification_code}
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
                    setVerificationCode(value);
                    setVerificationError('');
                  }}
                  placeholder="Entrez le code (5 caractères)"
                  className="flex-1 px-4 py-2 border-2 border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 font-mono text-lg text-center"
                  maxLength={5}
                  disabled={verifyingCode}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && verificationCode.length === 5 && !verifyingCode) {
                      handleVerifyCode();
                    }
                  }}
                />
                <button
                  onClick={handleVerifyCode}
                  disabled={verificationCode.length !== 5 || verifyingCode}
                  className="px-6 py-2 bg-yellow-600 text-white rounded-lg font-medium hover:bg-yellow-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {verifyingCode ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>
                      Vérification...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check mr-2"></i>
                      Vérifier
                    </>
                  )}
                </button>
              </div>

              {verificationError && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">
                    <i className="fas fa-exclamation-circle mr-2"></i>
                    {verificationError}
                  </p>
                </div>
              )}

              {verifiedAudience && (
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    <i className="fas fa-check-circle mr-2"></i>
                    Code vérifié avec succès pour {verifiedAudience.requester_name}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Indicateur de vérification réussie */}
      {codeVerified && (
        <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <i className="fas fa-check-circle text-green-600 text-xl mr-3"></i>
            <div>
              <p className="font-semibold text-green-900">Code vérifié</p>
              <p className="text-sm text-green-800">Vous pouvez maintenant enregistrer les informations du visiteur</p>
            </div>
          </div>
        </div>
      )}

      {/* Informations de l'audience */}
      {visitor.audience_request_id && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-blue-900 mb-2">
            <i className="fas fa-info-circle mr-2"></i>
            Informations de l'audience
          </h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-600">Date programmée :</span>{' '}
              <span className="font-medium">
                {visitor.scheduled_date ? new Date(visitor.scheduled_date).toLocaleDateString('fr-FR') : '-'}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Heure programmée :</span>{' '}
              <span className="font-medium">
                {visitor.scheduled_time ? visitor.scheduled_time.substring(0, 5) : '-'}
              </span>
            </div>
            {visitor.verification_code && (
              <div className="col-span-2">
                <span className="text-gray-600">Code de vérification :</span>{' '}
                <span className="font-mono font-bold text-blue-900">
                  {visitor.verification_code}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className={!codeVerified && visitor.audience_request_id ? 'opacity-50 pointer-events-none' : ''}>
        <div className="space-y-4">
          {/* Heure d'arrivée */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <i className="fas fa-sign-in-alt mr-2"></i>
              Heure d'arrivée
            </label>
            <input
              type="time"
              name="check_in_time"
              value={formData.check_in_time}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            {visitor.check_in_time && (
              <p className="text-xs text-gray-500 mt-1">
                Enregistré : {new Date(visitor.check_in_time).toLocaleString('fr-FR')}
              </p>
            )}
          </div>

          {/* Heure de départ */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <i className="fas fa-sign-out-alt mr-2"></i>
              Heure de départ
            </label>
            <input
              type="time"
              name="check_out_time"
              value={formData.check_out_time}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            {visitor.check_out_time && (
              <p className="text-xs text-gray-500 mt-1">
                Enregistré : {new Date(visitor.check_out_time).toLocaleString('fr-FR')}
              </p>
            )}
          </div>

          {/* Statut */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <i className="fas fa-info-circle mr-2"></i>
              Statut
            </label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="expected">Attendu</option>
              <option value="present">Présent</option>
              <option value="departed">Parti</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Le statut sera mis à jour automatiquement selon les heures saisies
            </p>
          </div>

          {/* Notes du protocole */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <i className="fas fa-sticky-note mr-2"></i>
              Notes du protocole
            </label>
            <textarea
              name="protocol_notes"
              value={formData.protocol_notes}
              onChange={handleChange}
              rows={4}
              placeholder="Observations, remarques, informations complémentaires..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>
        </div>

        {/* Boutons */}
        <div className="flex gap-3 justify-end mt-6 pt-6 border-t">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300 transition-colors"
            >
              Annuler
            </button>
          )}
          <button
            type="submit"
            disabled={loading || (visitor.audience_request_id && !codeVerified)}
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

      {error && (
        <ErrorModal
          isOpen={!!error}
          message={error}
          onClose={() => setError('')}
        />
      )}

      <AlertModal {...alertModal} />
    </div>
  );
};

export default VisitorProtocolForm;

