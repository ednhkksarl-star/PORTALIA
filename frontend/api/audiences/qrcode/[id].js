const { getSupabaseAdmin, handleCors } = require('../../_helpers/supabase');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

// Charger sharp de manière optionnelle (peut ne pas être disponible sur tous les environnements)
let sharp = null;
try {
  sharp = require('sharp');
} catch (e) {
  console.warn('Sharp not available, QR code will be generated without logo');
}

/**
 * GET /api/audiences/qrcode/:id
 * Génère et retourne le QR code avec logo pour une demande d'audience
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
      return res.status(400).json({
        success: false,
        message: 'ID de demande requis'
      });
    }

    const supabaseAdmin = getSupabaseAdmin();

    // Récupérer la demande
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

    // Générer les données du QR code
    const qrCodeData = request.qr_code_data || JSON.stringify({
      requestId: request.id,
      serviceName: request.service_name,
      scheduledDate: request.scheduled_date,
      scheduledTime: request.scheduled_time,
      requesterName: request.requester_name
    });

    // Générer le QR code en buffer
    const qrCodeBuffer = await QRCode.toBuffer(qrCodeData, {
      errorCorrectionLevel: 'H',
      type: 'png',
      width: 500,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Ajouter le logo si disponible et si sharp est installé
    let finalQRCode = qrCodeBuffer;
    
    if (sharp) {
      const logoPath = path.join(process.cwd(), 'public', 'assets', 'logo-kinshasa.png');

      if (fs.existsSync(logoPath)) {
        try {
          // Redimensionner le logo (20% du QR code)
          const logo = await sharp(logoPath)
            .resize(100, 100, {
              fit: 'contain',
              background: { r: 255, g: 255, b: 255, alpha: 1 }
            })
            .toBuffer();

          // Obtenir les dimensions du QR code
          const qrCodeMetadata = await sharp(qrCodeBuffer).metadata();
          const qrWidth = qrCodeMetadata.width;
          const qrHeight = qrCodeMetadata.height;

          // Position du logo au centre
          const logoSize = 100;
          const logoTop = Math.floor((qrHeight - logoSize) / 2);
          const logoLeft = Math.floor((qrWidth - logoSize) / 2);

          // Combiner le QR code et le logo
          finalQRCode = await sharp(qrCodeBuffer)
            .composite([{
              input: logo,
              top: logoTop,
              left: logoLeft
            }])
            .png()
            .toBuffer();
        } catch (logoError) {
          console.warn('Erreur lors de l\'ajout du logo:', logoError);
          // Continuer sans logo si erreur
        }
      }
    }

    // Retourner l'image
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(finalQRCode);

  } catch (error) {
    console.error('QR code generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du QR code',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

