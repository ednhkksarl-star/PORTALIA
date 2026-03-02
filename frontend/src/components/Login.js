import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { getDefaultSectionForRole } from '../hooks/useRoleRedirect';
import logo from '../assets/logo-kinshasa.png';
import ErrorModal from './Common/ErrorModal';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) throw error;

      if (data.user) {
        // Récupérer le profil pour déterminer la redirection
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        // Vérifier s'il y a une redirection demandée (depuis state ou URL)
        const from = location.state?.from?.pathname;
        
        if (from && from !== '/login') {
          navigate(from, { replace: true });
        } else {
          // Rediriger vers le dashboard avec la section par défaut selon le rôle
          const defaultSection = getDefaultSectionForRole(profileData?.role);
          navigate('/', { replace: true, state: { defaultSection } });
        }
      }
    } catch (err) {
        const msg = err.message || '';
        if (msg.includes('Invalid login credentials') || msg.includes('invalid_credentials')) {
          setError('Email ou mot de passe incorrect. Vérifiez vos identifiants.');
        } else {
          setError('Erreur de connexion : ' + err.message);
        }
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-primary to-primary-dark min-h-screen flex items-center justify-center font-sans">
      <div className="bg-cardBg rounded-2xl shadow-2xl p-10 w-full max-w-md animate-scale-in">
        <div className="flex justify-center mb-6">
          <img src={logo} alt="Logo" className="w-24 h-24 object-contain" />
        </div>

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-text mb-2">PORTALIA</h1>
          <p className="text-text-light text-sm mb-4">
            Gestion d'accès du Cabinet
          </p>
          <p className="text-xs text-text-light opacity-75">
            Portail de gestion des accès et des audiences pour les cabinets ministériels
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="login-email" className="block text-sm font-medium text-text mb-2">
              <i className="fas fa-envelope mr-1"></i> Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Entrez votre email"
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
              autoComplete="email"
              autoFocus
            />
          </div>

          <div className="mb-6">
            <label htmlFor="login-password" className="block text-sm font-medium text-text mb-2">
              <i className="fas fa-lock mr-1"></i> Mot de passe
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Entrez votre mot de passe"
                className="w-full px-4 py-3 pr-12 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 text-gray-600 hover:text-primary hover:bg-gray-100 rounded min-w-[2.5rem] flex items-center justify-center"
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-lg`} aria-hidden></i>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i> Connexion...
              </>
            ) : (
              <>
                <i className="fas fa-sign-in-alt mr-2"></i> Se Connecter
              </>
            )}
          </button>
        </form>

        <ErrorModal
          isOpen={!!error}
          title="Erreur de connexion"
          message={error}
          type="error"
          onClose={() => setError('')}
          buttonText="Fermer"
        />

        <div className="mt-8 text-center text-text-light">
          <p className="text-xs text-text-light mt-4">
            <i className="fas fa-shield-alt mr-2"></i>Accès sécurisé et crypté
          </p>
          <p className="text-xs text-text-light mt-2">© 2025 PORTALIA - Gestion d'accès du Cabinet - Tous droits réservés</p>
        </div>
      </div>
    </div>
  );
};

export default Login;

