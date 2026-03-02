const QRCode = require('qrcode');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

/**
 * Génère un QR code avec le logo de Kinshasa au centre
 * @param {string} data - Données à encoder dans le QR code
 * @param {string} requestId - ID de la demande pour nommer le fichier
 * @returns {Promise<{url: string, base64: string}>}
 */
async function generateQRCode(data, requestId) {
  try {
    // Générer le QR code en buffer
    const qrCodeBuffer = await QRCode.toBuffer(data, {
      errorCorrectionLevel: 'H', // Niveau élevé pour accommoder le logo
      type: 'png',
      width: 500,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Chemin du logo
    const logoPath = path.join(__dirname, '../public/assets/logo-kinshasa.png');
    
    // Vérifier si le logo existe
    let finalQRCode = qrCodeBuffer;
    
    if (fs.existsSync(logoPath)) {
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
    }

    // Créer le dossier de destination s'il n'existe pas
    const uploadsDir = path.join(__dirname, '../public/qr-codes');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Sauvegarder le fichier
    const filename = `qr-${requestId}-${Date.now()}.png`;
    const filepath = path.join(uploadsDir, filename);
    await sharp(finalQRCode).toFile(filepath);

    // Générer l'URL publique
    const url = `/qr-codes/${filename}`;

    // Convertir en base64 pour prévisualisation
    const base64 = finalQRCode.toString('base64');
    const base64DataUrl = `data:image/png;base64,${base64}`;

    return {
      url,
      filepath,
      base64: base64DataUrl
    };

  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Erreur lors de la génération du QR code: ' + error.message);
  }
}

module.exports = { generateQRCode };

