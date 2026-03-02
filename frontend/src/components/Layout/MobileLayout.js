import React, { useState, useEffect } from 'react';
import MobileBottomNav from './MobileBottomNav';
import TabletTopNav from './TabletTopNav';

/**
 * Layout mobile-first avec navigation native Android
 * - Mobile (< 768px): Bottom navigation
 * - Tablet (768px - 1024px): Top navigation avec onglets
 * - Desktop (> 1024px): Top navigation (peut être étendu avec sidebar si nécessaire)
 */
const MobileLayout = ({ children, activeSection, setActiveSection, onLogout, user }) => {
  const [deviceType, setDeviceType] = useState('mobile');

  useEffect(() => {
    const checkDeviceType = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setDeviceType('mobile');
      } else if (width >= 768 && width < 1024) {
        setDeviceType('tablet');
      } else {
        setDeviceType('desktop');
      }
    };

    checkDeviceType();
    window.addEventListener('resize', checkDeviceType);
    return () => window.removeEventListener('resize', checkDeviceType);
  }, []);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      {/* Navigation selon le type d'appareil */}
      {deviceType === 'mobile' ? (
        <MobileBottomNav
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          user={user}
        />
      ) : (
        <TabletTopNav
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          onLogout={onLogout}
          user={user}
        />
      )}

      {/* Contenu principal */}
      <main
        className={`flex-1 overflow-y-auto ${
          deviceType === 'mobile' ? 'pb-16 pt-0' : 'pt-14 pb-0'
        }`}
        style={{
          WebkitOverflowScrolling: 'touch',
          overscrollBehavior: 'contain',
        }}
      >
        <div className="animate-fade-in">{children}</div>
      </main>

      {/* Styles globaux pour l'apparence native Android */}
      <style jsx global>{`
        /* Apparence native Android */
        * {
          -webkit-tap-highlight-color: transparent;
          -webkit-touch-callout: none;
        }

        /* Animations fluides */
        button,
        a {
          transition: all 0.2s ease-in-out;
        }

        button:active,
        a:active {
          transform: scale(0.97);
        }

        /* Scroll smooth */
        html {
          scroll-behavior: smooth;
        }

        /* Touch targets optimisés */
        @media (max-width: 767px) {
          button,
          a {
            min-height: 44px;
            min-width: 44px;
          }
        }

        /* Safe area pour les appareils avec notch */
        @supports (padding: env(safe-area-inset-bottom)) {
          .safe-area-bottom {
            padding-bottom: calc(1rem + env(safe-area-inset-bottom));
          }
        }

        @supports (padding: env(safe-area-inset-top)) {
          .safe-area-top {
            padding-top: calc(0.5rem + env(safe-area-inset-top));
          }
        }

        /* Animation fade-in */
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default MobileLayout;

