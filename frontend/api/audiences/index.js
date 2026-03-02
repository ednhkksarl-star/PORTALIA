const { getSupabaseClient, getSupabaseAdmin, handleCors, isMethodAllowed, getAuthToken } = require('../_helpers/supabase');

/**
 * API consolidée pour les audiences
 * 
 * GET /api/audiences - Liste des audiences
 * POST /api/audiences - Actions sur les audiences
 *   - action: 'create' | 'validate' | 'checkin' | 'decline' | 'delete' | 'verify-code' | 'verify-qr'
 */
module.exports = async (req, res) => {
  if (handleCors(req, res)) return;

  // GET - Liste des audiences
  if (req.method === 'GET') {
    if (!isMethodAllowed(req, ['GET'])) {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed. Use GET.'
      });
    }

    try {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        return res.status(500).json({
          success: false,
          message: 'Supabase Admin client non configuré',
          hint: 'Sur Vercel : Settings → Environment Variables → définir SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY pour Production/Preview'
        });
      }

      // Récupérer le token d'authentification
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

      // Construire la requête
      let query = supabaseAdmin
        .from('audience_requests')
        .select(`
          *,
          service:entities!audience_requests_service_id_fkey(id, name, type),
          host:profiles!audience_requests_host_id_fkey(id, full_name, email, role)
        `)
        .order('created_at', { ascending: false });

      // Filtres optionnels
      const { status, service_id, date } = req.query;

      if (status) {
        query = query.eq('status', status);
      }

      if (service_id) {
        query = query.eq('service_id', service_id);
      }

      if (date) {
        query = query.eq('scheduled_date', date);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching audiences:', error);
        return res.status(500).json({
          success: false,
          message: 'Erreur lors de la récupération des demandes',
          error: error.message
        });
      }

      // Mapper les données pour s'assurer que service_name est toujours présent
      // Si service_name n'est pas dans la table, utiliser le nom de l'entité jointe
      const mappedData = (data || []).map(audience => {
        // Si service_name est vide mais qu'on a l'objet service, utiliser service.name
        if (!audience.service_name && audience.service?.name) {
          audience.service_name = audience.service.name;
        }
        // Si toujours pas de service_name, utiliser un fallback générique
        if (!audience.service_name) {
          audience.service_name = audience.service?.name || 'Service demandé';
        }
        return audience;
      });

      return res.status(200).json({
        success: true,
        data: mappedData
      });
    } catch (error) {
      console.error('Audiences list error:', error);
      return res.status(500).json({
        success: false,
        message: 'Erreur serveur',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // POST - Actions sur les audiences
  if (req.method === 'POST') {
    try {
      const { action, ...actionData } = req.body;

      if (!action) {
        return res.status(400).json({
          success: false,
          message: 'Action requise. Actions disponibles: create, validate, checkin, decline, delete, verify-code, verify-qr'
        });
      }

      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        return res.status(500).json({
          success: false,
          message: 'Supabase Admin client non configuré'
        });
      }

      // Action: create (Public - pas d'auth)
      if (action === 'create') {
        const {
          requester_title,
          requester_name,
          requester_email,
          requester_phone,
          requester_whatsapp,
          requester_company,
          service_id,
          service_name,
          subject,
          purpose,
          attachments,
          accompanying_persons_count,
          accompanying_persons_names
        } = actionData;

        // Validation
        if (!requester_title || !requester_name || !requester_email || !requester_phone || !requester_whatsapp) {
          return res.status(400).json({
            success: false,
            message: 'Titre, nom, email, téléphone et WhatsApp sont requis'
          });
        }

        const personsCount = parseInt(accompanying_persons_count) || 0;
        const personsNames = Array.isArray(accompanying_persons_names) ? accompanying_persons_names : [];
        if (personsCount > 0 && (personsNames.length !== personsCount || personsNames.some(name => !name || name.trim() === ''))) {
          return res.status(400).json({
            success: false,
            message: 'Veuillez fournir tous les noms des personnes accompagnantes'
          });
        }

        if (!service_id || !service_name) {
          return res.status(400).json({
            success: false,
            message: 'Service demandé requis'
          });
        }

        if (!subject) {
          return res.status(400).json({
            success: false,
            message: 'Objet de la demande requis'
          });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(requester_email)) {
          return res.status(400).json({
            success: false,
            message: 'Email invalide'
          });
        }

        const { data, error } = await supabaseAdmin
          .from('audience_requests')
          .insert([{
            requester_title: requester_title || 'Mr',
            requester_name,
            requester_email,
            requester_phone,
            requester_whatsapp,
            requester_company: requester_company || null,
            service_id: service_id || null,
            service_name,
            subject,
            purpose: purpose || null,
            attachments: attachments || [],
            accompanying_persons_count: personsCount,
            accompanying_persons_names: personsCount > 0 ? personsNames.filter(name => name && name.trim() !== '') : [],
            status: 'pending'
          }])
          .select()
          .single();

        if (error) {
          console.error('Error creating audience request:', error);
          return res.status(500).json({
            success: false,
            message: 'Erreur lors de la création de la demande',
            error: error.message
          });
        }

        return res.status(201).json({
          success: true,
          message: 'Votre demande d\'audience a été enregistrée. Vous recevrez une réponse sous 48h.',
          data
        });
      }

      // Action: validate (Auth requise)
      if (action === 'validate') {
        const { id, scheduled_date, scheduled_time, notes } = actionData;

        if (!id || !scheduled_date || !scheduled_time) {
          return res.status(400).json({
            success: false,
            message: 'ID, date et heure sont requis'
          });
        }

        const token = getAuthToken(req);
        if (!token) {
          return res.status(401).json({
            success: false,
            message: 'Authentification requise'
          });
        }

        const supabase = getSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !user) {
          return res.status(401).json({
            success: false,
            message: 'Token invalide'
          });
        }

        const { data: request, error: fetchError } = await supabaseAdmin
          .from('audience_requests')
          .select('*')
          .eq('id', id)
          .single();

        if (fetchError || !request) {
          return res.status(404).json({
            success: false,
            message: 'Demande non trouvée'
          });
        }

        // Vérifier si c'est une validation initiale ou une reprogrammation
        const isReschedule = request.status === 'confirmed' || request.status === 'checked_in';
        
        if (!isReschedule && request.status !== 'pending') {
          return res.status(400).json({
            success: false,
            message: 'Cette demande ne peut plus être validée'
          });
        }

        const scheduled_datetime = new Date(`${scheduled_date}T${scheduled_time}`).toISOString();
        
        // Pour la reprogrammation, réinitialiser le flag WhatsApp
        const updateData = {
          status: 'confirmed',
          host_id: user.id,
          scheduled_date,
          scheduled_time,
          scheduled_datetime,
          notes: notes || null,
          updated_at: new Date().toISOString()
        };
        
        // Si reprogrammation, réinitialiser les flags WhatsApp pour permettre un nouveau message
        if (isReschedule) {
          updateData.whatsapp_message_sent = false;
          updateData.whatsapp_sent_at = null;
        }

        // Générer un code unique à 5 caractères
        const generateVerificationCode = () => {
          const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
          let code = '';
          for (let i = 0; i < 5; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
          }
          return code;
        };

        let verificationCode;
        let attempts = 0;
        do {
          verificationCode = generateVerificationCode();
          attempts++;
          
          const { data: existing } = await supabaseAdmin
            .from('audience_requests')
            .select('id')
            .eq('verification_code', verificationCode)
            .limit(1)
            .single();
          
          if (!existing) break;
          
          if (attempts > 10) {
            verificationCode = 'ERR' + Date.now().toString().slice(-2);
            break;
          }
        } while (true);

        // Utiliser l'API URL moderne au lieu de concaténation de strings
        const baseUrlString = process.env.VERCEL_URL 
          ? `https://${process.env.VERCEL_URL}`
          : 'https://portalia.vercel.app';
        const baseUrl = new URL(baseUrlString);
        
        const verifyUrl = new URL(`/api/audiences/verify/${id}`, baseUrl).toString();
        const qrCodeData = JSON.stringify({
          requestId: id,
          serviceName: request.service_name,
          scheduledDate: scheduled_date,
          scheduledTime: scheduled_time,
          requesterName: request.requester_name,
          verificationCode: verificationCode
        });
        const qrCodeImageUrl = new URL(`/api/audiences/qrcode/${id}`, baseUrl).toString();

        // Mettre à jour le code de vérification et QR code
        updateData.verification_code = verificationCode;
        updateData.qr_code_data = qrCodeData;
        updateData.qr_code_image_url = qrCodeImageUrl;

        const { data: updated, error: updateError } = await supabaseAdmin
          .from('audience_requests')
          .update(updateData)
          .eq('id', id)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating audience request:', updateError);
          return res.status(500).json({
            success: false,
            message: 'Erreur lors de la validation',
            error: updateError.message
          });
        }

        // Message de succès selon le type d'action
        const successMessage = isReschedule 
          ? 'Audience reprogrammée avec succès' 
          : 'Demande validée avec succès';

        return res.status(200).json({
          success: true,
          message: successMessage,
          data: {
            ...updated,
            verification_code: verificationCode,
            qr_code_url: qrCodeImageUrl,
            qr_code_data: qrCodeData,
            verify_url: verifyUrl,
            is_reschedule: isReschedule
          }
        });
      }

      // Action: checkin (Auth requise)
      if (action === 'checkin') {
        const { id, method, qr_code_data } = actionData;

        const token = getAuthToken(req);
        if (!token) {
          return res.status(401).json({
            success: false,
            message: 'Authentification requise'
          });
        }

        const supabase = getSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !user) {
          return res.status(401).json({
            success: false,
            message: 'Token invalide'
          });
        }

        let requestId = id;
        if (qr_code_data) {
          try {
            const qrData = JSON.parse(qr_code_data);
            requestId = qrData.requestId;
          } catch (e) {
            return res.status(400).json({
              success: false,
              message: 'QR code invalide'
            });
          }
        }

        if (!requestId) {
          return res.status(400).json({
            success: false,
            message: 'ID de la demande ou QR code requis'
          });
        }

        const { data: request, error: fetchError } = await supabaseAdmin
          .from('audience_requests')
          .select('*')
          .eq('id', requestId)
          .single();

        if (fetchError || !request) {
          return res.status(404).json({
            success: false,
            message: 'Demande non trouvée'
          });
        }

        if (request.status !== 'confirmed') {
          return res.status(400).json({
            success: false,
            message: `Cette demande est ${request.status} et ne peut pas être checkée`
          });
        }

        const checkMethod = method || (qr_code_data ? 'qr_code' : 'manual');

        const { data: updated, error: updateError } = await supabaseAdmin
          .from('audience_requests')
          .update({
            status: 'checked_in',
            checked_in_at: new Date().toISOString(),
            checked_in_by: user.id,
            check_in_method: checkMethod,
            updated_at: new Date().toISOString()
          })
          .eq('id', requestId)
          .select()
          .single();

        if (updateError) {
          console.error('Error checking in audience request:', updateError);
          return res.status(500).json({
            success: false,
            message: 'Erreur lors du check-in',
            error: updateError.message
          });
        }

        return res.status(200).json({
          success: true,
          message: 'Arrivée enregistrée',
          data: updated
        });
      }

      // Action: decline (Auth requise)
      if (action === 'decline') {
        const { id, reason } = actionData;

        if (!id) {
          return res.status(400).json({
            success: false,
            message: 'ID de la demande requis'
          });
        }

        const token = getAuthToken(req);
        if (!token) {
          return res.status(401).json({
            success: false,
            message: 'Authentification requise'
          });
        }

        const supabase = getSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !user) {
          return res.status(401).json({
            success: false,
            message: 'Token invalide'
          });
        }

        const { data: request, error: fetchError } = await supabaseAdmin
          .from('audience_requests')
          .select('*')
          .eq('id', id)
          .single();

        if (fetchError || !request) {
          return res.status(404).json({
            success: false,
            message: 'Demande non trouvée'
          });
        }

        if (request.status !== 'pending') {
          return res.status(400).json({
            success: false,
            message: 'Cette demande ne peut plus être déclinée'
          });
        }

        const { data: updated, error: updateError } = await supabaseAdmin
          .from('audience_requests')
          .update({
            status: 'declined',
            host_id: user.id,
            declined_reason: reason || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', id)
          .select()
          .single();

        if (updateError) {
          console.error('Error declining audience request:', updateError);
          return res.status(500).json({
            success: false,
            message: 'Erreur lors du refus',
            error: updateError.message
          });
        }

        return res.status(200).json({
          success: true,
          message: 'Demande déclinée',
          data: updated
        });
      }

      // Action: delete (Auth requise)
      if (action === 'delete') {
        const { id } = actionData;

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

        if (!id) {
          return res.status(400).json({
            success: false,
            message: 'ID de l\'audience requis'
          });
        }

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

      // Action: verify-code (Public)
      if (action === 'verify-code') {
        const { code } = actionData;

        if (!code) {
          return res.status(400).json({
            success: false,
            message: 'Code de vérification requis'
          });
        }

        const normalizedCode = code.trim().toUpperCase();

        if (normalizedCode.length !== 5) {
          return res.status(400).json({
            success: false,
            message: 'Le code doit contenir exactement 5 caractères'
          });
        }

        const { data: audience, error: fetchError } = await supabaseAdmin
          .from('audience_requests')
          .select(`
            *,
            service:entities!audience_requests_service_id_fkey(id, name, type)
          `)
          .eq('verification_code', normalizedCode)
          .single();

        if (fetchError || !audience) {
          return res.status(404).json({
            success: false,
            message: 'Code invalide. Aucune audience trouvée avec ce code.'
          });
        }

        if (audience.status !== 'confirmed' && audience.status !== 'checked_in') {
          return res.status(400).json({
            success: false,
            message: `Cette audience est en statut "${audience.status}" et ne peut pas être vérifiée.`,
            audience_status: audience.status
          });
        }

        const scheduledDate = new Date(audience.scheduled_datetime);
        const now = new Date();
        const isToday = scheduledDate.toDateString() === now.toDateString();

        return res.status(200).json({
          success: true,
          message: 'Code vérifié avec succès',
          data: {
            ...audience,
            is_today: isToday,
            scheduled_date_formatted: scheduledDate.toLocaleDateString('fr-FR', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            }),
            scheduled_time_formatted: audience.scheduled_time ? audience.scheduled_time.substring(0, 5) : null
          }
        });
      }

      // Action: verify-qr (Public)
      if (action === 'verify-qr') {
        const { data: qrDataString } = req.query;

        if (!qrDataString) {
          return res.status(400).json({
            success: false,
            message: 'Données QR code requises'
          });
        }

        let qrData;
        try {
          qrData = JSON.parse(decodeURIComponent(qrDataString));
        } catch (e) {
          return res.status(400).json({
            success: false,
            message: 'QR code invalide'
          });
        }

        const { requestId } = qrData;

        if (!requestId) {
          return res.status(400).json({
            success: false,
            message: 'ID de demande manquant dans le QR code'
          });
        }

        const { data: request, error: fetchError } = await supabaseAdmin
          .from('audience_requests')
          .select(`
            *,
            service:entities!audience_requests_service_id_fkey(id, name, type)
          `)
          .eq('id', requestId)
          .single();

        if (fetchError || !request) {
          return res.status(404).json({
            success: false,
            message: 'Demande non trouvée'
          });
        }

        const isValid = 
          request.service_name === qrData.serviceName &&
          request.scheduled_date === qrData.scheduledDate &&
          request.scheduled_time === qrData.scheduledTime;

        if (!isValid) {
          return res.status(400).json({
            success: false,
            message: 'QR code invalide ou expiré'
          });
        }

        return res.status(200).json({
          success: true,
          data: {
            id: request.id,
            requester_name: request.requester_name,
            service_name: request.service_name,
            scheduled_date: request.scheduled_date,
            scheduled_time: request.scheduled_time,
            status: request.status,
            is_valid: true
          }
        });
      }

      return res.status(400).json({
        success: false,
        message: `Action non reconnue: "${action}". Actions disponibles: create, validate, checkin, decline, delete, verify-code, verify-qr`
      });

    } catch (error) {
      console.error('Audiences action error:', error);
      return res.status(500).json({
        success: false,
        message: 'Erreur serveur',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Méthode non supportée
  return res.status(405).json({
    success: false,
    message: 'Method not allowed. Use GET or POST.'
  });
};
