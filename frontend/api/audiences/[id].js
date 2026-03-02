const { getSupabaseClient, getSupabaseAdmin, handleCors, isMethodAllowed } = require('../_helpers/supabase');

/**
 * GET /api/audiences/[id] - Récupérer une audience
 * DELETE /api/audiences/[id] - Supprimer une audience
 */
module.exports = async (req, res) => {
  if (handleCors(req, res)) return;

  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return res.status(500).json({
        success: false,
        message: 'Supabase Admin client non configuré'
      });
    }

    // Récupérer l'ID depuis l'URL (Vercel utilise req.query pour les routes dynamiques)
    const id = req.query.id || req.query.slug;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID de l\'audience requis'
      });
    }

    // GET - Récupérer une audience
    if (req.method === 'GET') {
      if (!isMethodAllowed(req, ['GET'])) {
        return res.status(405).json({
          success: false,
          message: 'Method not allowed. Use GET.'
        });
      }

      // Vérifier l'authentification
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          message: 'Token d\'authentification manquant'
        });
      }

      const token = authHeader.substring(7);
      const supabase = getSupabaseClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);

      if (authError || !user) {
        return res.status(401).json({
          success: false,
          message: 'Token invalide ou expiré'
        });
      }

      // Récupérer l'audience
      const { data, error } = await supabaseAdmin
        .from('audience_requests')
        .select(`
          *,
          service:entities!audience_requests_service_id_fkey(id, name, type),
          host:profiles!audience_requests_host_id_fkey(id, full_name, email, role)
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({
            success: false,
            message: 'Audience non trouvée'
          });
        }
        throw error;
      }

      return res.status(200).json({
        success: true,
        data: data
      });
    }

    // DELETE - Supprimer une audience
    if (req.method === 'DELETE') {
      if (!isMethodAllowed(req, ['DELETE'])) {
        return res.status(405).json({
          success: false,
          message: 'Method not allowed. Use DELETE.'
        });
      }

      // Vérifier l'authentification
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          message: 'Token d\'authentification manquant'
        });
      }

      const token = authHeader.substring(7);
      const supabase = getSupabaseClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);

      if (authError || !user) {
        return res.status(401).json({
          success: false,
          message: 'Token invalide ou expiré'
        });
      }

      // Vérifier que l'audience existe
      const { data: existingAudience, error: fetchError } = await supabaseAdmin
        .from('audience_requests')
        .select('id')
        .eq('id', id)
        .single();

      if (fetchError || !existingAudience) {
        return res.status(404).json({
          success: false,
          message: 'Audience non trouvée'
        });
      }

      // Supprimer l'audience
      const { error: deleteError } = await supabaseAdmin
        .from('audience_requests')
        .delete()
        .eq('id', id);

      if (deleteError) {
        throw deleteError;
      }

      return res.status(200).json({
        success: true,
        message: 'Audience supprimée avec succès'
      });
    }

    // Méthode non supportée
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    });

  } catch (error) {
    console.error('Error in /api/audiences/[id]:', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur serveur: ' + error.message
    });
  }
};

