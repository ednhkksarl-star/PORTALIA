const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Logo : chercher dans public/assets puis public (icône de lancement = logo à l'intérieur)
const possibleLogoPaths = [
  path.join(__dirname, '../public/assets/logo-kinshasa.png'),
  path.join(__dirname, '../public/logo-kinshasa.png'),
];
const logoPath = possibleLogoPaths.find(p => fs.existsSync(p)) || possibleLogoPaths[0];
const iconsDir = path.join(__dirname, '../public/icons');

// Fond bleu foncé RDC pour l'icône de lancement au bureau
const BG_R = 26;
const BG_G = 35;
const BG_B = 126;

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

async function generateIcons() {
  try {
    if (!fs.existsSync(logoPath)) {
      console.error('Logo not found. Tried:', possibleLogoPaths);
      process.exit(1);
    }

    const sizes = [
      { size: 192, name: 'icon-192.png' },
      { size: 512, name: 'icon-512.png' },
      { size: 180, name: 'apple-touch-icon.png' }
    ];

    for (const { size, name } of sizes) {
      const outputPath = path.join(iconsDir, name);
      // Marge pour que le logo tienne bien à l'intérieur du bouton (icône bureau / écran d'accueil) — ≈22 % de chaque côté
      const padding = Math.round(size * 0.22);
      const logoSize = size - 2 * padding;

      const logoBuf = await sharp(logoPath)
        .resize(logoSize, logoSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();

      await sharp({
        create: {
          width: size,
          height: size,
          channels: 3,
          background: { r: BG_R, g: BG_G, b: BG_B }
        }
      })
        .composite([{ input: logoBuf, left: padding, top: padding }])
        .png()
        .toFile(outputPath);

      console.log(`✓ Generated ${name} (${size}x${size}) — logo centré sur fond bleu`);
    }

    console.log('\n✅ Icônes PWA générées : logo à l\'intérieur de l\'icône de lancement.');
  } catch (error) {
    console.error('Error generating icons:', error);
    process.exit(1);
  }
}

generateIcons();

