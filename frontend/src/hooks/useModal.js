import { useState, useCallback } from 'react';

/**
 * Hook personnalisé pour gérer les modales de confirmation et d'alerte
 * Remplace window.confirm() et window.alert()
 * 
 * @returns {Object} - { confirmModal, alertModal, showConfirm, showAlert }
 */
export const useModal = () => {
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning',
    onConfirm: null,
    onCancel: null,
    confirmText: 'Confirmer',
    cancelText: 'Annuler',
    showCancel: true,
    icon: null
  });

  const [alertState, setAlertState] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    buttonText: 'OK',
    icon: null,
    onClose: null
  });

  const showConfirm = useCallback(({
    title = 'Confirmer',
    message,
    type = 'warning',
    onConfirm,
    confirmText = 'Confirmer',
    cancelText = 'Annuler',
    showCancel = true,
    icon = null
  }) => {
    return new Promise((resolve) => {
      const handleConfirm = () => {
        if (onConfirm) onConfirm();
        resolve(true);
        setConfirmState(prev => ({ ...prev, isOpen: false, onConfirm: null, onCancel: null }));
      };

      const handleCancel = () => {
        resolve(false);
        setConfirmState(prev => ({ ...prev, isOpen: false, onConfirm: null, onCancel: null }));
      };

      setConfirmState({
        isOpen: true,
        title,
        message,
        type,
        onConfirm: handleConfirm,
        onCancel: handleCancel,
        confirmText,
        cancelText,
        showCancel,
        icon
      });
    });
  }, []);

  const showAlert = useCallback(({
    title = 'Information',
    message,
    type = 'info',
    buttonText = 'OK',
    icon = null
  }) => {
    return new Promise((resolve) => {
      const handleClose = () => {
        resolve(true);
        setAlertState(prev => ({ ...prev, isOpen: false, onClose: null }));
      };

      setAlertState({
        isOpen: true,
        title,
        message,
        type,
        buttonText,
        icon,
        onClose: handleClose
      });
    });
  }, []);

  const closeConfirm = useCallback(() => {
    if (confirmState.onCancel) {
      confirmState.onCancel();
    }
    setConfirmState(prev => ({ ...prev, isOpen: false, onConfirm: null, onCancel: null }));
  }, [confirmState.onCancel]);

  const closeAlert = useCallback(() => {
    if (alertState.onClose) {
      alertState.onClose();
    }
    setAlertState(prev => ({ ...prev, isOpen: false, onClose: null }));
  }, [alertState.onClose]);

  return {
    confirmModal: {
      ...confirmState,
      onClose: closeConfirm
    },
    alertModal: {
      ...alertState,
      onClose: closeAlert
    },
    showConfirm,
    showAlert
  };
};
