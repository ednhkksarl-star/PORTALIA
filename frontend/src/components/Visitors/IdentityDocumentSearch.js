import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import ErrorModal from '../Common/ErrorModal';

/**
 * Composant de recherche et filtrage des pièces d'identité
 * Accessible uniquement aux rôles autorisés
 */
const IdentityDocumentSearch = ({ profile }) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    document_number: '',
    full_name: '',
    document_type: '',
    is_verified: '',
    date_from: '',
    date_to: ''
  });

  // Vérifier les permissions
  const hasPermission = () => {
    // Vérifier dynamiquement si le rôle a la permission d'accéder à cette fonctionnalité
    if (!profile?.role) return false;
    const roleCode = profile.role.toLowerCase();
    return roleCode.includes('accueil') || 
           roleCode.includes('protocole') || 
           roleCode.includes('admin') || 
           roleCode.includes('chef') ||
           roleCode.includes('securite');
  };

  useEffect(() => {
    if (hasPermission()) {
      fetchDocuments();
    }
  }, [filters]);

  const fetchDocuments = async () => {
    setLoading(true);
    setError('');

    try {
      let query = supabase
        .from('identity_documents')
        .select(`
          *,
          visitor:visitors (
            id,
            full_name,
            company,
            id_type,
            id_number
          )
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      // Appliquer les filtres
      if (filters.document_number) {
        query = query.ilike('document_number', `%${filters.document_number}%`);
      }

      if (filters.full_name) {
        query = query.ilike('full_name', `%${filters.full_name}%`);
      }

      if (filters.document_type) {
        query = query.eq('document_type', filters.document_type);
      }

      if (filters.is_verified !== '') {
        query = query.eq('is_verified', filters.is_verified === 'true');
      }

      if (filters.date_from) {
        query = query.gte('created_at', filters.date_from);
      }

      if (filters.date_to) {
        query = query.lte('created_at', filters.date_to + 'T23:59:59');
      }

      const { data, error: queryError } = await query;

      if (queryError) throw queryError;

      // Générer des URLs signées pour chaque document
      const documentsWithSignedUrls = await Promise.all(
        (data || []).map(async (doc) => {
          const docWithUrls = { ...doc };
          
          // Fonction helper pour extraire le chemin et générer l'URL signée
          const getSignedUrl = async (imageUrl) => {
            if (!imageUrl) return null;
            
            let filePath = imageUrl;
            
            if (filePath.includes('identity-documents/')) {
              filePath = filePath.split('identity-documents/')[1];
            } else if (filePath.includes('/storage/v1/object/')) {
              const match = filePath.match(/identity-documents\/(.+)$/);
              if (match) {
                filePath = match[1];
              }
            }
            
            filePath = filePath.split('?')[0];
            
            try {
              const { data: signedUrlData, error: signedError } = await supabase.storage
                .from('identity-documents')
                .createSignedUrl(filePath, 3600);
              
              if (!signedError && signedUrlData) {
                return signedUrlData.signedUrl;
              }
            } catch (err) {
              console.error('Error generating signed URL:', err);
            }
            return null;
          };
          
          // Générer URLs signées pour recto et verso
          docWithUrls.front_image_url_signed = await getSignedUrl(doc.front_image_url);
          docWithUrls.back_image_url_signed = await getSignedUrl(doc.back_image_url);
          
          return docWithUrls;
        })
      );

      setDocuments(documentsWithSignedUrls);
    } catch (err) {
      console.error('Erreur recherche:', err);
      setError(err.message || 'Erreur lors de la recherche');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (documentId) => {
    try {
      const { error } = await supabase
        .from('identity_documents')
        .update({
          is_verified: true,
          verified_by: profile.id,
          verified_at: new Date().toISOString()
        })
        .eq('id', documentId);

      if (error) throw error;

      fetchDocuments();
    } catch (err) {
      setError(err.message || 'Erreur lors de la vérification');
    }
  };

  if (!hasPermission()) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-800">
          <i className="fas fa-lock mr-2"></i>
          Vous n'avez pas les permissions nécessaires pour accéder à cette fonctionnalité.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Recherche de Pièces d'Identité
        </h2>
        <p className="text-gray-600">
          Recherchez et filtrez les pièces d'identité des visiteurs
        </p>
      </div>

      <ErrorModal
        isOpen={!!error}
        title="Erreur"
        message={error}
        type="error"
        onClose={() => setError('')}
        buttonText="Fermer"
      />

      {/* Filtres */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Filtres de recherche</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Numéro de document
            </label>
            <input
              type="text"
              value={filters.document_number}
              onChange={(e) => setFilters(prev => ({ ...prev, document_number: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              placeholder="Rechercher par numéro..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom complet
            </label>
            <input
              type="text"
              value={filters.full_name}
              onChange={(e) => setFilters(prev => ({ ...prev, full_name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              placeholder="Rechercher par nom..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type de document
            </label>
            <select
              value={filters.document_type}
              onChange={(e) => setFilters(prev => ({ ...prev, document_type: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="">Tous les types</option>
              <option value="CNI">CNI</option>
              <option value="Passport">Passeport</option>
              <option value="Permis">Permis</option>
              <option value="Carte_Electeur">Carte d'Électeur</option>
              <option value="Autre">Autre</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Statut de vérification
            </label>
            <select
              value={filters.is_verified}
              onChange={(e) => setFilters(prev => ({ ...prev, is_verified: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            >
              <option value="">Tous</option>
              <option value="true">Vérifiés</option>
              <option value="false">Non vérifiés</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date de (depuis)
            </label>
            <input
              type="date"
              value={filters.date_from}
              onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date de (jusqu'à)
            </label>
            <input
              type="date"
              value={filters.date_to}
              onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
        </div>
      </div>

      {/* Résultats */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Document
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Visiteur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date scan
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center">
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Chargement...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    Aucun document trouvé
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {(doc.front_image_url_signed || doc.front_image_url) && (
                          <img
                            src={doc.front_image_url_signed || doc.front_image_url}
                            alt="Document"
                            className="w-16 h-16 object-cover rounded cursor-pointer"
                            onClick={() => window.open(doc.front_image_url_signed || doc.front_image_url, '_blank')}
                          />
                        )}
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {doc.document_number || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {doc.full_name || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {doc.visitor?.full_name || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {doc.visitor?.company || ''}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {doc.document_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {doc.is_verified ? (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                          <i className="fas fa-check-circle mr-1"></i>
                          Vérifié
                        </span>
                      ) : (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                          Non vérifié
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        {(doc.front_image_url_signed || doc.front_image_url) && (
                          <button
                            onClick={() => window.open(doc.front_image_url_signed || doc.front_image_url, '_blank')}
                            className="text-blue-600 hover:text-blue-900"
                            title="Voir le document"
                          >
                            <i className="fas fa-eye"></i>
                          </button>
                        )}
                        {!doc.is_verified && (
                          <button
                            onClick={() => handleVerify(doc.id)}
                            className="text-green-600 hover:text-green-900"
                            title="Marquer comme vérifié"
                          >
                            <i className="fas fa-check"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default IdentityDocumentSearch;

