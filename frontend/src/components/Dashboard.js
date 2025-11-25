import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import Sidebar from './Sidebar';
import DashboardHome from './Dashboard/DashboardHome';
import VisitorList from './Visitors/VisitorList';
import MailList from './Mail/MailList';
import MissionList from './Missions/MissionList';
import Statistics from './Statistics/Statistics';
import Export from './Export/Export';
import Search from './Search/Search';
import UsersSupabase from './Users/UsersSupabase';
import EntitiesList from './Services/EntitiesList';
import Profil from './Profil';

const Dashboard = ({ session }) => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (session?.user) {
      setUser(session.user);
      fetchProfile(session.user.id);
    }
  }, [session]);

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.warn('Profile not found, using basic user data', error);
        // Si le profil n'existe pas, créer un profil basique avec les données de l'utilisateur
        if (error.code === 'PGRST116' || error.message?.includes('No rows')) {
          console.log('Attempting to create profile for user:', userId);
          try {
            const { data: userData } = await supabase.auth.getUser();
            if (userData?.user) {
              const { data: newProfile, error: createError } = await supabase
                .from('profiles')
                .insert([{
                  id: userId,
                  email: userData.user.email,
                  full_name: userData.user.user_metadata?.full_name || userData.user.email?.split('@')[0] || 'Utilisateur',
                  role: userData.user.user_metadata?.role || 'agent_accueil'
                }])
                .select()
                .single();

              if (!createError && newProfile) {
                setProfile(newProfile);
                console.log('Profile created successfully');
                return;
              }
            }
          } catch (createErr) {
            console.error('Error creating profile:', createErr);
          }
        }
        // Utiliser les données de base de l'utilisateur si le profil n'existe toujours pas
        setProfile(null);
      } else {
        setProfile(data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardHome profile={profile} />;
      case 'visiteurs':
        return <VisitorList profile={profile} />;
      case 'courriers':
        return <MailList profile={profile} />;
      case 'missions':
        return <MissionList profile={profile} />;
      case 'statistiques':
        return <Statistics />;
      case 'export':
        return <Export />;
      case 'recherche':
        return <Search />;
      case 'services':
        return <EntitiesList profile={profile} />;
      case 'administration':
      case 'administration-users':
        return <UsersSupabase profile={profile} />;
      case 'profil':
        return <Profil user={user} profile={profile} />;
      default:
        return <DashboardHome profile={profile} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background font-sans antialiased">
      <Sidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        onLogout={handleLogout}
        user={profile || user} // Use profile if available for better display name/role
      />
      <main className="flex-1 overflow-y-auto">{renderSection()}</main>
    </div>
  );
};

export default Dashboard;

