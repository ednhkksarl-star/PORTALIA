import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * Composant pour protéger les routes qui nécessitent une authentification
 * @param {Object} props
 * @param {Boolean} props.isAuthenticated - Si l'utilisateur est authentifié
 * @param {Boolean} props.loading - Si l'authentification est en cours de chargement
 * @param {React.ReactNode} props.children - Les composants enfants à afficher si authentifié
 * @param {String} props.redirectTo - URL de redirection si non authentifié (défaut: /login)
 */
const ProtectedRoute = ({
  isAuthenticated,
  loading,
  children,
  redirectTo = '/login',
}) => {
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto mb-4"></div>
          <div className="text-primary text-xl font-semibold">Chargement...</div>
          <p className="text-text-light mt-2">Vérification de votre session</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Sauvegarder la route demandée pour rediriger après login
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;

