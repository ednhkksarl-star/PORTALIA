import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/logo-kinshasa.png';
import {
  isAdminRoleSync,
  isChefProtocoleRole,
  isAssistantVPMRole,
  isSecabRole,
  isDircabRole,
  getRoleColor,
} from '../../services/roleService';
import NotificationBadge from '../Common/NotificationBadge';

/**
 * Navigation en haut pour tablette (style Android natif)
 * Barre d'outils avec menu hamburger et navigation par onglets
 */
const TabletTopNav = ({ activeSection, setActiveSection, onLogout, user }) => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const menuItems = [
    { id: 'dashboard', icon: 'fa-home', label: 'Accueil' },
    { id: 'audiences', icon: 'fa-handshake', label: 'Audiences' },
    { id: 'audiences-officielles', icon: 'fa-file-alt', label: 'Audiences Officielles', secabOrDircabOrAssistantOnly: true },
    { id: 'agenda-vpm', icon: 'fa-calendar-alt', label: 'Agenda', vpmTeamOnly: true },
    { id: 'visiteurs', icon: 'fa-users', label: 'Visiteurs' },
    { id: 'messages-vpm', icon: 'fa-comments', label: 'Messages', assistantVPMOnly: true },
    { id: 'rappels-vpm', icon: 'fa-bell', label: 'Rappels', assistantVPMOnly: true },
    { id: 'chat-vpm', icon: 'fa-comments', label: 'Échange VPM', vpmOrAssistantOnly: true },
    { id: 'statistiques', icon: 'fa-chart-bar', label: 'Statistiques', adminOrAssistantOrParSecOnly: true },
    { id: 'export', icon: 'fa-file-export', label: 'Export', adminOrAssistantOrParSecOnly: true },
    { id: 'recherche', icon: 'fa-search', label: 'Rechercher' },
    { id: 'historique', icon: 'fa-history', label: 'Historique', adminOrAssistantOrParSecOnly: true },
    { id: 'notifications', icon: 'fa-bell', label: 'Notifications' },
    { id: 'services', icon: 'fa-building', label: 'Services', adminOnly: true },
    { id: 'administration-users', icon: 'fa-users', label: 'Utilisateurs', adminOnly: true },
    { id: 'administration-roles', icon: 'fa-user-tag', label: 'Rôles', adminOnly: true },
    { id: 'administration-entity-types', icon: 'fa-tags', label: 'Types d\'Entités', adminOnly: true },
    { id: 'profil', icon: 'fa-user', label: 'Profil' },
  ];

  const shouldShowItem = (item) => {
    if (!user?.role) return false;
    
    const roleCode = (user?.role || '').toLowerCase();
    const isAdmin = isAdminRoleSync(user.role);
    const isAssistantVPM = isAssistantVPMRole(user.role, null, user);
    const isDirCab = roleCode.includes('directeur') || roleCode.includes('dircab');
    const isParSec = roleCode.includes('parsec') || roleCode.includes('sec_particulier');
    
    if (item.adminOnly && !isAdmin) return false;
    if (item.adminOrAssistantOrParSecOnly && !isAdmin && !isAssistantVPM && !isParSec) return false;
    if (item.vpmTeamOnly) {
      // DirCab n'a pas accès à l'Agenda (réservé VPM / Assistant / ParSec)
      if (!isAdmin && !isAssistantVPM && !isParSec) return false;
    }
    if (item.assistantVPMOnly) {
      const isChefProtocole = isChefProtocoleRole(user?.role);
      // Permettre l'accès à l'assistant VPM ET au chef de protocole
      if (!isAssistantVPM && !isChefProtocole) return false;
    }
    if (item.vpmOrAssistantOnly) {
      if (!isAdmin && !isAssistantVPM) return false;
    }
    if (item.secabOrDircabOnly) {
      const isSecab = isSecabRole(user.role);
      const isDircab = isDircabRole(user.role);
      if (!isSecab && !isDircab) return false;
    }
    if (item.secabOrDircabOrAssistantOnly) {
      const isSecab = isSecabRole(user.role);
      const isDircab = isDircabRole(user.role);
      const isAssistantVPM = isAssistantVPMRole(user.role, null, user);
      if (!isSecab && !isDircab && !isAssistantVPM) return false;
    }
    
    return true;
  };

  const filteredItems = menuItems.filter(shouldShowItem);
  
  // Items principaux pour la barre de navigation (premiers 5)
  const mainNavItems = filteredItems.slice(0, 5);
  // Items restants pour le menu
  const menuNavItems = filteredItems.slice(5);

  const handleItemClick = (sectionId) => {
    setActiveSection(sectionId);
    setIsMenuOpen(false);
  };

  return (
    <>
      {/* Top Navigation Bar - Style Android Material Design */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200 shadow-sm safe-area-top">
        <div className="flex items-center h-14 px-2 sm:px-4 min-w-0">
          {/* Logo et titre */}
          <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
            <img src={logo} alt="PORTALIA" className="h-7 w-7 sm:h-8 sm:w-8 object-contain" />
            <span className="font-semibold text-gray-800 hidden lg:block text-sm sm:text-base">PORTALIA</span>
          </div>

          {/* Navigation principale (onglets) */}
          <div className="flex-1 flex items-center space-x-1 overflow-x-auto scrollbar-hide px-2 sm:px-4 min-w-0">
            {mainNavItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                className={`flex items-center space-x-1 sm:space-x-2 px-2 sm:px-4 py-2 rounded-lg transition-colors whitespace-nowrap flex-shrink-0 relative ${
                  activeSection === item.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <div className="relative">
                  <i className={`fas ${item.icon} text-xs sm:text-sm`}></i>
                  {item.id === 'notifications' && <NotificationBadge profile={user} />}
                </div>
                <span className="text-xs sm:text-sm font-medium hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>

          {/* Menu et profil */}
          <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
            {/* Bouton menu pour plus d'options */}
            {menuNavItems.length > 0 && (
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-1.5 sm:p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors relative flex-shrink-0"
                aria-label="Plus d'options"
              >
                <i className="fas fa-ellipsis-v text-sm sm:text-base"></i>
                {isMenuOpen && (
                  <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50 max-h-[80vh] overflow-y-auto">
                    {menuNavItems.map((item, index) => {
                      // Grouper les items d'administration
                      const isAdminItem = item.id.startsWith('administration-');
                      const isFirstAdminItem = isAdminItem && !menuNavItems.find((i, idx) => i.id.startsWith('administration-') && idx < index);
                      
                      return (
                        <div key={item.id}>
                          {isFirstAdminItem && (
                            <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase border-b border-gray-200 bg-gray-50">
                              Administration
                            </div>
                          )}
                          <button
                            onClick={() => handleItemClick(item.id)}
                            className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                              activeSection === item.id
                                ? 'bg-primary/10 text-primary'
                                : 'text-gray-700 hover:bg-gray-50'
                            } ${isAdminItem ? 'pl-8' : ''}`}
                          >
                            <i className={`fas ${item.icon} w-5 text-center`}></i>
                            <span className="font-medium">{item.label}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </button>
            )}

            {/* Avatar utilisateur */}
            <div className="relative flex-shrink-0">
              <button
                onClick={() => handleItemClick('profil')}
                className="flex items-center space-x-1 sm:space-x-2 px-1.5 sm:px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Profil"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-user text-primary text-xs sm:text-sm"></i>
                </div>
                <span className="text-xs sm:text-sm font-medium text-gray-700 hidden xl:block truncate max-w-[120px]">
                  {user?.full_name || user?.email?.split('@')[0] || 'Utilisateur'}
                </span>
              </button>
            </div>

            {/* Bouton déconnexion */}
            <button
              onClick={onLogout}
              className="p-1.5 sm:p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              title="Déconnexion"
              aria-label="Déconnexion"
            >
              <i className="fas fa-sign-out-alt text-sm sm:text-base"></i>
            </button>
          </div>
        </div>
      </nav>

      {/* Overlay pour fermer le menu */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setIsMenuOpen(false)}
        ></div>
      )}

      {/* Styles pour safe area (notch) */}
      <style jsx>{`
        .safe-area-top {
          padding-top: env(safe-area-inset-top);
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        
        /* Prévenir le chevauchement sur petits écrans */
        @media (max-width: 640px) {
          nav {
            min-height: 56px;
          }
          
          nav > div {
            gap: 0.25rem;
          }
        }
        
        /* Assurer que les boutons ne débordent pas */
        nav button {
          min-width: auto;
        }
      `}</style>
    </>
  );
};

export default TabletTopNav;

