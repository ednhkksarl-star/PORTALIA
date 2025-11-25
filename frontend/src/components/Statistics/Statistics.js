import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';

const Statistics = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalVisitors: 0,
    visitorsPresent: 0,
    visitorsDeparted: 0,
    visitorsExpected: 0,
    mailIncoming: 0,
    mailOutgoing: 0,
    mailRegistered: 0,
    mailProcessed: 0,
    mailInProgress: 0,
    mailRejected: 0,
    totalMissions: 0,
    missionsDraft: 0,
    missionsApproved: 0,
    missionsRejected: 0,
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
        mailData,
        missionsData,
        servicesData,
      ] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('visitors').select('status', { count: 'exact' }),
        supabase.from('mail_entries').select('type, status', { count: 'exact' }),
        supabase.from('missions').select('status', { count: 'exact' }),
        supabase.from('entities').select('id', { count: 'exact', head: true }).eq('type', 'service'),
      ]);

      // Calculer les statistiques des visiteurs
      const visitors = visitorsData.data || [];
      const totalVisitors = visitorsData.count || visitors.length;
      const visitorsPresent = visitors.filter(v => v.status === 'present').length;
      const visitorsDeparted = visitors.filter(v => v.status === 'departed').length;
      const visitorsExpected = visitors.filter(v => v.status === 'expected').length;

      // Calculer les statistiques des courriers
      const mail = mailData.data || [];
      const totalMail = mailData.count || mail.length;
      const mailIncoming = mail.filter(m => m.type === 'incoming').length;
      const mailOutgoing = mail.filter(m => m.type === 'outgoing').length;
      const mailRegistered = mail.filter(m => m.status === 'registered').length;
      const mailProcessed = mail.filter(m => m.status === 'processed').length;
      const mailInProgress = mail.filter(m => m.status === 'in_progress').length;
      const mailRejected = mail.filter(m => m.status === 'rejected').length;

      // Calculer les statistiques des missions
      const missions = missionsData.data || [];
      const totalMissions = missionsData.count || missions.length;
      const missionsDraft = missions.filter(m => m.status === 'draft').length;
      const missionsApproved = missions.filter(m => m.status === 'approved').length;
      const missionsRejected = missions.filter(m => m.status === 'rejected').length;

      setStats({
        totalUsers: usersData.count || 0,
        totalVisitors: totalVisitors,
        visitorsPresent,
        visitorsDeparted,
        visitorsExpected,
        mailIncoming,
        mailOutgoing,
        mailRegistered,
        mailProcessed,
        mailInProgress,
        mailRejected,
        totalMissions: totalMissions,
        missionsDraft,
        missionsApproved,
        missionsRejected,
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
  const mailProcessedPercent = (stats.mailIncoming + stats.mailOutgoing) > 0 
    ? ((stats.mailProcessed / (stats.mailIncoming + stats.mailOutgoing)) * 100).toFixed(1) 
    : 0;
  const mailInProgressPercent = (stats.mailIncoming + stats.mailOutgoing) > 0 
    ? ((stats.mailInProgress / (stats.mailIncoming + stats.mailOutgoing)) * 100).toFixed(1) 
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

          {/* Courriers Entrants */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Courriers Entrants</p>
                <p className="text-3xl font-bold text-purple-600">{stats.mailIncoming}</p>
              </div>
              <i className="fas fa-inbox text-4xl text-purple-600 opacity-20"></i>
            </div>
          </div>

          {/* Courriers Sortants */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Courriers Sortants</p>
                <p className="text-3xl font-bold text-indigo-600">{stats.mailOutgoing}</p>
              </div>
              <i className="fas fa-paper-plane text-4xl text-indigo-600 opacity-20"></i>
            </div>
          </div>

          {/* Missions */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Missions</p>
                <p className="text-3xl font-bold text-teal-600">{stats.totalMissions}</p>
              </div>
              <i className="fas fa-briefcase text-4xl text-teal-600 opacity-20"></i>
            </div>
          </div>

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

          {/* Répartition des Courriers par Statut */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Répartition des Courriers</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Traités</span>
                  <span className="text-sm font-medium text-gray-700">{stats.mailProcessed}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-600 h-4 rounded-full transition-all"
                    style={{ width: `${mailProcessedPercent}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">En Cours</span>
                  <span className="text-sm font-medium text-gray-700">{stats.mailInProgress}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-yellow-600 h-4 rounded-full transition-all"
                    style={{ width: `${mailInProgressPercent}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-gray-700">Enregistrés</span>
                  <span className="text-sm font-medium text-gray-700">{stats.mailRegistered}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-blue-600 h-4 rounded-full transition-all"
                    style={{ width: `${(stats.mailIncoming + stats.mailOutgoing) > 0 ? ((stats.mailRegistered / (stats.mailIncoming + stats.mailOutgoing)) * 100).toFixed(1) : 0}%` }}
                  ></div>
                </div>
              </div>
              {stats.mailRejected > 0 && (
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-gray-700">Rejetés</span>
                    <span className="text-sm font-medium text-gray-700">{stats.mailRejected}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-red-600 h-4 rounded-full transition-all"
                      style={{ width: `${(stats.mailIncoming + stats.mailOutgoing) > 0 ? ((stats.mailRejected / (stats.mailIncoming + stats.mailOutgoing)) * 100).toFixed(1) : 0}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Statistics;

