import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * Composant pour les routes publiques (ex: login)
 * Redirige vers le dashboard si déjà authentifié
 * @param {Object} props
 * @param {Boolean} props.isAuthenticated - Si l'utilisateur est authentifié
 * @param {Boolean} props.loading - Si l'authentification est en cours de chargement
 * @param {React.ReactNode} props.children - Les composants enfants à afficher si non authentifié
 * @param {String} props.redirectTo - URL de redirection si authentifié (défaut: /)
 */
const PublicRoute = ({
  isAuthenticated,
  loading,
  children,
  redirectTo = '/',
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto mb-4"></div>
          <div className="text-primary text-xl font-semibold">Chargement...</div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
};

export default PublicRoute;

