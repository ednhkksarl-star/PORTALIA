import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { initializeRolesCache } from './services/roleService';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import PublicAudienceForm from './components/Audiences/PublicAudienceForm';
import PWAInstallPrompt from './components/PWAInstallPrompt';

function AppContent() {
  const { session, profile, loading, logout } = useAuth();
  const isAuthenticated = !!session;

  return (
    <Routes>
      {/* Route publique : formulaire de demande d'audience */}
      <Route path="/public" element={<PublicAudienceForm />} />

      {/* Route de connexion : redirige vers dashboard si déjà connecté */}
      <Route
        path="/login"
        element={
          <PublicRoute isAuthenticated={isAuthenticated} loading={loading}>
            <Login />
          </PublicRoute>
        }
      />

      {/* Routes protégées : nécessitent une authentification */}
      <Route
        path="/*"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated} loading={loading}>
            <Dashboard session={session} profile={profile} onLogout={logout} />
          </ProtectedRoute>
        }
      />

      {/* Redirection par défaut */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  React.useEffect(() => {
    // Initialiser le cache des rôles au démarrage
    initializeRolesCache();
  }, []);

  return (
    <Router>
      <AppContent />
      <PWAInstallPrompt />
    </Router>
  );
}

export default App;
