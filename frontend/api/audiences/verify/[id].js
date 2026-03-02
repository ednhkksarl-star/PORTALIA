const { getSupabaseAdmin, handleCors } = require('../../_helpers/supabase');

/**
 * GET /api/audiences/verify/[id]
 * Route publique pour vérifier une audience via son ID
 * Retourne une page HTML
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
    const { id } = req.query;

    if (!id) {
      return res.status(400).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Erreur - Vérification d'Audience</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .error { color: red; }
          </style>
        </head>
        <body>
          <h1 class="error">Erreur</h1>
          <p>ID de demande requis</p>
        </body>
        </html>
      `);
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return res.status(500).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Erreur - Service Indisponible</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .error { color: red; }
          </style>
        </head>
        <body>
          <h1 class="error">Service Indisponible</h1>
          <p>Le service de vérification est temporairement indisponible.</p>
        </body>
        </html>
      `);
    }

    // Récupérer la demande
    const { data: request, error: fetchError } = await supabaseAdmin
      .from('audience_requests')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !request) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Demande Non Trouvée</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .error { color: #d32f2f; }
            .icon { font-size: 48px; margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon">❌</div>
            <h1 class="error">Demande Non Trouvée</h1>
            <p>Aucune demande d'audience trouvée avec cet identifiant.</p>
          </div>
        </body>
        </html>
      `);
    }

    // Cas "en attente"
    if (request.status === 'pending') {
      return res.status(200).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Demande en Attente</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .pending { color: #ff9800; }
            .icon { font-size: 48px; margin-bottom: 20px; }
            .info { background: #fff3cd; padding: 15px; border-radius: 5px; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="icon">⏳</div>
            <h1 class="pending">Demande en Attente</h1>
            <p><strong>${request.requester_title || ''} ${request.requester_name}</strong></p>
            <p>Service demandé : ${request.service_name}</p>
            <div class="info">
              <p>Votre demande d'audience est en attente de validation. Vous recevrez une notification une fois qu'elle sera traitée.</p>
            </div>
          </div>
        </body>
        </html>
      `);
    }

    // Cas "confirmée" - afficher les détails et QR code
    if (request.status === 'confirmed' || request.status === 'checked_in') {
      const scheduledDate = request.scheduled_datetime 
        ? new Date(request.scheduled_datetime).toLocaleDateString('fr-FR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        : `${request.scheduled_date} à ${request.scheduled_time}`;

      // Utiliser l'API URL moderne au lieu de concaténation de strings
      const baseUrlString = req.headers.host 
        ? `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}`
        : 'https://portalia.vercel.app';
      const baseUrl = new URL(baseUrlString);
      const qrCodeUrl = new URL(`/api/audiences/qrcode/${id}`, baseUrl).toString();

      return res.status(200).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Audience Confirmée</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              margin: 0; 
              padding: 20px; 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
            }
            .container { 
              max-width: 600px; 
              margin: 0 auto; 
              background: white; 
              padding: 30px; 
              border-radius: 15px; 
              box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #00A896;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .success { color: #00A896; font-size: 36px; margin-bottom: 10px; }
            .verified { background: #d4edda; color: #155724; padding: 10px; border-radius: 5px; margin-bottom: 20px; }
            .info-section { margin: 20px 0; padding: 15px; background: #f8f9fa; border-radius: 8px; }
            .info-section h3 { margin-top: 0; color: #333; }
            .info-row { margin: 10px 0; }
            .info-label { font-weight: bold; color: #666; }
            .info-value { color: #333; }
            .qr-container { text-align: center; margin: 30px 0; }
            .qr-code { max-width: 200px; border: 3px solid #00A896; border-radius: 10px; padding: 10px; background: white; }
            .code-container { 
              background: #e3f2fd; 
              padding: 20px; 
              border-radius: 10px; 
              margin: 20px 0;
              text-align: center;
            }
            .verification-code {
              font-size: 32px;
              font-weight: bold;
              font-family: monospace;
              letter-spacing: 5px;
              color: #1976d2;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #ddd;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="success">✅</div>
              <h1 style="color: #00A896; margin: 0;">Audience Confirmée</h1>
            </div>
            
            <div class="verified">
              <strong>✓ Votre demande d'audience a été validée</strong>
            </div>

            <div class="info-section">
              <h3>Informations du Demandeur</h3>
              <div class="info-row">
                <span class="info-label">Nom :</span>
                <span class="info-value">${request.requester_title || ''} ${request.requester_name}</span>
              </div>
              ${request.requester_email ? `
              <div class="info-row">
                <span class="info-label">Email :</span>
                <span class="info-value">${request.requester_email}</span>
              </div>
              ` : ''}
              ${request.requester_phone ? `
              <div class="info-row">
                <span class="info-label">Téléphone :</span>
                <span class="info-value">${request.requester_phone}</span>
              </div>
              ` : ''}
            </div>

            <div class="info-section">
              <h3>Détails de l'Audience</h3>
              <div class="info-row">
                <span class="info-label">Service :</span>
                <span class="info-value">${request.service_name}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Date et Heure :</span>
                <span class="info-value"><strong>${scheduledDate}</strong></span>
              </div>
              ${request.subject ? `
              <div class="info-row">
                <span class="info-label">Objet :</span>
                <span class="info-value">${request.subject}</span>
              </div>
              ` : ''}
            </div>

            ${request.verification_code ? `
            <div class="code-container">
              <p style="margin: 0 0 10px 0; color: #666;"><strong>Code de Vérification</strong></p>
              <div class="verification-code">${request.verification_code}</div>
              <p style="margin: 10px 0 0 0; font-size: 12px; color: #666;">
                Présentez ce code au service protocole lors de votre arrivée
              </p>
            </div>
            ` : ''}

            ${request.qr_code_image_url ? `
            <div class="qr-container">
              <p><strong>QR Code de Confirmation</strong></p>
              <img src="${qrCodeUrl}" alt="QR Code" class="qr-code" />
              <p style="font-size: 12px; color: #666; margin-top: 10px;">
                Ce QR code peut être scanné par le service protocole pour vérifier votre audience
              </p>
            </div>
            ` : ''}

            <div class="footer">
              <p>Ministère de l'Intérieur, Sécurité, Décentralisation et Affaires Coutumières</p>
              <p>ID de la demande : ${id.substring(0, 8)}...</p>
            </div>
          </div>
        </body>
        </html>
      `);
    }

    // Autres statuts
    return res.status(200).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Statut de l'Audience</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Statut : ${request.status}</h1>
          <p>${request.requester_title || ''} ${request.requester_name}</p>
          <p>Service : ${request.service_name}</p>
        </div>
      </body>
      </html>
    `);

  } catch (error) {
    console.error('Verify audience error:', error);
    return res.status(500).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Erreur Serveur</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
          .error { color: red; }
        </style>
      </head>
      <body>
        <h1 class="error">Erreur Serveur</h1>
        <p>Une erreur s'est produite lors de la vérification.</p>
      </body>
      </html>
    `);
  }
};

