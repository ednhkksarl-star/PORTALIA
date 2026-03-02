import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const Statistics = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalVisitors: 0,
    visitorsPresent: 0,
    visitorsDeparted: 0,
    visitorsExpected: 0,
    // totalMissions: 0,
    // missionsDraft: 0,
    // missionsApproved: 0,
    // missionsRejected: 0,
    totalAudiences: 0,
    audiencesPending: 0,
    audiencesConfirmed: 0,
    audiencesDeclined: 0,
    audiencesCheckedIn: 0,
    audiencesCompleted: 0,
    // totalProjects: 0,
    // projectsActive: 0,
    // projectsOnHold: 0,
    // projectsCompleted: 0,
    // projectsCancelled: 0,
    totalServices: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
    // Rafraîchir les stats toutes les 30 secondes
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);

      // Charger toutes les données en parallèle
      const [
        usersData,
        visitorsData,
        audiencesData,
        servicesData,
      ] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('visitors').select('status', { count: 'exact' }),
        supabase.from('audience_requests').select('status', { count: 'exact' }),
        // supabase.from('missions').select('status', { count: 'exact' }), // Module désactivé
        // supabase.from('projects').select('status', { count: 'exact' }), // Module désactivé
        supabase.from('entities').select('id', { count: 'exact', head: true }).eq('type', 'service'),
      ]);

      // Calculer les statistiques des visiteurs
      const visitors = visitorsData.data || [];
      const totalVisitors = visitorsData.count || visitors.length;
      const visitorsPresent = visitors.filter(v => v.status === 'present').length;
      const visitorsDeparted = visitors.filter(v => v.status === 'departed').length;
      const visitorsExpected = visitors.filter(v => v.status === 'expected').length;

      // Calculer les statistiques des audiences (remplace Missions)
      const audiences = audiencesData.data || [];
      const totalAudiences = audiencesData.count || audiences.length;
      const audiencesPending = audiences.filter(a => a.status === 'pending').length;
      const audiencesConfirmed = audiences.filter(a => a.status === 'confirmed').length;
      const audiencesDeclined = audiences.filter(a => a.status === 'declined').length;
      const audiencesCheckedIn = audiences.filter(a => a.status === 'checked_in').length;
      const audiencesCompleted = audiences.filter(a => a.status === 'completed').length;

      // Calculer les statistiques des missions (désactivé - conservé en commentaire)
      // const missions = missionsData.data || [];
      // const totalMissions = missionsData.count || missions.length;
      // const missionsDraft = missions.filter(m => m.status === 'draft').length;
      // const missionsApproved = missions.filter(m => m.status === 'approved').length;
      // const missionsRejected = missions.filter(m => m.status === 'rejected').length;

      // Calculer les statistiques des projets (désactivé - conservé en commentaire)
      // const projects = projectsData.data || [];
      // const totalProjects = projectsData.count || projects.length;
      // const projectsActive = projects.filter(p => p.status === 'active').length;
      // const projectsOnHold = projects.filter(p => p.status === 'on_hold').length;
      // const projectsCompleted = projects.filter(p => p.status === 'completed').length;
      // const projectsCancelled = projects.filter(p => p.status === 'cancelled').length;

      setStats({
        totalUsers: usersData.count || 0,
        totalVisitors: totalVisitors,
        visitorsPresent,
        visitorsDeparted,
        visitorsExpected,
        totalAudiences: totalAudiences,
        audiencesPending,
        audiencesConfirmed,
        audiencesDeclined,
        audiencesCheckedIn,
        audiencesCompleted,
        // totalProjects: totalProjects,
        // projectsActive,
        // projectsOnHold,
        // projectsCompleted,
        // projectsCancelled,
        totalServices: servicesData.count || 0,
      });
    } catch (error) {
      console.error('Erreur lors du chargement des statistiques:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 bg-background min-h-screen flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-4xl text-primary mb-4"></i>
          <p className="text-text-light">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  // Calculer les pourcentages
  const visitorsPresentPercent = stats.totalVisitors > 0 
    ? ((stats.visitorsPresent / stats.totalVisitors) * 100).toFixed(1) 
    : 0;
  const visitorsDepartedPercent = stats.totalVisitors > 0 
    ? ((stats.visitorsDeparted / stats.totalVisitors) * 100).toFixed(1) 
    : 0;

  return (
    <div className="p-8 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-text mb-8 flex items-center">
          <i className="fas fa-chart-bar mr-3 text-primary"></i>
          Statistiques
        </h1>

        {/* Cartes de statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Utilisateurs */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Utilisateurs</p>
                <p className="text-3xl font-bold text-primary">{stats.totalUsers}</p>
              </div>
              <i className="fas fa-users text-4xl text-primary opacity-20"></i>
            </div>
          </div>

          {/* Total Visiteurs */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Visiteurs</p>
                <p className="text-3xl font-bold text-blue-600">{stats.totalVisitors}</p>
              </div>
              <i className="fas fa-user-clock text-4xl text-blue-600 opacity-20"></i>
            </div>
          </div>

          {/* Visiteurs Présents */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Visiteurs Présents</p>
                <p className="text-3xl font-bold text-green-600">{stats.visitorsPresent}</p>
                <p className="text-xs text-gray-500 mt-1">{visitorsPresentPercent}%</p>
              </div>
              <i className="fas fa-user-check text-4xl text-green-600 opacity-20"></i>
            </div>
          </div>

          {/* Visiteurs Départis */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Visiteurs Départis</p>
                <p className="text-3xl font-bold text-orange-600">{stats.visitorsDeparted}</p>
                <p className="text-xs text-gray-500 mt-1">{visitorsDepartedPercent}%</p>
              </div>
              <i className="fas fa-user-times text-4xl text-orange-600 opacity-20"></i>
            </div>
          </div>

          {/* Audiences */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Audiences</p>
                <p className="text-3xl font-bold text-purple-600">{stats.totalAudiences}</p>
              </div>
              <i className="fas fa-handshake text-4xl text-purple-600 opacity-20"></i>
            </div>
          </div>

          {/* Total Projets (désactivé - conservé en commentaire) */}
          {/* <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Projets</p>
                <p className="text-3xl font-bold text-indigo-600">{stats.totalProjects}</p>
              </div>
              <i className="fas fa-project-diagram text-4xl text-indigo-600 opacity-20"></i>
            </div>
          </div> */}

          {/* Projets Terminés (désactivé - conservé en commentaire) */}
          {/* <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Projets Terminés</p>
                <p className="text-3xl font-bold text-green-600">{stats.projectsCompleted}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.totalProjects > 0 ? ((stats.projectsCompleted / stats.totalProjects) * 100).toFixed(1) : 0}%
                </p>
              </div>
              <i className="fas fa-check-double text-4xl text-green-600 opacity-20"></i>
            </div>
          </div> */}

          {/* Services */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Services</p>
                <p className="text-3xl font-bold text-pink-600">{stats.totalServices}</p>
              </div>
              <i className="fas fa-building text-4xl text-pink-600 opacity-20"></i>
            </div>
          </div>

          {/* Audiences En Attente */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Audiences En Attente</p>
                <p className="text-3xl font-bold text-yellow-600">{stats.audiencesPending}</p>
              </div>
              <i className="fas fa-clock text-4xl text-yellow-600 opacity-20"></i>
            </div>
          </div>

          {/* Audiences Reçues */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Audiences Reçues</p>
                <p className="text-3xl font-bold text-blue-600">{stats.audiencesCheckedIn}</p>
              </div>
              <i className="fas fa-user-check text-4xl text-blue-600 opacity-20"></i>
            </div>
          </div>
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Répartition des Visiteurs par Statut */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Répartition des Visiteurs</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Présents</span>
                  <span className="text-sm font-medium text-gray-700">{stats.visitorsPresent}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-600 h-4 rounded-full transition-all"
                    style={{ width: `${visitorsPresentPercent}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Départis</span>
                  <span className="text-sm font-medium text-gray-700">{stats.visitorsDeparted}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-orange-600 h-4 rounded-full transition-all"
                    style={{ width: `${visitorsDepartedPercent}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Attendus</span>
                  <span className="text-sm font-medium text-gray-700">{stats.visitorsExpected}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-blue-600 h-4 rounded-full transition-all"
                    style={{ width: `${stats.totalVisitors > 0 ? ((stats.visitorsExpected / stats.totalVisitors) * 100).toFixed(1) : 0}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Répartition des Audiences par Statut */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Répartition des Audiences</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Confirmées</span>
                  <span className="text-sm font-medium text-gray-700">{stats.audiencesConfirmed}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-600 h-4 rounded-full transition-all"
                    style={{ width: `${stats.totalAudiences > 0 ? ((stats.audiencesConfirmed / stats.totalAudiences) * 100).toFixed(1) : 0}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">En attente</span>
                  <span className="text-sm font-medium text-gray-700">{stats.audiencesPending}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-yellow-600 h-4 rounded-full transition-all"
                    style={{ width: `${stats.totalAudiences > 0 ? ((stats.audiencesPending / stats.totalAudiences) * 100).toFixed(1) : 0}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Reçues</span>
                  <span className="text-sm font-medium text-gray-700">{stats.audiencesCheckedIn}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-blue-600 h-4 rounded-full transition-all"
                    style={{ width: `${stats.totalAudiences > 0 ? ((stats.audiencesCheckedIn / stats.totalAudiences) * 100).toFixed(1) : 0}%` }}
                  ></div>
                </div>
              </div>
              {stats.audiencesDeclined > 0 && (
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-gray-700">Refusées</span>
                    <span className="text-sm font-medium text-gray-700">{stats.audiencesDeclined}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-red-600 h-4 rounded-full transition-all"
                      style={{ width: `${stats.totalAudiences > 0 ? ((stats.audiencesDeclined / stats.totalAudiences) * 100).toFixed(1) : 0}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Graphiques supplémentaires pour les projets (désactivé - conservé en commentaire) */}
        {/* <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Répartition des Projets</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Actifs</span>
                  <span className="text-sm font-medium text-gray-700">{stats.projectsActive}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-blue-600 h-4 rounded-full transition-all"
                    style={{ width: `${stats.totalProjects > 0 ? ((stats.projectsActive / stats.totalProjects) * 100).toFixed(1) : 0}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Terminés</span>
                  <span className="text-sm font-medium text-gray-700">{stats.projectsCompleted}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-600 h-4 rounded-full transition-all"
                    style={{ width: `${stats.totalProjects > 0 ? ((stats.projectsCompleted / stats.totalProjects) * 100).toFixed(1) : 0}%` }}
                  ></div>
                </div>
              </div>
              {stats.projectsOnHold > 0 && (
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-gray-700">En attente</span>
                    <span className="text-sm font-medium text-gray-700">{stats.projectsOnHold}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-yellow-600 h-4 rounded-full transition-all"
                      style={{ width: `${stats.totalProjects > 0 ? ((stats.projectsOnHold / stats.totalProjects) * 100).toFixed(1) : 0}%` }}
                    ></div>
                  </div>
                </div>
              )}
              {stats.projectsCancelled > 0 && (
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-gray-700">Annulés</span>
                    <span className="text-sm font-medium text-gray-700">{stats.projectsCancelled}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-red-600 h-4 rounded-full transition-all"
                      style={{ width: `${stats.totalProjects > 0 ? ((stats.projectsCancelled / stats.totalProjects) * 100).toFixed(1) : 0}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default Statistics;

