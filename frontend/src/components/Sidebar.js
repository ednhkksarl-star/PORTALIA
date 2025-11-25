import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo-kinshasa.png';

const Sidebar = ({ activeSection, setActiveSection, onLogout, user }) => {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const [adminMenuOpen, setAdminMenuOpen] = useState(false);

  const menuItems = [
    { id: 'dashboard', icon: 'fa-chart-line', label: 'Tableau de bord' },
    { id: 'statistiques', icon: 'fa-chart-bar', label: 'Statistiques' },
    { id: 'visiteurs', icon: 'fa-user-clock', label: 'Visiteurs' },
    { id: 'courriers', icon: 'fa-envelope', label: 'Courriers' },
    { id: 'missions', icon: 'fa-briefcase', label: 'Ordres de Mission' },
    { id: 'export', icon: 'fa-file-export', label: 'Export' },
    { id: 'recherche', icon: 'fa-search', label: 'Rechercher' },
    { id: 'services', icon: 'fa-building', label: 'Services', adminOnly: true },
    { id: 'administration', icon: 'fa-cogs', label: 'Administration', adminOnly: true },
    { id: 'profil', icon: 'fa-user-circle', label: 'Mon Profil' },
  ].filter((item) => {
    if (item.adminOnly && user?.role !== 'admin_national' && user?.role !== 'admin_provincial') {
      return false;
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
            <h1 className="text-xl font-bold text-center text-primary">CorviaX</h1>
            <p className="text-xs text-center text-text-light mt-1">
              Ministère de l'Intérieur, Sécurité, Décentralisation et Affaires Coutumières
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
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                    user.role === 'admin_national' || user.role === 'admin_provincial'
                      ? 'bg-purple-100 text-purple-700'
                      : user.role === 'chef_service'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-green-100 text-green-700'
                  }`}>
                    {user.role === 'admin_national' ? 'Admin National' :
                     user.role === 'admin_provincial' ? 'Admin Provincial' :
                     user.role === 'chef_service' ? 'Chef Service' :
                     user.role === 'agent_accueil' ? 'Agent Accueil' :
                     user.role === 'agent_courrier' ? 'Agent Courrier' :
                     user.role || 'Utilisateur'}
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
            className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'px-6'} py-3 transition-colors ${activeSection === item.id
                ? 'bg-primary text-white'
                : 'text-text hover:bg-gray-100'
              }`}
            title={isCollapsed ? item.label : ''}
          >
            <i className={`fas ${item.icon} ${isCollapsed ? 'text-lg' : 'mr-3'}`}></i>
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
        {!isCollapsed && adminMenuOpen && (user?.role === 'admin_national' || user?.role === 'admin_provincial') && (
          <div className="bg-gray-50 border-t border-gray-200">
            <button
              onClick={() => setActiveSection('administration-users')}
              className={`w-full flex items-center px-6 pl-12 py-2 text-sm transition-colors ${
                activeSection === 'administration-users'
                  ? 'bg-primary text-white'
                  : 'text-text hover:bg-gray-100'
              }`}
            >
              <i className="fas fa-users mr-3 text-xs"></i>
              <span>Utilisateurs</span>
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
          <p className="text-xs text-text-light mt-1">© 2025 MISDAC - RD Congo</p>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
