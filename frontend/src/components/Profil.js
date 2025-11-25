import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';

const Profil = ({ user: initialUser, profile: initialProfile }) => {
  const [profile, setProfile] = useState(initialProfile);
  const [entity, setEntity] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
      if (initialProfile.entity_id) {
        fetchEntity(initialProfile.entity_id);
      }
    } else if (initialUser) {
      fetchProfile(initialUser.id);
    } else {
      fetchCurrentUserProfile();
    }
  }, [initialProfile, initialUser]);

  const fetchCurrentUserProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        fetchProfile(user.id);
      }
    } catch (error) {
      console.error('Error getting current user:', error);
    }
  };

  const fetchProfile = async (userId) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*, entity:entity_id(id, name, type)')
        .eq('id', userId)
        .single();

      if (error) throw error;

      setProfile(data);
      if (data.entity) {
        setEntity(data.entity);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setMessage({
        type: 'error',
        text: 'Erreur lors du chargement du profil',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchEntity = async (entityId) => {
    try {
      const { data, error } = await supabase
        .from('entities')
        .select('*')
        .eq('id', entityId)
        .single();

      if (!error && data) {
        setEntity(data);
      }
    } catch (error) {
      console.error('Error fetching entity:', error);
    }
  };

  const getRoleLabel = (role) => {
    const roleLabels = {
      admin_national: 'Administrateur National',
      admin_provincial: 'Administrateur Provincial',
      chef_service: 'Chef de Service',
      agent_accueil: 'Agent d\'Accueil',
      agent_courrier: 'Agent Courrier',
      securite: 'Sécurité',
      dpo: 'DPO (Protection des Données)',
      auditeur: 'Auditeur',
    };
    return roleLabels[role] || role || 'Utilisateur';
  };

  const getRoleColor = (role) => {
    const roleColors = {
      admin_national: 'bg-purple-100 text-purple-800',
      admin_provincial: 'bg-indigo-100 text-indigo-800',
      chef_service: 'bg-blue-100 text-blue-800',
      agent_accueil: 'bg-green-100 text-green-800',
      agent_courrier: 'bg-yellow-100 text-yellow-800',
      securite: 'bg-red-100 text-red-800',
      dpo: 'bg-teal-100 text-teal-800',
      auditeur: 'bg-orange-100 text-orange-800',
    };
    return roleColors[role] || 'bg-gray-100 text-gray-800';
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({
        type: 'error',
        text: 'Les mots de passe ne correspondent pas',
      });
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setMessage({
        type: 'error',
        text: 'Le mot de passe doit contenir au moins 6 caractères',
      });
      return;
    }

    setLoading(true);
    try {
      // Mettre à jour le mot de passe via Supabase Auth
      const { error: updateError } = await supabase.auth.updateUser({
        password: passwordData.newPassword,
      });

      if (updateError) throw updateError;

      setMessage({
        type: 'success',
        text: 'Mot de passe modifié avec succès',
      });
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setShowPasswordForm(false);
    } catch (error) {
      console.error('Error updating password:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Erreur lors de la modification du mot de passe',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && !profile) {
    return (
      <div className="p-8 bg-background min-h-screen flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-4xl text-primary mb-4"></i>
          <p className="text-text-light">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8 bg-background min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Impossible de charger le profil</p>
        </div>
      </div>
    );
  }

  // Extraire le nom et prénom depuis full_name si disponible
  const fullName = profile.full_name || '';
  const nameParts = fullName.split(' ');
  const firstName = nameParts[0] || '';
  const lastName = nameParts.slice(1).join(' ') || '';
  const displayName = fullName || profile.email?.split('@')[0] || 'Utilisateur';
  const initials = fullName
    ? fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    : profile.email?.[0]?.toUpperCase() || 'U';

  return (
    <div className="p-8 bg-background min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8 flex items-center">
          <i className="fas fa-user-circle mr-3 text-primary"></i>
          Mon Profil
        </h1>

        {/* Informations du profil */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <div className="flex items-center mb-6">
            <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold mr-6">
              {initials}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                {displayName}
              </h2>
              <p className="text-gray-500">{profile.email}</p>
              <span
                className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(
                  profile.role
                )}`}
              >
                {getRoleLabel(profile.role)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Nom complet
              </label>
              <p className="text-gray-800 font-medium">{displayName || '-'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Email
              </label>
              <p className="text-gray-800 font-medium">{profile.email || '-'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Rôle
              </label>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(
                  profile.role
                )}`}
              >
                {getRoleLabel(profile.role)}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Service/Entité
              </label>
              <p className="text-gray-800 font-medium">
                {entity?.name || 'Aucune entité assignée'}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Date de création
              </label>
              <p className="text-gray-800 font-medium">
                {profile.created_at
                  ? new Date(profile.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : '-'}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                Dernière mise à jour
              </label>
              <p className="text-gray-800 font-medium">
                {profile.updated_at
                  ? new Date(profile.updated_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : '-'}
              </p>
            </div>
          </div>
        </div>

        {/* Modification du mot de passe */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center">
              <i className="fas fa-lock mr-2 text-primary"></i>
              Modifier le mot de passe
            </h2>
            <button
              onClick={() => {
                setShowPasswordForm(!showPasswordForm);
                setMessage({ type: '', text: '' });
                setPasswordData({
                  currentPassword: '',
                  newPassword: '',
                  confirmPassword: '',
                });
              }}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-all"
            >
              {showPasswordForm ? (
                <>
                  <i className="fas fa-times mr-2"></i>Annuler
                </>
              ) : (
                <>
                  <i className="fas fa-edit mr-2"></i>Modifier
                </>
              )}
            </button>
          </div>

          {showPasswordForm && (
            <form onSubmit={handlePasswordSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nouveau mot de passe *
                  </label>
                  <input
                    type="password"
                    name="newPassword"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    required
                    minLength={6}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Entrez votre nouveau mot de passe (min. 6 caractères)"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Confirmer le nouveau mot de passe *
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    required
                    minLength={6}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                    placeholder="Confirmez votre nouveau mot de passe"
                  />
                </div>
              </div>

              {message.text && (
                <div
                  className={`mt-4 p-4 rounded-lg ${
                    message.type === 'success'
                      ? 'bg-green-100 text-green-700 border border-green-400'
                      : 'bg-red-100 text-red-700 border border-red-400'
                  }`}
                >
                  <i
                    className={`fas ${
                      message.type === 'success'
                        ? 'fa-check-circle'
                        : 'fa-exclamation-circle'
                    } mr-2`}
                  ></i>
                  {message.text}
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2"></i>Modification...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-save mr-2"></i>Enregistrer
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profil;
