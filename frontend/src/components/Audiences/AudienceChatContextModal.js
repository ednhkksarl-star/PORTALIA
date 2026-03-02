import React from 'react';
import VPMAssistantChat from './VPMAssistantChat';

/**
 * Modal de chat contextuel pour une audience donnée.
 * Affiche un résumé de l'audience + le chat VPM/Assistant dans le même écran.
 */
const AudienceChatContextModal = ({
  isOpen,
  audience,
  profile,
  supabaseClient,
  onClose,
}) => {
  if (!isOpen || !audience) return null;

  const formattedDate = audience.scheduled_date
    ? new Date(audience.scheduled_date).toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Non programmée';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[95vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-gray-800">
              Échange autour de l'audience
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              {audience.requester_name} • {audience.service_name} • {formattedDate}{' '}
              {audience.scheduled_time || ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <i className="fas fa-times text-lg" />
          </button>
        </div>

        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Colonne résumé audience */}
          <div className="w-full md:w-1/3 border-r border-gray-200 bg-gray-50 p-3 sm:p-4 overflow-y-auto text-sm">
            <h3 className="font-semibold text-gray-800 mb-2">Résumé de la demande</h3>
            <div className="space-y-1">
              <p>
                <span className="font-medium text-gray-700">Demandeur : </span>
                <span className="text-gray-800">{audience.requester_name}</span>
              </p>
              <p className="text-gray-600 text-xs break-all">
                {audience.requester_email} • {audience.requester_whatsapp}
              </p>
              <p>
                <span className="font-medium text-gray-700">Service : </span>
                <span className="text-gray-800">{audience.service_name}</span>
              </p>
              <p>
                <span className="font-medium text-gray-700">Objet : </span>
                <span className="text-gray-800">{audience.subject}</span>
              </p>
              {audience.purpose && (
                <p className="text-gray-700 mt-1">
                  <span className="font-medium">Détails : </span>
                  <span className="whitespace-pre-line">{audience.purpose}</span>
                </p>
              )}
              <p className="mt-2">
                <span className="font-medium text-gray-700">Date programmée : </span>
                <span className="text-gray-800">
                  {formattedDate} {audience.scheduled_time || ''}
                </span>
              </p>
              <p>
                <span className="font-medium text-gray-700">Statut : </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700">
                  {audience.status}
                </span>
              </p>
            </div>
          </div>

          {/* Colonne chat */}
          <div className="flex-1 min-w-0">
            <VPMAssistantChat
              profile={profile}
              supabaseClient={supabaseClient}
              audienceContext={audience}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudienceChatContextModal;


