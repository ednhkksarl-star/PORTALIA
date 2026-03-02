import React, { useState, useEffect } from 'react';

/**
 * Composant pour afficher le prompt d'installation PWA
 * Style Android natif avec Material Design
 */
const PWAInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showFallbackHint, setShowFallbackHint] = useState(false);

  useEffect(() => {
    // Vérifier si l'app est déjà installée
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      return;
    }

    // Écouter l'événement beforeinstallprompt
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowPrompt(false);
      setDeferredPrompt(null);
      setShowFallbackHint(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const promptDismissed = localStorage.getItem('pwa-install-dismissed');
    if (promptDismissed) {
      const dismissedTime = parseInt(promptDismissed, 10);
      const daysSinceDismissed = (Date.now() - dismissedTime) / (1000 * 60 * 60 * 24);
      if (daysSinceDismissed < 7) {
        setShowPrompt(false);
      }
    }

    // Afficher le bandeau après 8 s si le navigateur n'a pas encore envoyé beforeinstallprompt
    // (critères d'engagement : ~30 s + 1 clic ; on propose quand même l'option)
    const fallbackTimer = setTimeout(() => {
      if (!window.matchMedia('(display-mode: standalone)').matches) {
        const dismissed = localStorage.getItem('pwa-install-dismissed');
        if (!dismissed || (Date.now() - parseInt(dismissed, 10)) / (1000 * 60 * 60 * 24) >= 7) {
          setShowPrompt(true);
        }
      }
    }, 8000);

    return () => {
      clearTimeout(fallbackTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome !== 'accepted') {
          localStorage.setItem('pwa-install-dismissed', Date.now().toString());
        }
      } catch (_) {
        // ignore
      }
      setDeferredPrompt(null);
      setShowPrompt(false);
      setShowFallbackHint(false);
      return;
    }
    // Pas encore de prompt natif : afficher les instructions manuelles
    setShowFallbackHint(true);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    // Sauvegarder le refus dans localStorage
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
  };

  if (isInstalled || !showPrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 md:p-6 animate-slide-up">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-primary to-teal-600 p-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <i className="fas fa-mobile-alt text-xl"></i>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Installer l'application</h3>
                <p className="text-sm text-white/90">Accès rapide depuis l'écran d'accueil</p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="text-white/80 hover:text-white transition-colors p-2"
              aria-label="Fermer"
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>
        </div>

        <div className="p-4 bg-gray-50">
          {showFallbackHint ? (
            <div className="mb-4">
              <p className="text-sm text-gray-700 mb-3">
                Pour installer Portalia sur cet appareil :
              </p>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li><strong>Chrome (mobile) :</strong> Menu (⋮) → « Installer l'application » ou « Ajouter à l'écran d'accueil »</li>
                <li><strong>Chrome (desktop) :</strong> Icône ⊕ dans la barre d'adresse ou Menu → « Installer Portalia »</li>
                <li><strong>Safari (iOS) :</strong> Partager → « Sur l'écran d'accueil »</li>
              </ul>
              <button
                onClick={() => setShowFallbackHint(false)}
                className="mt-3 text-sm text-primary hover:underline"
              >
                Compris
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-start space-x-3 mb-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                    <i className="fas fa-download text-primary text-xl"></i>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-700 leading-relaxed">
                    Installez PORTALIA sur votre appareil pour un accès rapide et une meilleure expérience.
                    L'application se charge plus rapidement.
                  </p>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={handleDismiss}
                  className="flex-1 px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-xl transition-colors active:scale-95"
                >
                  Plus tard
                </button>
                <button
                  onClick={handleInstallClick}
                  className="flex-1 px-4 py-3 bg-primary hover:bg-teal-600 text-white font-semibold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center space-x-2"
                >
                  <i className="fas fa-download"></i>
                  <span>Installer</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Styles pour l'animation slide-up */}
      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default PWAInstallPrompt;

