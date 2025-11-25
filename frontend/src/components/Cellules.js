import React, { useState, useEffect } from 'react';
import { getAllCellules, getAllBureaux } from '../services/api';

const Cellules = () => {
  const [cellules, setCellules] = useState([]);
  const [bureaux, setBureaux] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadCellules();
    loadBureaux();
  }, []);

  const loadCellules = async () => {
    setLoading(true);
    try {
      const data = await getAllCellules();
      setCellules(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erreur lors du chargement des cellules:', error);
      setMessage({ type: 'error', text: 'Erreur lors du chargement des cellules' });
      setCellules([]);
    } finally {
      setLoading(false);
    }
  };

  const loadBureaux = async () => {
    try {
      const data = await getAllBureaux();
      setBureaux(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erreur lors du chargement des bureaux:', error);
      setBureaux([]);
    }
  };

  // Fonction pour obtenir le nom du bureau à partir de l'ID
  const getBureauName = (bureauId) => {
    if (!bureauId) return '-';
    const bureau = bureaux.find(b => b.id === bureauId || b.nom === bureauId);
    return bureau ? bureau.nom : bureauId;
  };

  // Calculs de pagination
  const totalPages = Math.ceil((Array.isArray(cellules) ? cellules.length : 0) / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentCellules = Array.isArray(cellules) ? cellules.slice(startIndex, endIndex) : [];

  // Gestion de la pagination
  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [cellules.length]);

  return (
    <div className="p-8 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-text mb-8 flex items-center">
          <i className="fas fa-sitemap mr-3 text-primary"></i>
          Gestion des Cellules
        </h1>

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

        {/* Table */}
        <div className="bg-cardBg rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-primary text-white">
                <tr>
                  <th className="px-6 py-4 text-left">ID</th>
                  <th className="px-6 py-4 text-left">Nom</th>
                  <th className="px-6 py-4 text-left">Code</th>
                  <th className="px-6 py-4 text-left">Bureau</th>
                  <th className="px-6 py-4 text-left">Responsable</th>
                  <th className="px-6 py-4 text-left">Téléphone</th>
                  <th className="px-6 py-4 text-left">Email</th>
                  <th className="px-6 py-4 text-left">Statut</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-8 text-center">
                      <i className="fas fa-spinner fa-spin text-2xl text-primary"></i>
                    </td>
                  </tr>
                ) : !Array.isArray(cellules) || cellules.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-8 text-center text-text-light">
                      Aucune cellule trouvée
                    </td>
                  </tr>
                ) : (
                  currentCellules.map((cellule) => (
                    <tr key={cellule.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium">{cellule.id}</td>
                      <td className="px-6 py-4">{cellule.nom || '-'}</td>
                      <td className="px-6 py-4">{cellule.code || '-'}</td>
                      <td className="px-6 py-4">{getBureauName(cellule.bureau_id || cellule.bureau)}</td>
                      <td className="px-6 py-4">{cellule.responsable || '-'}</td>
                      <td className="px-6 py-4">{cellule.telephone || '-'}</td>
                      <td className="px-6 py-4">{cellule.email || '-'}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                            cellule.statut === 'actif'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {cellule.statut === 'actif' ? 'Actif' : 'Inactif'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {Array.isArray(cellules) && cellules.length > 0 && totalPages > 1 && (
          <div className="mt-6 bg-cardBg rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-text-light">
                Affichage de <strong>{startIndex + 1}</strong> à <strong>{Math.min(endIndex, cellules.length)}</strong> sur <strong>{cellules.length}</strong> cellule(s)
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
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
        {Array.isArray(cellules) && cellules.length > 0 && (
          <div className="mt-4 bg-cardBg rounded-lg shadow-lg p-4">
            <p className="text-text-light text-sm">
              <i className="fas fa-info-circle mr-2 text-primary"></i>
              Total: <strong>{cellules.length}</strong> cellule(s)
              {totalPages > 1 && (
                <span className="ml-4">
                  | Page <strong>{currentPage}</strong> sur <strong>{totalPages}</strong>
                </span>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cellules;

