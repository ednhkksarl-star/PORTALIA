import React from 'react';

const AudienceDetailModal = ({ audience, onClose }) => {
  if (!audience) return null;

  const formatDate = (dateString) => {
    if (!dateString) return 'Non programmée';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return timeString.substring(0, 5);
  };

  const getStatusLabel = (status) => {
    const labels = {
      pending: 'En attente',
      declined: 'Refusée',
      confirmed: 'Confirmée',
      checked_in: 'Arrivée',
      completed: 'Terminée',
      cancelled: 'Annulée'
    };
    return labels[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      declined: 'bg-red-100 text-red-800',
      confirmed: 'bg-blue-100 text-blue-800',
      checked_in: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || colors.pending;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Détails de l'Audience</h2>
            <p className="text-sm text-gray-500 mt-1">
              ID: {audience.id?.substring(0, 8)}... • 
              {audience.status === 'pending' && ' En attente de validation'}
              {audience.status === 'confirmed' && ' Confirmée et programmée'}
              {audience.status === 'checked_in' && ' Arrivée enregistrée'}
              {audience.status === 'declined' && ' Demandée refusée'}
              {audience.status === 'completed' && ' Audience terminée'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            title="Fermer"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <div className="space-y-6">
          {/* Informations du demandeur */}
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
            <h3 className="font-semibold mb-3 text-gray-800 flex items-center">
              <i className="fas fa-user-circle mr-2 text-blue-600"></i>
              Informations du Demandeur
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="bg-white p-3 rounded border border-gray-200">
                <div className="text-xs text-gray-500 mb-1">Titre</div>
                <div className="font-medium text-gray-900">{audience.requester_title || 'Mr'}</div>
              </div>
              <div className="bg-white p-3 rounded border border-gray-200">
                <div className="text-xs text-gray-500 mb-1">Nom complet</div>
                <div className="font-medium text-gray-900">{audience.requester_name}</div>
              </div>
              <div className="bg-white p-3 rounded border border-gray-200">
                <div className="text-xs text-gray-500 mb-1">Email</div>
                <div className="font-medium text-gray-900 break-all">{audience.requester_email}</div>
              </div>
              <div className="bg-white p-3 rounded border border-gray-200">
                <div className="text-xs text-gray-500 mb-1">Téléphone</div>
                <div className="font-medium text-gray-900">{audience.requester_phone}</div>
              </div>
              <div className="bg-white p-3 rounded border border-gray-200">
                <div className="text-xs text-gray-500 mb-1">WhatsApp</div>
                <div className="font-medium text-gray-900">{audience.requester_whatsapp}</div>
              </div>
              {audience.requester_company && (
                <div className="col-span-1 md:col-span-2 bg-white p-3 rounded border border-gray-200">
                  <div className="text-xs text-gray-500 mb-1">Société / Organisation</div>
                  <div className="font-medium text-gray-900">{audience.requester_company}</div>
                </div>
              )}
              {audience.accompanying_persons_count > 0 && (
                <div className="col-span-1 md:col-span-2 bg-white p-3 rounded border border-gray-200">
                  <div className="text-xs text-gray-500 mb-1">
                    Personnes accompagnantes ({audience.accompanying_persons_count})
                  </div>
                  {audience.accompanying_persons_names && audience.accompanying_persons_names.length > 0 ? (
                    <ul className="list-disc list-inside mt-1">
                      {audience.accompanying_persons_names.map((name, index) => (
                        <li key={index} className="font-medium text-gray-900">{name}</li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-gray-600">Noms non spécifiés</div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Informations de la demande */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3 text-gray-800">
              <i className="fas fa-info-circle mr-2"></i>Informations de la Demande
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <strong>Service:</strong> 
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                  {audience.service_name || 'Non spécifié'}
                </span>
              </div>
              <div>
                <strong>Objet:</strong>
                <p className="font-medium text-gray-900 mt-1">{audience.subject}</p>
              </div>
              {audience.purpose && (
                <div className="col-span-2">
                  <strong>Détails de la demande:</strong>
                  <p className="mt-1 text-gray-700 bg-white p-3 rounded border border-gray-200">
                    {audience.purpose}
                  </p>
                </div>
              )}
              <div>
                <strong>Statut:</strong>{' '}
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(audience.status)}`}>
                  {getStatusLabel(audience.status)}
                </span>
              </div>
            </div>
          </div>

          {/* Programmation */}
          {audience.scheduled_date ? (
            <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
              <h3 className="font-semibold mb-3 text-gray-800 flex items-center">
                <i className="fas fa-calendar-check mr-2 text-blue-600"></i>
                Programmation de l'Audience
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="bg-white p-3 rounded border border-blue-200">
                  <div className="text-xs text-gray-500 mb-1">Date prévue</div>
                  <div className="font-bold text-blue-900 text-base">
                    {formatDate(audience.scheduled_date)}
                  </div>
                </div>
                <div className="bg-white p-3 rounded border border-blue-200">
                  <div className="text-xs text-gray-500 mb-1">Heure prévue</div>
                  <div className="font-bold text-blue-900 text-base">
                    {formatTime(audience.scheduled_time)}
                  </div>
                </div>
              </div>
              {audience.scheduled_datetime && (
                <div className="mt-3 text-xs text-gray-600 bg-white p-2 rounded border border-blue-100">
                  <i className="fas fa-info-circle mr-1"></i>
                  Date complète: {new Date(audience.scheduled_datetime).toLocaleString('fr-FR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
              <div className="flex items-center text-yellow-800">
                <i className="fas fa-exclamation-triangle mr-2"></i>
                <span className="font-medium">Cette audience n'est pas encore programmée</span>
              </div>
            </div>
          )}

          {/* Code de vérification */}
          {audience.status === 'confirmed' && audience.verification_code && (
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border-2 border-blue-200">
              <h3 className="font-semibold mb-3 text-gray-800">
                <i className="fas fa-key mr-2"></i>Code de Confirmation
              </h3>
              <div className="flex flex-col items-center">
                <div className="bg-white p-6 rounded-lg border-2 border-blue-300 shadow-lg">
                  <p className="text-5xl font-mono font-bold tracking-widest text-blue-900 mb-2">
                    {audience.verification_code}
                  </p>
                </div>
                <p className="text-xs text-gray-600 mt-3 text-center max-w-xs">
                  Ce code doit être présenté au service protocole pour vérifier l'audience
                </p>
              </div>
            </div>
          )}

          {/* Informations supplémentaires */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3 text-gray-800">
              <i className="fas fa-clock mr-2"></i>Informations Complémentaires
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <strong>Date de création:</strong>{' '}
                {new Date(audience.created_at).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
              {audience.updated_at && (
                <div>
                  <strong>Dernière mise à jour:</strong>{' '}
                  {new Date(audience.updated_at).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              )}
              {audience.checked_in_at && (
                <div>
                  <strong>Arrivée enregistrée le:</strong>{' '}
                  {new Date(audience.checked_in_at).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              )}
              {audience.check_in_method && (
                <div>
                  <strong>Méthode de vérification:</strong>{' '}
                  {audience.check_in_method === 'qr_code' ? 'QR Code (ancien système)' :
                   audience.check_in_method === 'code_verification' ? 'Code unique' :
                   audience.check_in_method === 'whatsapp' ? 'WhatsApp' :
                   audience.check_in_method === 'manual' ? 'Manuel' : audience.check_in_method}
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {audience.notes && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold mb-3 text-gray-800">
                <i className="fas fa-sticky-note mr-2"></i>Notes
              </h3>
              <p className="text-sm text-gray-700">{audience.notes}</p>
            </div>
          )}

          {/* Raison du refus */}
          {audience.status === 'declined' && audience.declined_reason && (
            <div className="bg-red-50 rounded-lg p-4">
              <h3 className="font-semibold mb-3 text-red-800">
                <i className="fas fa-times-circle mr-2"></i>Raison du Refus
              </h3>
              <p className="text-sm text-red-700">{audience.declined_reason}</p>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200 flex justify-between items-center">
          <div className="text-xs text-gray-500">
            <i className="fas fa-info-circle mr-1"></i>
            Cette vue détaille toutes les informations de la demande d'audience.
            {audience.status === 'confirmed' && audience.verification_code && ' Utilisez le code de vérification pour l\'entrée.'}
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-medium"
          >
            <i className="fas fa-arrow-left mr-2"></i>
            Retour à la liste
          </button>
        </div>
      </div>
    </div>
  );
};

export default AudienceDetailModal;

