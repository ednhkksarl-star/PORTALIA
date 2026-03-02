import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import MobileLayout from './Layout/MobileLayout';
import DashboardHome from './Dashboard/DashboardHome';
import VisitorList from './Visitors/VisitorList';
// import ProjectList from './Projects/ProjectList'; // Module désactivé
// import MissionList from './Missions/MissionList'; // Module désactivé
import Statistics from './Statistics/Statistics';
import Export from './Export/Export';
import Search from './Search/Search';
import UsersSupabase from './Users/UsersSupabase';
import EntitiesList from './Services/EntitiesList';
import EntityTypesList from './Services/EntityTypesList';
import RolesList from './Services/RolesList';
import Profil from './Profil';
import AudienceList from './Audiences/AudienceList';
import OfficialAudiencesList from './Audiences/OfficialAudiencesList';
import History from './History/History';
import AssistantMessageReview from './Audiences/AssistantMessageReview';
import VPMReminder from './Audiences/VPMReminder';
import VPMAssistantChat from './Audiences/VPMAssistantChat';
import NotificationCenter from './Notifications/NotificationCenter';
import VPMAgenda from './Agenda/VPMAgenda';

const Dashboard = ({ session, profile: initialProfile, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState(() => {
    // Initialiser avec la section par défaut depuis le state de navigation
    return location.state?.defaultSection || location.state?.activeSection || 'dashboard';
  });
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(initialProfile);

  useEffect(() => {
    if (session?.user) {
      setUser(session.user);
    }
    if (initialProfile) {
      setProfile(initialProfile);
    }
  }, [session, initialProfile]);

  // Mettre à jour la section active si elle change dans le state de navigation
  useEffect(() => {
    if (location.state?.activeSection) {
      setActiveSection(location.state.activeSection);
    } else if (location.state?.defaultSection) {
      setActiveSection(location.state.defaultSection);
    }
  }, [location.state]);



  const handleLogout = async () => {
    try {
      await onLogout();
      // Utiliser navigate au lieu de window.location.href pour éviter le double rafraîchissement
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      // En cas d'erreur, utiliser navigate aussi
      navigate('/login', { replace: true });
    }
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardHome profile={profile} />;
      case 'audiences':
        return <AudienceList profile={profile} />;
      case 'audiences-officielles':
        return <OfficialAudiencesList profile={profile} />;
      case 'agenda-vpm':
        return <VPMAgenda profile={profile} />;
      case 'visiteurs':
        return <VisitorList profile={profile} />;
      // case 'projets':
      //   return <ProjectList profile={profile} />; // Module désactivé
      // case 'missions':
      //   return <MissionList profile={profile} />; // Module désactivé
      case 'statistiques':
        return <Statistics />;
      case 'export':
        return <Export profile={profile} />;
      case 'recherche':
        return <Search profile={profile} />;
      case 'historique':
        return <History profile={profile} />;
      case 'messages-vpm':
        return <AssistantMessageReview profile={profile} />;
      case 'rappels-vpm':
        return <VPMReminder profile={profile} />;
      case 'chat-vpm':
        return <VPMAssistantChat profile={profile} />;
      case 'services':
        return <EntitiesList profile={profile} />;
      case 'administration':
      case 'administration-users':
        return <UsersSupabase profile={profile} />;
      case 'administration-roles':
        return <RolesList profile={profile} />;
      case 'administration-entity-types':
        return <EntityTypesList profile={profile} />;
      case 'notifications':
        return <NotificationCenter profile={profile} />;
      case 'profil':
        return <Profil user={user} profile={profile} />;
      default:
        return <DashboardHome profile={profile} />;
    }
  };

  return (
    <MobileLayout
      activeSection={activeSection}
      setActiveSection={setActiveSection}
      onLogout={handleLogout}
      user={profile || user}
    >
      {renderSection()}
    </MobileLayout>
  );
};

export default Dashboard;

