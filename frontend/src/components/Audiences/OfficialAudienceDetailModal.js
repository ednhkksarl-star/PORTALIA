import React from 'react';

const OfficialAudienceDetailModal = ({ audience, onClose }) => {
  const formatDate = (dateString) => {
    if (!dateString) return '-';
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

  const getStatusBadge = (status) => {
    const badges = {
      enregistree: 'bg-blue-100 text-blue-800',
      en_attente_programmation: 'bg-yellow-100 text-yellow-800',
      programmee: 'bg-green-100 text-green-800',
    };

    const labels = {
      enregistree: 'Enregistrée',
      en_attente_programmation: 'En attente de programmation',
      programmee: 'Programmée',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badges[status] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const getLetterStatusBadge = (letterStatus) => {
    if (!letterStatus) return <span className="text-gray-400">Non défini</span>;

    const badges = {
      non_redigee: 'bg-red-100 text-red-800',
      en_cours: 'bg-orange-100 text-orange-800',
      redigee: 'bg-green-100 text-green-800',
      envoyee: 'bg-blue-100 text-blue-800',
    };

    const labels = {
      non_redigee: 'Non rédigée',
      en_cours: 'En cours de rédaction',
      redigee: 'Lettre rédigée',
      envoyee: 'Lettre envoyée',
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badges[letterStatus] || 'bg-gray-100 text-gray-800'}`}>
        {labels[letterStatus] || letterStatus}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Détails de l'audience officielle</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <div className="space-y-6">
          {/* Informations du demandeur */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3 text-lg">Informations du demandeur</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <strong className="text-gray-600">Titre:</strong> {audience.requester_title || '-'}
              </div>
              <div>
                <strong className="text-gray-600">Nom complet:</strong> {audience.requester_name}
              </div>
              <div>
                <strong className="text-gray-600">Email:</strong> {audience.requester_email || '-'}
              </div>
              <div>
                <strong className="text-gray-600">Téléphone:</strong> {audience.requester_phone || '-'}
              </div>
              <div>
                <strong className="text-gray-600">WhatsApp:</strong> {audience.requester_whatsapp || '-'}
              </div>
              {audience.requester_company && (
                <div className="col-span-2">
                  <strong className="text-gray-600">Organisation:</strong> {audience.requester_company}
                </div>
              )}
            </div>
          </div>

          {/* Détails de la demande */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3 text-lg">Détails de la demande</h3>
            <div className="space-y-2 text-sm">
              <div>
                <strong className="text-gray-600">Service:</strong> {audience.service_name}
              </div>
              <div>
                <strong className="text-gray-600">Objet:</strong> {audience.subject}
              </div>
              {audience.purpose && (
                <div>
                  <strong className="text-gray-600">Raison détaillée:</strong>
                  <p className="mt-1 text-gray-700 whitespace-pre-wrap">{audience.purpose}</p>
                </div>
              )}
            </div>
          </div>

          {/* Programmation */}
          {audience.scheduled_date && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold mb-3 text-lg">Programmation</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <strong className="text-gray-600">Date:</strong> {formatDate(audience.scheduled_date)}
                </div>
                {audience.scheduled_time && (
                  <div>
                    <strong className="text-gray-600">Heure:</strong> {formatTime(audience.scheduled_time)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Statuts */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3 text-lg">Statuts</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <strong className="text-gray-600">Statut de l'audience:</strong>
                {getStatusBadge(audience.status)}
              </div>
              <div className="flex items-center gap-2">
                <strong className="text-gray-600">Statut de la lettre:</strong>
                {getLetterStatusBadge(audience.letter_status)}
              </div>
            </div>
          </div>

          {/* Assignation */}
          {audience.assigned_to && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold mb-3 text-lg">Assignation</h3>
              <div className="text-sm">
                <strong className="text-gray-600">Assignée à l'assistant VPM:</strong> {audience.assigned_to}
                {audience.assigned_at && (
                  <div className="mt-1 text-gray-500">
                    Le {new Date(audience.assigned_at).toLocaleDateString('fr-FR')} à {new Date(audience.assigned_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Métadonnées */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3 text-lg">Métadonnées</h3>
            <div className="space-y-2 text-sm">
              <div>
                <strong className="text-gray-600">Créée le:</strong> {new Date(audience.created_at).toLocaleString('fr-FR')}
              </div>
              <div>
                <strong className="text-gray-600">Dernière mise à jour:</strong> {new Date(audience.updated_at).toLocaleString('fr-FR')}
              </div>
              {audience.notes && (
                <div>
                  <strong className="text-gray-600">Notes:</strong>
                  <p className="mt-1 text-gray-700 whitespace-pre-wrap">{audience.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default OfficialAudienceDetailModal;

