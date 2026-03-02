import React, { useEffect } from 'react';

/**
 * Composant Modal d'Alerte Réutilisable
 * Affiche un joli modal d'alerte/information dans toute l'application
 * Remplace window.alert()
 * 
 * @param {boolean} isOpen - Si le modal est ouvert
 * @param {string} title - Titre du modal (optionnel, défaut: "Information")
 * @param {string|ReactNode} message - Message à afficher
 * @param {string} type - Type: 'info' (bleu), 'success' (vert), 'warning' (orange), 'error' (rouge)
 * @param {function} onClose - Fonction appelée quand on ferme le modal
 * @param {string} buttonText - Texte du bouton (optionnel, défaut: "OK")
 * @param {ReactNode} icon - Icône personnalisée (optionnel)
 * @param {ReactNode} children - Contenu additionnel (optionnel)
 */
const AlertModal = ({ 
  isOpen, 
  title = "Information", 
  message,
  type = 'info',
  onClose,
  buttonText = "OK",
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

  if (!isOpen || !message) return null;

  // Configuration des couleurs selon le type
  const typeConfig = {
    info: {
      icon: 'fa-info-circle',
      bgIcon: 'bg-blue-100',
      iconColor: 'text-blue-600',
      borderColor: 'border-blue-200',
      buttonBg: 'bg-blue-500 hover:bg-blue-600',
      titleColor: 'text-blue-800'
    },
    success: {
      icon: 'fa-check-circle',
      bgIcon: 'bg-green-100',
      iconColor: 'text-green-600',
      borderColor: 'border-green-200',
      buttonBg: 'bg-green-500 hover:bg-green-600',
      titleColor: 'text-green-800'
    },
    warning: {
      icon: 'fa-exclamation-triangle',
      bgIcon: 'bg-orange-100',
      iconColor: 'text-orange-600',
      borderColor: 'border-orange-200',
      buttonBg: 'bg-orange-500 hover:bg-orange-600',
      titleColor: 'text-orange-800'
    },
    error: {
      icon: 'fa-exclamation-circle',
      bgIcon: 'bg-red-100',
      iconColor: 'text-red-600',
      borderColor: 'border-red-200',
      buttonBg: 'bg-red-500 hover:bg-red-600',
      titleColor: 'text-red-800'
    }
  };

  const config = typeConfig[type] || typeConfig.info;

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

        {/* Footer avec bouton */}
        <div className={`p-6 border-t ${config.borderColor} bg-gray-50 rounded-b-xl`}>
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className={`px-6 py-2.5 ${config.buttonBg} text-white rounded-lg font-medium transition-all transform hover:scale-105 shadow-md flex items-center`}
            >
              <i className="fas fa-check mr-2"></i>
              {buttonText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlertModal;

