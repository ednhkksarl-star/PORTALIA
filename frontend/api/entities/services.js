const { getSupabaseAdmin, handleCors } = require('../_helpers/supabase');

/**
 * GET /api/entities/services
 * Récupère la liste des services (Public - pas d'auth requise)
 */
module.exports = async (req, res) => {
  if (handleCors(req, res)) return;

  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.'
    });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    if (!supabaseAdmin) {
      // Services par défaut si Supabase n'est pas configuré
      return res.status(200).json({
        success: true,
        data: [
          { id: 'vpm', name: 'VPM (Vice-Premier Ministre)' },
          { id: 'cabinet-vpm', name: 'Cabinet VPM' },
          { id: 'conseiller-financier', name: 'Conseiller financier' },
          { id: 'conseiller-juridique', name: 'Conseiller juridique' }
        ]
      });
    }

    // Récupérer TOUTES les entités qui peuvent être sélectionnées dans le formulaire public
    // Cela inclut les types: National, Province, Commune, et Service
    // Pour inclure "Assistant VPM", "Excellence VPM" (National), "DirCab" (Province), etc.
    // On récupère d'abord toutes les entités, puis on filtre côté serveur pour gérer les variations de casse
    
    let query = supabaseAdmin
      .from('entities')
      .select('id, name, type, parent_id')
      .order('name');
    
    // Essayer de filtrer par is_active = true (si le champ existe)
    let { data: allData, error } = await query.eq('is_active', true);
    
    // Si l'erreur indique que la colonne n'existe pas, réessayer sans le filtre is_active
    if (error && (error.message?.includes('column') || error.code === 'PGRST116')) {
      const retryQuery = supabaseAdmin
        .from('entities')
        .select('id, name, type, parent_id')
        .order('name');
      const retryResult = await retryQuery;
      allData = retryResult.data;
      error = retryResult.error;
    }
    
    if (error) {
      throw error;
    }
    
    // Filtrer côté serveur pour inclure uniquement les types: national, province, commune, service
    // (insensible à la casse)
    const allowedTypes = ['national', 'province', 'commune', 'service'];
    const data = (allData || []).filter(entity => {
      const entityType = (entity.type || '').toLowerCase();
      return allowedTypes.includes(entityType);
    });

    res.status(200).json({
      success: true,
      data: data || []
    });

  } catch (error) {
    console.error('Services API error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};

