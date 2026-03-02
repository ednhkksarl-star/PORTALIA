import React from 'react';

/**
 * Modal générique pour afficher des statuts (Succès, Erreur, Info)
 * Remplace les alert() natifs
 */
const StatusModal = ({ isOpen, onClose, title, message, type = 'success', autoClose = false, duration = 3000 }) => {
    if (!isOpen) return null;

    // Configuration selon le type
    const config = {
        success: {
            icon: 'fa-check-circle',
            color: 'text-green-500',
            bgColor: 'bg-green-50',
            borderColor: 'border-green-200',
            buttonColor: 'bg-green-600 hover:bg-green-700',
            defaultTitle: 'Succès'
        },
        error: {
            icon: 'fa-times-circle',
            color: 'text-red-500',
            bgColor: 'bg-red-50',
            borderColor: 'border-red-200',
            buttonColor: 'bg-red-600 hover:bg-red-700',
            defaultTitle: 'Erreur'
        },
        info: {
            icon: 'fa-info-circle',
            color: 'text-blue-500',
            bgColor: 'bg-blue-50',
            borderColor: 'border-blue-200',
            buttonColor: 'bg-blue-600 hover:bg-blue-700',
            defaultTitle: 'Information'
        },
        warning: {
            icon: 'fa-exclamation-triangle',
            color: 'text-yellow-500',
            bgColor: 'bg-yellow-50',
            borderColor: 'border-yellow-200',
            buttonColor: 'bg-yellow-600 hover:bg-yellow-700',
            defaultTitle: 'Attention'
        }
    };

    const currentConfig = config[type] || config.info;

    // Auto-fermeture si demandée
    if (autoClose) {
        setTimeout(() => {
            onClose();
        }, duration);
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[100] transition-opacity duration-300">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm transform transition-all scale-100 p-0 overflow-hidden">
                {/* En-tête coloré */}
                <div className={`${currentConfig.bgColor} p-6 flex flex-col items-center justify-center border-b ${currentConfig.borderColor}`}>
                    <i className={`fas ${currentConfig.icon} text-5xl ${currentConfig.color} mb-3 animate-bounce-short`}></i>
                    <h3 className={`text-xl font-bold ${currentConfig.color}`}>
                        {title || currentConfig.defaultTitle}
                    </h3>
                </div>

                {/* Corps du message */}
                <div className="p-6 text-center">
                    <p className="text-gray-700 text-lg leading-relaxed">
                        {message}
                    </p>
                </div>

                {/* Pied de page avec bouton */}
                <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-center">
                    <button
                        onClick={onClose}
                        className={`${currentConfig.buttonColor} text-white px-8 py-2.5 rounded-lg font-medium shadow-lg transform transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-opacity-50`}
                    >
                        OK
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StatusModal;
