import React from 'react';
import ConfirmModal from '../Common/ConfirmModal';

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, audience, title, message }) => {
  const defaultMessage = audience ? (
    <>
      <p className="text-gray-700 mb-3">
        Êtes-vous sûr de vouloir supprimer la demande d'audience de :
      </p>
      <div className="bg-gray-50 p-3 rounded-lg mb-3">
        <p className="font-semibold text-gray-900">
          {audience.requester_title || ''} {audience.requester_name}
        </p>
        {audience.service_name && (
          <p className="text-sm text-gray-600 mt-1">
            <i className="fas fa-building mr-2"></i>
            Service : {audience.service_name}
          </p>
        )}
      </div>
      <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-sm text-red-800">
          <i className="fas fa-info-circle mr-2"></i>
          <strong>Cette action est irréversible.</strong> Toutes les données associées à cette demande seront définitivement supprimées.
        </p>
      </div>
    </>
  ) : message || 'Êtes-vous sûr de vouloir supprimer cet élément ? Cette action est irréversible.';

  return (
    <ConfirmModal
      isOpen={isOpen}
      title={title || "Confirmer la suppression"}
      message={defaultMessage}
      type="danger"
      onConfirm={onConfirm}
      onClose={onClose}
      confirmText="Supprimer"
      cancelText="Annuler"
      icon={<i className="fas fa-trash-alt text-red-600 text-2xl"></i>}
    />
  );
};

export default DeleteConfirmModal;

