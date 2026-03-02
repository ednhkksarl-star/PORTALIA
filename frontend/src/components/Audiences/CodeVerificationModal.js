import React, { useState } from 'react';
import { checkInAudience, verifyAudienceByCode } from '../../services/audienceService';
import ErrorModal from '../Common/ErrorModal';

const CodeVerificationModal = ({ onClose, onVerifySuccess, supabaseClient }) => {
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifiedAudience, setVerifiedAudience] = useState(null);

  const handleVerify = async () => {
    setError('');
    setVerifiedAudience(null);

    if (!verificationCode || verificationCode.trim().length !== 5) {
      setError('Le code doit contenir exactement 5 caractères');
      return;
    }

    setLoading(true);

    try {
      const response = await verifyAudienceByCode(verificationCode.trim().toUpperCase(), supabaseClient);

      if (response && response.success) {
        setVerifiedAudience(response.data);
      } else {
        setError(response?.message || 'Code invalide');
      }
    } catch (err) {
      console.error('Error verifying code:', err);
      const errorMessage = err.response?.data?.message ||
        err.message ||
        'Erreur lors de la vérification du code';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    if (!verifiedAudience) return;

    setLoading(true);
    try {
      const response = await checkInAudience(verifiedAudience.id, 'code_verification', supabaseClient);
      if (response.success) {
        if (onVerifySuccess) {
          onVerifySuccess(verifiedAudience);
        }
        onClose();
      } else {
        setError(response.message || 'Erreur lors de l\'enregistrement de l\'arrivée');
      }
    } catch (err) {
      console.error('Error checking in:', err);
      setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !loading && verificationCode.length === 5) {
      handleVerify();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            <i className="fas fa-key mr-2 text-primary"></i>
            Vérifier le Code
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {!verifiedAudience ? (
          <>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Code de vérification (5 caractères)
              </label>
              <input
                type="text"
                value={verificationCode}
                onChange={(e) => {
                  // Accepter uniquement les caractères alphanumériques, max 5
                  const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
                  setVerificationCode(value);
                  setError('');
                }}
                onKeyPress={handleKeyPress}
                placeholder="Ex: 3U6Y7"
                className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 text-center text-2xl font-mono font-bold tracking-widest focus:ring-2 focus:ring-primary focus:border-primary outline-none uppercase"
                maxLength={5}
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                Entrez le code à 5 caractères fourni au demandeur
              </p>
            </div>

            <ErrorModal
              isOpen={!!error && !verifiedAudience}
              title="Erreur de vérification"
              message={error}
              type="error"
              onClose={() => setError('')}
              buttonText="Fermer"
            />

            <div className="flex gap-4">
              <button
                onClick={onClose}
                className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleVerify}
                disabled={loading || verificationCode.length !== 5}
                className="flex-1 bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Vérification...
                  </>
                ) : (
                  <>
                    <i className="fas fa-search mr-2"></i>
                    Vérifier
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 mb-4">
              <div className="flex items-center mb-3">
                <i className="fas fa-check-circle text-green-600 text-2xl mr-3"></i>
                <h3 className="font-semibold text-green-800 text-lg">Code vérifié avec succès</h3>
              </div>

              <div className="bg-white rounded-lg p-4 space-y-2 text-sm">
                <div>
                  <strong className="text-gray-700">Demandeur:</strong>
                  <p className="text-gray-900 font-medium">{verifiedAudience.requester_title} {verifiedAudience.requester_name}</p>
                </div>
                <div>
                  <strong className="text-gray-700">Service:</strong>
                  <p className="text-gray-900">{verifiedAudience.service_name}</p>
                </div>
                <div>
                  <strong className="text-gray-700">Date:</strong>
                  <p className="text-gray-900">{verifiedAudience.scheduled_date_formatted}</p>
                </div>
                <div>
                  <strong className="text-gray-700">Heure:</strong>
                  <p className="text-gray-900">{verifiedAudience.scheduled_time_formatted}</p>
                </div>
                {verifiedAudience.accompanying_persons_count > 0 && (
                  <div>
                    <strong className="text-gray-700">Personnes accompagnantes:</strong>
                    <p className="text-gray-900">{verifiedAudience.accompanying_persons_count} personne(s)</p>
                    {verifiedAudience.accompanying_persons_names && verifiedAudience.accompanying_persons_names.length > 0 && (
                      <ul className="list-disc list-inside mt-1 text-gray-700">
                        {verifiedAudience.accompanying_persons_names.map((name, index) => (
                          <li key={index}>{name}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            <ErrorModal
              isOpen={!!error && !!verifiedAudience}
              title="Erreur d'enregistrement"
              message={error}
              type="error"
              onClose={() => setError('')}
              buttonText="Fermer"
            />

            <div className="flex gap-4">
              <button
                onClick={() => {
                  setVerifiedAudience(null);
                  setVerificationCode('');
                  setError('');
                }}
                className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Nouveau code
              </button>
              <button
                onClick={handleCheckIn}
                disabled={loading}
                className="flex-1 bg-green-500 text-white py-3 rounded-lg font-medium hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check-in mr-2"></i>
                    Marquer l'arrivée
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CodeVerificationModal;

