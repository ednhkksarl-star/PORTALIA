import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
 * Navigation en bas de l'écran pour mobile (style Android natif)
 * Affiche les sections principales avec icônes
 */
const MobileBottomNav = ({ activeSection, setActiveSection, user }) => {
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Menu items principaux pour mobile (limité à 5 items max pour la bottom nav)
  const mainMenuItems = [
    { id: 'dashboard', icon: 'fa-home', label: 'Accueil' },
    { id: 'audiences', icon: 'fa-handshake', label: 'Audiences' },
    { id: 'visiteurs', icon: 'fa-users', label: 'Visiteurs' },
    { id: 'notifications', icon: 'fa-bell', label: 'Notifications' },
    { id: 'profil', icon: 'fa-user', label: 'Profil' },
  ];

  // Menu items secondaires (affichés dans un drawer)
  const secondaryMenuItems = [
    { id: 'statistiques', icon: 'fa-chart-bar', label: 'Statistiques', adminOrAssistantOrParSecOnly: true },
    { id: 'audiences-officielles', icon: 'fa-file-alt', label: 'Audiences Officielles', secabOrDircabOrAssistantOnly: true },
    { id: 'agenda-vpm', icon: 'fa-calendar-alt', label: 'Agenda', vpmTeamOnly: true },
    { id: 'messages-vpm', icon: 'fa-comments', label: 'Messages', assistantVPMOnly: true },
    { id: 'rappels-vpm', icon: 'fa-bell', label: 'Rappels', assistantVPMOnly: true },
    { id: 'chat-vpm', icon: 'fa-comments', label: 'Échange VPM', vpmOrAssistantOnly: true },
    { id: 'export', icon: 'fa-file-export', label: 'Export', adminOrAssistantOrParSecOnly: true },
    { id: 'recherche', icon: 'fa-search', label: 'Rechercher' },
    { id: 'historique', icon: 'fa-history', label: 'Historique', adminOrAssistantOrParSecOnly: true },
    { id: 'services', icon: 'fa-building', label: 'Services', adminOnly: true },
    { id: 'administration-users', icon: 'fa-users', label: 'Utilisateurs', adminOnly: true },
    { id: 'administration-roles', icon: 'fa-user-tag', label: 'Rôles', adminOnly: true },
    { id: 'administration-entity-types', icon: 'fa-tags', label: 'Types d\'Entités', adminOnly: true },
  ];

  const handleItemClick = (sectionId) => {
    setActiveSection(sectionId);
    setIsDrawerOpen(false);
  };

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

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

  const filteredMainItems = mainMenuItems.filter(shouldShowItem);
  const filteredSecondaryItems = secondaryMenuItems.filter(shouldShowItem);

  return (
    <>
      {/* Bottom Navigation Bar - Style Android Material Design */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg safe-area-bottom">
        <div className="flex items-center justify-around h-16 px-2">
          {filteredMainItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className={`flex flex-col items-center justify-center flex-1 h-full space-y-1 transition-colors relative ${
                activeSection === item.id
                  ? 'text-primary'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="relative">
                <i className={`fas ${item.icon} text-xl ${activeSection === item.id ? 'scale-110' : ''} transition-transform`}></i>
                {item.id === 'notifications' && <NotificationBadge profile={user} />}
              </div>
              <span className="text-xs font-medium">{item.label}</span>
              {activeSection === item.id && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-primary rounded-t-full"></div>
              )}
            </button>
          ))}
          
          {/* Bouton Menu pour afficher plus d'options */}
          {filteredSecondaryItems.length > 0 && (
            <button
              onClick={toggleDrawer}
              className="flex flex-col items-center justify-center flex-1 h-full space-y-1 text-gray-500 hover:text-gray-700 transition-colors"
            >
              <i className="fas fa-ellipsis-h text-xl"></i>
              <span className="text-xs font-medium">Plus</span>
            </button>
          )}
        </div>
      </nav>

      {/* Drawer latéral pour les options supplémentaires (style Android) */}
      <div
        className={`fixed top-0 left-0 bottom-0 w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header du drawer */}
        <div className="bg-gradient-to-r from-primary to-teal-600 text-white p-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Menu</h2>
          <button
            onClick={toggleDrawer}
            className="text-white/80 hover:text-white transition-colors"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Liste des options */}
        <div className="overflow-y-auto h-full pb-20">
          {filteredSecondaryItems.map((item, index) => {
            // Grouper les items d'administration
            const isAdminItem = item.id.startsWith('administration-');
            const isFirstAdminItem = isAdminItem && !filteredSecondaryItems.find((i, idx) => i.id.startsWith('administration-') && idx < index);
            
            return (
              <div key={item.id}>
                {isFirstAdminItem && (
                  <div className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                    Administration
                  </div>
                )}
                <button
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center space-x-4 px-4 py-4 text-left transition-colors ${
                    activeSection === item.id
                      ? 'bg-primary/10 text-primary border-r-4 border-primary'
                      : 'text-gray-700 hover:bg-gray-50'
                  } ${isAdminItem ? 'pl-8' : ''}`}
                >
                  <i className={`fas ${item.icon} text-xl w-6 text-center`}></i>
                  <span className="font-medium">{item.label}</span>
                  {activeSection === item.id && (
                    <i className="fas fa-check text-primary ml-auto"></i>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Overlay pour fermer le drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={toggleDrawer}
        ></div>
      )}

      {/* Styles pour safe area (notch des téléphones) */}
      <style jsx>{`
        .safe-area-bottom {
          padding-bottom: env(safe-area-inset-bottom);
        }
      `}</style>
    </>
  );
};

export default MobileBottomNav;

