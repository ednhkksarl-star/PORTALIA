import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo-kinshasa.png';
import { isAdminRoleSync, isChefProtocoleRole, isAssistantVPMRole, isSecabRole, isDircabRole, fetchRoles, getRoleColor } from '../services/roleService';
import NotificationBadge from './Common/NotificationBadge';

const Sidebar = ({ activeSection, setActiveSection, onLogout, user }) => {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [rolesCache, setRolesCache] = useState([]);

  useEffect(() => {
    // Charger les rôles pour les vérifications
    fetchRoles().then(setRolesCache).catch(console.error);
  }, []);

  const menuItems = [
    { id: 'dashboard', icon: 'fa-chart-line', label: 'Tableau de bord' },
    { id: 'statistiques', icon: 'fa-chart-bar', label: 'Statistiques' },
    { id: 'audiences', icon: 'fa-handshake', label: 'Audiences' },
    { id: 'audiences-officielles', icon: 'fa-file-alt', label: 'Audiences Officielles', secabOrDircabOrAssistantOnly: true },
    { id: 'agenda-vpm', icon: 'fa-calendar-alt', label: 'Agenda', vpmTeamOnly: true },
    { id: 'visiteurs', icon: 'fa-user-clock', label: 'Visiteurs' },
    { id: 'messages-vpm', icon: 'fa-comments', label: 'Messages WhatsApp', assistantVPMOnly: true },
    { id: 'rappels-vpm', icon: 'fa-bell', label: 'Rappels VPM', assistantVPMOnly: true },
    { id: 'chat-vpm', icon: 'fa-comments', label: 'Échange VPM', vpmOrAssistantOnly: true },
    // { id: 'projets', icon: 'fa-project-diagram', label: 'Suivi de projets' }, // Module désactivé
    // { id: 'missions', icon: 'fa-briefcase', label: 'Ordres de Mission' }, // Module désactivé
    { id: 'export', icon: 'fa-file-export', label: 'Export' },
    { id: 'recherche', icon: 'fa-search', label: 'Rechercher' },
    { id: 'historique', icon: 'fa-history', label: 'Historique', historyOnly: true },
    { id: 'services', icon: 'fa-building', label: 'Services', adminOnly: true },
    { id: 'administration', icon: 'fa-cogs', label: 'Administration', adminOnly: true },
    { id: 'notifications', icon: 'fa-bell', label: 'Notifications' },
    { id: 'profil', icon: 'fa-user-circle', label: 'Mon Profil' },
  ].filter((item) => {
    if (item.adminOnly && !isAdminRoleSync(user?.role, rolesCache)) {
      return false;
    }
    if (item.historyOnly) {
      // Vérifier si l'utilisateur est admin, chef de protocole ou assistant VPM
      const isAdmin = isAdminRoleSync(user?.role, rolesCache);
      const isChefProtocole = isChefProtocoleRole(user?.role, rolesCache);
      const isAssistantVPM = isAssistantVPMRole(user?.role, rolesCache, user);
      if (!isAdmin && !isChefProtocole && !isAssistantVPM) {
        return false;
      }
    }
    if (item.vpmTeamOnly) {
      const roleCode = (user?.role || '').toLowerCase();
      const isAdmin = isAdminRoleSync(user?.role, rolesCache);
      const isAssistantVPM = isAssistantVPMRole(user?.role, rolesCache, user);
      const isParSec =
        roleCode.includes('parsec') || roleCode.includes('sec_particulier');
      // DirCab n'a pas accès à l'Agenda (réservé VPM / Assistant / ParSec)
      if (!isAdmin && !isAssistantVPM && !isParSec) {
        return false;
      }
    }
    if (item.assistantVPMOnly) {
      // Vérifier si l'utilisateur est assistant VPM ou chef de protocole
      const isAssistantVPM = isAssistantVPMRole(user?.role, rolesCache, user);
      const isChefProtocole = isChefProtocoleRole(user?.role, rolesCache);
      // Permettre l'accès à l'assistant VPM ET au chef de protocole
      if (!isAssistantVPM && !isChefProtocole) {
        return false;
      }
    }
    if (item.vpmOrAssistantOnly) {
      // Vérifier si l'utilisateur est VPM ou assistant VPM
      const isAdmin = isAdminRoleSync(user?.role, rolesCache);
      const isAssistantVPM = isAssistantVPMRole(user?.role, rolesCache, user);
      if (!isAdmin && !isAssistantVPM) {
        return false;
      }
    }
    if (item.secabOrDircabOnly) {
      const isSecab = isSecabRole(user?.role, rolesCache);
      const isDircab = isDircabRole(user?.role, rolesCache);
      if (!isSecab && !isDircab) {
        return false;
      }
    }
    if (item.secabOrDircabOrAssistantOnly) {
      const isSecab = isSecabRole(user?.role, rolesCache);
      const isDircab = isDircabRole(user?.role, rolesCache);
      const isAssistantVPM = isAssistantVPMRole(user?.role, rolesCache, user);
      if (!isSecab && !isDircab && !isAssistantVPM) {
        return false;
      }
    }
    return true;
  });

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  return (
    <aside className={`${isCollapsed ? 'w-20' : 'w-72'} bg-cardBg shadow-xl flex flex-col transition-all duration-300 ease-in-out relative`}>
      {/* Bouton de dépli/repli */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-6 bg-primary text-white w-6 h-6 rounded-full shadow-lg hover:bg-primary-dark transition-colors z-10 flex items-center justify-center"
        title={isCollapsed ? 'Déplier' : 'Replier'}
      >
        <i className={`fas fa-chevron-${isCollapsed ? 'right' : 'left'} text-xs`}></i>
      </button>

      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-center mb-4">
          <img
            src={logo}
            alt="Logo MISDAC"
            className={`${isCollapsed ? 'w-12 h-12' : 'w-20 h-20'} object-contain transition-all duration-300`}
          />
        </div>
        {!isCollapsed && (
          <>
            <h1 className="text-xl font-bold text-center text-primary">PORTALIA</h1>
            <p className="text-xs text-center text-text-light mt-1">
              Gestion d'accès du Cabinet
            </p>
          </>
        )}
      </div>

      {/* Informations utilisateur */}
      {user && (
        <div className={`px-4 py-4 border-b border-gray-200 bg-gray-50 ${isCollapsed ? 'px-2' : ''}`}>
          <div className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
            <div className={`${isCollapsed ? 'w-10 h-10' : 'w-12 h-12'} bg-primary rounded-full flex items-center justify-center text-white font-bold ${isCollapsed ? '' : 'mr-3'} transition-all duration-300`}>
              {(() => {
                // Générer les initiales depuis full_name ou email
                const fullName = user.full_name || '';
                if (fullName) {
                  const initials = fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .substring(0, 2);
                  return initials || 'U';
                }
                return user.email?.[0]?.toUpperCase() || 'U';
              })()}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {user.full_name || user.email?.split('@')[0] || 'Utilisateur'}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {user.email || ''}
                </p>
                {user.role && (
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${getRoleColor(user.role, rolesCache)}`}>
                    {user.role_label || user.role || 'Utilisateur'}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Menu de navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveSection(item.id);
              if (item.id === 'administration') {
                setAdminMenuOpen(!adminMenuOpen);
              }
            }}
            className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'px-6'} py-3 transition-colors relative ${activeSection === item.id
              ? 'bg-primary text-white'
              : 'text-text hover:bg-gray-100'
              }`}
            title={isCollapsed ? item.label : ''}
          >
            <div className="relative">
              <i className={`fas ${item.icon} ${isCollapsed ? 'text-lg' : 'mr-3'}`}></i>
              {item.id === 'notifications' && <NotificationBadge profile={user} className={activeSection === item.id ? 'bg-white text-primary' : ''} />}
            </div>
            {!isCollapsed && (
              <>
                <span className="text-sm font-medium">{item.label}</span>
                {item.id === 'administration' && (
                  <i className={`fas fa-chevron-${adminMenuOpen ? 'up' : 'down'} ml-auto text-xs`}></i>
                )}
              </>
            )}
          </button>
        ))}
        {/* Sous-menu Administration */}
        {!isCollapsed && adminMenuOpen && isAdminRoleSync(user?.role, rolesCache) && (
          <div className="bg-gray-50 border-t border-gray-200">
            <button
              onClick={() => setActiveSection('administration-users')}
              className={`w-full flex items-center px-6 pl-12 py-2 text-sm transition-colors ${activeSection === 'administration-users'
                  ? 'bg-primary text-white'
                  : 'text-text hover:bg-gray-100'
                }`}
            >
              <i className="fas fa-users mr-3 text-xs"></i>
              <span>Utilisateurs</span>
            </button>
            <button
              onClick={() => setActiveSection('administration-roles')}
              className={`w-full flex items-center px-6 pl-12 py-2 text-sm transition-colors ${activeSection === 'administration-roles'
                  ? 'bg-primary text-white'
                  : 'text-text hover:bg-gray-100'
                }`}
            >
              <i className="fas fa-user-tag mr-3 text-xs"></i>
              <span>Rôles</span>
            </button>
            <button
              onClick={() => setActiveSection('administration-entity-types')}
              className={`w-full flex items-center px-6 pl-12 py-2 text-sm transition-colors ${activeSection === 'administration-entity-types'
                  ? 'bg-primary text-white'
                  : 'text-text hover:bg-gray-100'
                }`}
            >
              <i className="fas fa-tags mr-3 text-xs"></i>
              <span>Types d'Entités</span>
            </button>
          </div>
        )}
      </nav>

      {/* Bouton de déconnexion */}
      <div className={`p-4 border-t border-gray-200 ${isCollapsed ? 'px-2' : ''}`}>
        <button
          onClick={handleLogout}
          className={`w-full bg-red-500 text-white ${isCollapsed ? 'py-2' : 'py-3'} rounded-lg hover:bg-red-600 transition-colors flex items-center ${isCollapsed ? 'justify-center' : 'justify-center'}`}
        >
          <i className={`fas fa-sign-out-alt ${isCollapsed ? '' : 'mr-2'}`}></i>
          {!isCollapsed && <span>Déconnexion</span>}
        </button>
      </div>

      {/* Footer */}
      {!isCollapsed && (
        <div className="p-4 text-center border-t border-gray-200">
          <p className="text-xs text-text-light">Version 1.0.0</p>
          <p className="text-xs text-text-light mt-1">© 2025 PORTALIA - Gestion d'accès du Cabinet</p>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
