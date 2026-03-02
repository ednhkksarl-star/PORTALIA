import React, { useState, useEffect, useRef } from 'react';
import { updateOfficialAudienceStatus, logOfficialAudienceAction } from '../../services/officialAudienceService';
import { supabase } from '../../services/supabase';

const AssignAudienceModal = ({ audience, profile, onClose, onSuccess, supabaseClient }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userSuggestions, setUserSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState('');
  const searchInputRef = useRef(null);
  const suggestionsRef = useRef(null);

  // Rechercher les utilisateurs avec autocomplétion
  useEffect(() => {
    const searchUsers = async () => {
      if (!searchTerm || searchTerm.trim().length < 2) {
        setUserSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      setLoadingUsers(true);
      try {
        const client = supabaseClient || supabase;
        const term = searchTerm.toLowerCase().trim();
        
        // Rechercher dans les noms, emails et rôles
        const { data, error } = await client
          .from('profiles')
          .select('id, full_name, email, role')
          .or(`full_name.ilike.%${term}%,email.ilike.%${term}%,role.ilike.%${term}%`)
          .limit(10);

        if (!error && data) {
          setUserSuggestions(data);
          setShowSuggestions(true);
        }
      } catch (error) {
        console.error('Error searching users:', error);
      } finally {
        setLoadingUsers(false);
      }
    };

    const debounceTimer = setTimeout(() => {
      searchUsers();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, supabaseClient]);

  // Fermer les suggestions quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setSearchTerm(user.full_name || user.email);
    setShowSuggestions(false);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    if (!e.target.value) {
      setSelectedUser(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedUser) {
      setError('Veuillez sélectionner un utilisateur');
      return;
    }

    setLoading(true);

    try {
      const client = supabaseClient || supabase;
      
      // Mettre à jour l'audience : assigner à l'utilisateur sélectionné
      const result = await updateOfficialAudienceStatus(
        audience.id,
        'en_attente_programmation',
        null,
        selectedUser.id,
        profile.id,
        null,
        null,
        supabaseClient
      );

      if (!result.success) {
        throw new Error(result.message || 'Erreur lors de l\'assignation');
      }

      // Enregistrer dans l'historique
      await logOfficialAudienceAction(
        audience.id,
        'assignee',
        profile.id,
        `Assignée à ${selectedUser.full_name || selectedUser.email || 'Utilisateur'}`,
        'enregistree',
        'en_attente_programmation',
        { assigned_to: selectedUser.id, assigned_to_name: selectedUser.full_name || selectedUser.email },
        supabaseClient
      );

      // TODO: Envoyer une notification à l'assistant VPM assigné
      // await sendNotification(selectedAssistant, 'Vous avez une nouvelle audience officielle à programmer', ...);

      onSuccess();
    } catch (error) {
      console.error('Error assigning audience:', error);
      setError(error.message || 'Erreur lors de l\'assignation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Assigner l'audience</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Informations de l'audience */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold mb-2">Audience</h3>
          <div className="text-sm space-y-1">
            <div><strong>Demandeur:</strong> {audience.requester_name}</div>
            <div><strong>Objet:</strong> {audience.subject}</div>
            {audience.requester_company && (
              <div><strong>Organisation:</strong> {audience.requester_company}</div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assigner à <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={handleSearchChange}
                  onFocus={() => {
                    if (userSuggestions.length > 0) {
                      setShowSuggestions(true);
                    }
                  }}
                  placeholder="Rechercher un utilisateur (nom, email, rôle)..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                />
                {loadingUsers && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <i className="fas fa-spinner fa-spin text-gray-400"></i>
                  </div>
                )}
                {!loadingUsers && searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedUser(null);
                      setShowSuggestions(false);
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                )}
              </div>

              {/* Suggestions d'autocomplétion */}
              {showSuggestions && userSuggestions.length > 0 && (
                <div
                  ref={suggestionsRef}
                  className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                >
                  {userSuggestions.map((user) => (
                    <div
                      key={user.id}
                      onClick={() => handleUserSelect(user)}
                      className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">
                            {user.full_name || 'Sans nom'}
                          </div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                          {user.role && (
                            <div className="text-xs text-gray-400 mt-1">
                              <i className="fas fa-user-tag mr-1"></i>
                              {user.role}
                            </div>
                          )}
                        </div>
                        {selectedUser?.id === user.id && (
                          <i className="fas fa-check text-primary ml-2"></i>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Message si aucun résultat */}
              {showSuggestions && searchTerm.length >= 2 && userSuggestions.length === 0 && !loadingUsers && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-4">
                  <p className="text-sm text-gray-500 text-center">
                    <i className="fas fa-search mr-2"></i>
                    Aucun utilisateur trouvé pour "{searchTerm}"
                  </p>
                </div>
              )}

              {/* Afficher l'utilisateur sélectionné */}
              {selectedUser && (
                <div className="mt-2 p-3 bg-primary/10 border border-primary/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">
                        <i className="fas fa-user-check mr-2 text-primary"></i>
                        {selectedUser.full_name || selectedUser.email}
                      </div>
                      {selectedUser.role && (
                        <div className="text-sm text-gray-600 mt-1">
                          Rôle: {selectedUser.role}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(null);
                        setSearchTerm('');
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                </div>
              )}

              {/* Aide */}
              <p className="text-xs text-gray-500 mt-2">
                <i className="fas fa-info-circle mr-1"></i>
                Commencez à taper pour rechercher un utilisateur par nom, email ou rôle
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading || !selectedUser}
                className="flex-1 bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Assignation...
                  </>
                ) : (
                  <>
                    <i className="fas fa-user-check mr-2"></i>
                    Assigner
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AssignAudienceModal;

