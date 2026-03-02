import React, { useState, useEffect } from 'react';

/**
 * Layout optimisé pour tablettes avec apparence native
 * Inclut : pull-to-refresh, gestion des gestures, responsive design
 */
const TabletLayout = ({ children }) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [touchStart, setTouchStart] = useState(0);

  // Détection du type d'appareil
  const [deviceType, setDeviceType] = useState('desktop');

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

  // Pull to refresh pour appareils tactiles
  const handleTouchStart = (e) => {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    if (scrollTop === 0) {
      setTouchStart(e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e) => {
    if (touchStart === 0) return;

    const touchCurrent = e.touches[0].clientY;
    const distance = touchCurrent - touchStart;

    if (distance > 0 && distance < 150) {
      setPullDistance(distance);
    }
  };

  const handleTouchEnd = async () => {
    if (pullDistance > 80) {
      setIsRefreshing(true);
      // Simuler un refresh
      await new Promise((resolve) => setTimeout(resolve, 1000));
      window.location.reload();
    }

    setPullDistance(0);
    setTouchStart(0);
    setIsRefreshing(false);
  };

  return (
    <div
      className="tablet-layout min-h-screen bg-background"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Indicateur de pull-to-refresh */}
      {pullDistance > 0 && (
        <div
          className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center transition-all duration-200"
          style={{
            height: `${Math.min(pullDistance, 80)}px`,
            opacity: pullDistance / 80,
          }}
        >
          <div className="bg-white rounded-full shadow-lg p-3">
            {isRefreshing ? (
              <i className="fas fa-spinner fa-spin text-primary text-xl"></i>
            ) : (
              <i
                className="fas fa-arrow-down text-primary text-xl"
                style={{
                  transform: `rotate(${Math.min((pullDistance / 80) * 180, 180)}deg)`,
                  transition: 'transform 0.2s',
                }}
              ></i>
            )}
          </div>
        </div>
      )}

      {/* Contenu principal */}
      <div
        className="tablet-layout-content"
        style={{
          transform: pullDistance > 0 ? `translateY(${pullDistance}px)` : 'none',
          transition: pullDistance === 0 ? 'transform 0.3s ease-out' : 'none',
        }}
      >
        {children}
      </div>

      {/* Styles CSS additionnels pour le scroll et les transitions */}
      <style jsx>{`
        .tablet-layout {
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: contain;
        }

        .tablet-layout-content {
          will-change: transform;
        }

        /* Amélioration du scroll pour tablettes */
        @media (min-width: 768px) and (max-width: 1024px) {
          .tablet-layout {
            font-size: 16px;
          }

          /* Touch targets optimisés pour tablettes (min 44x44px) */
          button,
          a,
          input,
          select,
          textarea {
            min-height: 44px;
            min-width: 44px;
          }
        }

        /* Optimisation pour mobiles */
        @media (max-width: 767px) {
          .tablet-layout {
            font-size: 14px;
          }

          /* Touch targets encore plus grands pour smartphones */
          button,
          a {
            min-height: 48px;
            min-width: 48px;
          }
        }

        /* Animations fluides */
        * {
          -webkit-tap-highlight-color: transparent;
          -webkit-touch-callout: none;
        }

        /* Amélioration des transitions */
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
      `}</style>
    </div>
  );
};

export default TabletLayout;

