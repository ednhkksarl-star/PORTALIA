import React, { useState, useEffect } from 'react';
import { searchAgents, getAllAgents, updateAgent, deleteAgent, getAgentById } from '../services/api';

const Recherche = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    loadAllAgents();
  }, []);

  const loadAllAgents = async () => {
    setLoading(true);
    try {
      const data = await getAllAgents();
      // S'assurer que data est un tableau
      setAgents(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erreur lors du chargement des agents:', error);
      setMessage({ type: 'error', text: 'Erreur lors du chargement des agents' });
      setAgents([]); // S'assurer que agents reste un tableau
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      loadAllAgents();
      return;
    }

    setLoading(true);
    try {
      const data = await searchAgents(searchTerm);
      // S'assurer que data est un tableau
      const agentsArray = Array.isArray(data) ? data : [];
      setAgents(agentsArray);
      setMessage({ type: 'success', text: `${agentsArray.length} agent(s) trouvé(s)` });
    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      setMessage({ type: 'error', text: 'Erreur lors de la recherche' });
      setAgents([]); // S'assurer que agents reste un tableau
    } finally {
      setLoading(false);
    }
  };

  const handleStatutChange = async (agentId, newStatut) => {
    try {
      await updateAgent(agentId, { statut: newStatut });
      setMessage({ type: 'success', text: 'Statut mis à jour avec succès' });
      loadAllAgents();
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de la mise à jour du statut' });
    }
  };

  const handleDeleteAgent = async (agentId, agentName) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer l'agent "${agentName}" ?\nCette action est irréversible.`)) {
      return;
    }

    try {
      await deleteAgent(agentId);
      setMessage({ type: 'success', text: 'Agent supprimé avec succès' });
      loadAllAgents();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Erreur lors de la suppression de l\'agent',
      });
    }
  };

  const viewCarte = (matricule) => {
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5003/api';
    const token = localStorage.getItem('token');
    if (token && matricule) {
      window.open(`${API_URL}/agents/carte/${matricule}?token=${token}`, '_blank');
    }
  };

  // Calculs de pagination
  const totalPages = Math.ceil((Array.isArray(agents) ? agents.length : 0) / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentAgents = Array.isArray(agents) ? agents.slice(startIndex, endIndex) : [];

  // Gestion de la pagination
  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // Scroll vers le haut de la table
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Réinitialiser à la page 1 quand les agents changent
  useEffect(() => {
    setCurrentPage(1);
  }, [agents.length]);

  // Fonction pour afficher les détails d'un agent
  const handleViewDetails = async (agentId) => {
    setLoadingDetails(true);
    setShowDetails(true);
    try {
      const response = await getAgentById(agentId);
      // Gérer différentes structures de réponse
      const agentDetails = response.data || response.agent || response;
      console.log('Détails agent chargés:', agentDetails);
      console.log('Photo présente:', !!agentDetails.photo);
      console.log('Type photo:', typeof agentDetails.photo);
      if (agentDetails.photo && typeof agentDetails.photo !== 'string') {
        console.warn('Photo n\'est pas une chaîne, conversion nécessaire');
      }
      setSelectedAgent(agentDetails);
    } catch (error) {
      console.error('Erreur lors du chargement des détails:', error);
      setMessage({
        type: 'error',
        text: 'Erreur lors du chargement des détails de l\'agent',
      });
      setShowDetails(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedAgent(null);
  };

  return (
    <div className="p-8 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-text mb-8 flex items-center">
          <i className="fas fa-search mr-3 text-primary"></i>
          Rechercher un Agent
        </h1>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="bg-cardBg rounded-lg shadow-lg p-6 mb-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher par nom, prénom, matricule, bureau, cellule..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50"
            >
              {loading ? (
                <i className="fas fa-spinner fa-spin"></i>
              ) : (
                <>
                  <i className="fas fa-search mr-2"></i>Rechercher
                </>
              )}
            </button>
            <button
              type="button"
              onClick={loadAllAgents}
              className="px-6 py-3 bg-gray-500 text-white rounded-lg font-medium hover:bg-gray-600 transition-all"
            >
              <i className="fas fa-sync mr-2"></i>Actualiser
            </button>
          </div>
        </form>

        {/* Message */}
        {message.text && (
          <div
            className={`mb-4 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-100 text-green-700 border border-green-400'
                : 'bg-red-100 text-red-700 border border-red-400'
            }`}
          >
            <i
              className={`fas ${
                message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'
              } mr-2`}
            ></i>
            {message.text}
          </div>
        )}

        {/* Results Table */}
        <div className="bg-cardBg rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-primary text-white">
                <tr>
                  <th className="px-6 py-4 text-left">Matricule</th>
                  <th className="px-6 py-4 text-left">Nom</th>
                  <th className="px-6 py-4 text-left">Prénom</th>
                  <th className="px-6 py-4 text-left">Bureau</th>
                  <th className="px-6 py-4 text-left">Cellule</th>
                  <th className="px-6 py-4 text-left">Statut</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-8 text-center">
                      <i className="fas fa-spinner fa-spin text-2xl text-primary"></i>
                    </td>
                  </tr>
                ) : !Array.isArray(agents) || agents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-8 text-center text-text-light">
                      Aucun agent trouvé
                    </td>
                  </tr>
                ) : (
                  currentAgents.map((agent) => (
                    <tr key={agent.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium">{agent.matricule}</td>
                      <td className="px-6 py-4">{agent.nom}</td>
                      <td className="px-6 py-4">{agent.prenom}</td>
                      <td className="px-6 py-4">{agent.bureau_nom || agent.bureau || '-'}</td>
                      <td className="px-6 py-4">{agent.cellule_nom || agent.cellule || '-'}</td>
                      <td className="px-6 py-4">
                        <select
                          value={agent.statut || 'actif'}
                          onChange={(e) => handleStatutChange(agent.id, e.target.value)}
                          className={`px-3 py-1 rounded-full text-sm font-medium ${
                            agent.statut === 'actif'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          } border-0 outline-none cursor-pointer`}
                        >
                          <option value="actif">Actif</option>
                          <option value="inactif">Inactif</option>
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleViewDetails(agent.id)}
                            className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all text-sm"
                            title="Voir les détails"
                          >
                            <i className="fas fa-eye"></i>
                          </button>
                          <button
                            onClick={() => viewCarte(agent.matricule)}
                            className="px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-all text-sm"
                            title="Voir la carte"
                          >
                            <i className="fas fa-id-card"></i>
                          </button>
                          <button
                            onClick={() => handleDeleteAgent(agent.id, `${agent.nom} ${agent.prenom}`)}
                            className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all text-sm"
                            title="Supprimer l'agent"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {Array.isArray(agents) && agents.length > 0 && totalPages > 1 && (
          <div className="mt-6 bg-cardBg rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-text-light">
                Affichage de <strong>{startIndex + 1}</strong> à <strong>{Math.min(endIndex, agents.length)}</strong> sur <strong>{agents.length}</strong> agent(s)
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>
                
                {/* Numéros de page */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    // Afficher seulement certaines pages pour éviter trop de boutons
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={page}
                          onClick={() => handlePageChange(page)}
                          className={`px-4 py-2 rounded-lg transition-all ${
                            currentPage === page
                              ? 'bg-primary text-white'
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    } else if (page === currentPage - 2 || page === currentPage + 2) {
                      return (
                        <span key={page} className="px-2 text-gray-500">
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}
                </div>

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        {Array.isArray(agents) && agents.length > 0 && (
          <div className="mt-4 bg-cardBg rounded-lg shadow-lg p-4">
            <p className="text-text-light text-sm">
              <i className="fas fa-info-circle mr-2 text-primary"></i>
              Total: <strong>{agents.length}</strong> agent(s)
              {totalPages > 1 && (
                <span className="ml-4">
                  | Page <strong>{currentPage}</strong> sur <strong>{totalPages}</strong>
                </span>
              )}
            </p>
          </div>
        )}

        {/* Modale de détails */}
        {showDetails && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-cardBg rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-cardBg border-b border-gray-200 p-6 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-text flex items-center">
                  <i className="fas fa-user-circle mr-3 text-primary"></i>
                  Détails de l'agent
                </h2>
                <button
                  onClick={closeDetails}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="p-6">
                {loadingDetails ? (
                  <div className="flex items-center justify-center py-12">
                    <i className="fas fa-spinner fa-spin text-4xl text-primary"></i>
                  </div>
                ) : selectedAgent ? (
                  <div className="space-y-6">
                    {/* Photo et nom */}
                    <div className="flex items-center mb-6 pb-6 border-b border-gray-200">
                      {selectedAgent.photo && typeof selectedAgent.photo === 'string' && selectedAgent.photo.length > 0 ? (
                        <div className="relative mr-6">
                          <img
                            src={selectedAgent.photo}
                            alt={`${selectedAgent.nom} ${selectedAgent.prenom}`}
                            className="w-24 h-24 rounded-full object-cover border-4 border-primary"
                            onError={(e) => {
                              console.error('Erreur chargement image:', selectedAgent.photo);
                              e.target.style.display = 'none';
                              const fallback = e.target.parentElement.querySelector('.photo-fallback');
                              if (fallback) fallback.classList.remove('hidden');
                            }}
                            onLoad={() => {
                              const fallback = document.querySelector('.photo-fallback');
                              if (fallback) fallback.classList.add('hidden');
                            }}
                          />
                          <div 
                            className="w-24 h-24 rounded-full bg-primary flex items-center justify-center text-white text-3xl font-bold absolute top-0 left-0 hidden photo-fallback"
                          >
                            {(selectedAgent.nom?.[0] || selectedAgent.prenom?.[0] || 'A').toUpperCase()}
                          </div>
                        </div>
                      ) : (
                        <div className="w-24 h-24 rounded-full bg-primary flex items-center justify-center text-white text-3xl font-bold mr-6">
                          {(selectedAgent.nom?.[0] || selectedAgent.prenom?.[0] || 'A').toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h3 className="text-2xl font-bold text-text">
                          {selectedAgent.nom} {selectedAgent.prenom}
                        </h3>
                        <p className="text-text-light">{selectedAgent.matricule}</p>
                      </div>
                    </div>

                    {/* Informations détaillées */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          ID
                        </label>
                        <p className="text-text font-medium">{selectedAgent.id}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Matricule
                        </label>
                        <p className="text-text font-medium">{selectedAgent.matricule}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Nom
                        </label>
                        <p className="text-text font-medium">{selectedAgent.nom || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Prénom
                        </label>
                        <p className="text-text font-medium">{selectedAgent.prenom || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Sexe
                        </label>
                        <p className="text-text font-medium">{selectedAgent.sexe || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Date de naissance
                        </label>
                        <p className="text-text font-medium">
                          {selectedAgent.date_naissance
                            ? new Date(selectedAgent.date_naissance).toLocaleDateString('fr-FR')
                            : '-'}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Lieu de naissance
                        </label>
                        <p className="text-text font-medium">{selectedAgent.lieu_naissance || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Nationalité
                        </label>
                        <p className="text-text font-medium">{selectedAgent.nationalite || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Téléphone
                        </label>
                        <p className="text-text font-medium">{selectedAgent.telephone || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Email
                        </label>
                        <p className="text-text font-medium">{selectedAgent.email || '-'}</p>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Adresse
                        </label>
                        <p className="text-text font-medium">{selectedAgent.adresse || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Catégorie
                        </label>
                        <p className="text-text font-medium">{selectedAgent.categorie || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Bureau
                        </label>
                        <p className="text-text font-medium">{selectedAgent.bureau_nom || selectedAgent.bureau || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Cellule
                        </label>
                        <p className="text-text font-medium">{selectedAgent.cellule_nom || selectedAgent.cellule || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Grade
                        </label>
                        <p className="text-text font-medium">{selectedAgent.grade || '-'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-text-light mb-1">
                          Statut
                        </label>
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                            selectedAgent.statut === 'actif'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {selectedAgent.statut === 'actif' ? 'Actif' : 'Inactif'}
                        </span>
                      </div>
                      {selectedAgent.date_enregistrement && (
                        <div>
                          <label className="block text-sm font-medium text-text-light mb-1">
                            Date d'enregistrement
                          </label>
                          <p className="text-text font-medium">
                            {new Date(selectedAgent.date_enregistrement).toLocaleDateString('fr-FR', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Documents */}
                    {(selectedAgent.document_cni || selectedAgent.document_carte_electeur) && (
                      <div className="pt-6 border-t border-gray-200">
                        <h4 className="text-lg font-semibold text-text mb-4">Documents</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {selectedAgent.document_cni && (
                            <div>
                              <label className="block text-sm font-medium text-text-light mb-2">
                                Document CNI
                              </label>
                              {selectedAgent.document_cni.startsWith('data:') || selectedAgent.document_cni.startsWith('http') ? (
                                <a
                                  href={selectedAgent.document_cni}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                                >
                                  <i className="fas fa-file-pdf mr-2"></i>
                                  Voir le document
                                </a>
                              ) : (
                                <p className="text-text-light text-sm">Document non disponible</p>
                              )}
                            </div>
                          )}
                          {selectedAgent.document_carte_electeur && (
                            <div>
                              <label className="block text-sm font-medium text-text-light mb-2">
                                Carte d'électeur
                              </label>
                              {selectedAgent.document_carte_electeur.startsWith('data:') || selectedAgent.document_carte_electeur.startsWith('http') ? (
                                <a
                                  href={selectedAgent.document_carte_electeur}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                                >
                                  <i className="fas fa-file-pdf mr-2"></i>
                                  Voir le document
                                </a>
                              ) : (
                                <p className="text-text-light text-sm">Document non disponible</p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-text-light">Impossible de charger les détails</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Recherche;

