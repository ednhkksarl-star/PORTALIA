import React, { useEffect } from 'react';

/**
 * Composant Modal de Confirmation Réutilisable
 * Affiche un joli modal de confirmation dans toute l'application
 * 
 * @param {boolean} isOpen - Si le modal est ouvert
 * @param {string} title - Titre du modal (optionnel, défaut: "Confirmer")
 * @param {string|ReactNode} message - Message de confirmation
 * @param {string} type - Type: 'danger' (rouge), 'warning' (orange), 'info' (bleu), 'success' (vert)
 * @param {function} onConfirm - Fonction appelée quand on confirme
 * @param {function} onClose - Fonction appelée quand on ferme/annule
 * @param {string} confirmText - Texte du bouton de confirmation (optionnel, défaut: "Confirmer")
 * @param {string} cancelText - Texte du bouton d'annulation (optionnel, défaut: "Annuler")
 * @param {boolean} showCancel - Afficher le bouton d'annulation (optionnel, défaut: true)
 * @param {ReactNode} icon - Icône personnalisée (optionnel)
 * @param {ReactNode} children - Contenu additionnel (optionnel)
 */
const ConfirmModal = ({ 
  isOpen, 
  title = "Confirmer", 
  message,
  type = 'warning',
  onConfirm,
  onClose,
  confirmText = "Confirmer",
  cancelText = "Annuler",
  showCancel = true,
  icon,
  children
}) => {
  // Fermer avec la touche Escape
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      // Empêcher le scroll du body quand le modal est ouvert
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Configuration des couleurs selon le type
  const typeConfig = {
    danger: {
      icon: 'fa-exclamation-triangle',
      bgIcon: 'bg-red-100',
      iconColor: 'text-red-600',
      borderColor: 'border-red-200',
      buttonBg: 'bg-red-500 hover:bg-red-600',
      titleColor: 'text-red-800',
      messageBg: 'bg-red-50',
      messageBorder: 'border-red-200',
      messageText: 'text-red-800'
    },
    warning: {
      icon: 'fa-exclamation-triangle',
      bgIcon: 'bg-orange-100',
      iconColor: 'text-orange-600',
      borderColor: 'border-orange-200',
      buttonBg: 'bg-orange-500 hover:bg-orange-600',
      titleColor: 'text-orange-800',
      messageBg: 'bg-orange-50',
      messageBorder: 'border-orange-200',
      messageText: 'text-orange-800'
    },
    info: {
      icon: 'fa-info-circle',
      bgIcon: 'bg-blue-100',
      iconColor: 'text-blue-600',
      borderColor: 'border-blue-200',
      buttonBg: 'bg-blue-500 hover:bg-blue-600',
      titleColor: 'text-blue-800',
      messageBg: 'bg-blue-50',
      messageBorder: 'border-blue-200',
      messageText: 'text-blue-800'
    },
    success: {
      icon: 'fa-check-circle',
      bgIcon: 'bg-green-100',
      iconColor: 'text-green-600',
      borderColor: 'border-green-200',
      buttonBg: 'bg-green-500 hover:bg-green-600',
      titleColor: 'text-green-800',
      messageBg: 'bg-green-50',
      messageBorder: 'border-green-200',
      messageText: 'text-green-800'
    }
  };

  const config = typeConfig[type] || typeConfig.warning;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header avec icône */}
        <div className={`p-6 border-b ${config.borderColor} relative`}>
          <div className="flex items-start">
            <div className={`flex-shrink-0 w-14 h-14 ${config.bgIcon} rounded-full flex items-center justify-center mr-4`}>
              {icon || <i className={`fas ${config.icon} ${config.iconColor} text-2xl`}></i>}
            </div>
            <div className="flex-1">
              <h3 className={`text-xl font-bold ${config.titleColor} mb-1`}>
                {title}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Fermer"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>
        </div>

        {/* Message */}
        <div className="p-6">
          {typeof message === 'string' ? (
            <p className="text-gray-700 text-base leading-relaxed whitespace-pre-line">
              {message}
            </p>
          ) : (
            <div className="text-gray-700 text-base leading-relaxed">
              {message}
            </div>
          )}
          
          {/* Contenu additionnel */}
          {children && (
            <div className="mt-4">
              {children}
            </div>
          )}
        </div>

        {/* Footer avec boutons */}
        <div className={`p-6 border-t ${config.borderColor} bg-gray-50 rounded-b-xl`}>
          <div className="flex gap-3 justify-end">
            {showCancel && (
              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-gray-200 text-gray-800 rounded-lg font-medium transition-all transform hover:scale-105 hover:bg-gray-300 shadow-sm flex items-center"
              >
                <i className="fas fa-times mr-2"></i>
                {cancelText}
              </button>
            )}
            <button
              onClick={() => {
                if (onConfirm) onConfirm();
                if (onClose) onClose();
              }}
              className={`px-6 py-2.5 ${config.buttonBg} text-white rounded-lg font-medium transition-all transform hover:scale-105 shadow-md flex items-center`}
            >
              <i className={`fas ${type === 'success' ? 'fa-check' : 'fa-check-circle'} mr-2`}></i>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;

