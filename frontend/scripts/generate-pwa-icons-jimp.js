/**
 * Génération des icônes PWA avec Jimp (JavaScript pur, pas de binaires natifs).
 * Utiliser ce script si "sharp" ne se charge pas (ex. darwin-arm64).
 * Usage: node scripts/generate-pwa-icons-jimp.js
 */
const path = require('path');
const fs = require('fs');

const possibleLogoPaths = [
  path.join(__dirname, '../public/assets/logo-kinshasa.png'),
  path.join(__dirname, '../public/logo-kinshasa.png'),
];
const logoPath = possibleLogoPaths.find(p => fs.existsSync(p)) || possibleLogoPaths[0];
const iconsDir = path.join(__dirname, '../public/icons');

const BG_HEX = 0x1a237eff; // bleu foncé RDC (26, 35, 126)
const PADDING_RATIO = 0.22; // logo à l'intérieur, ~22 % marge

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

async function generateIcons() {
  let Jimp;
  try {
    Jimp = require('jimp');
  } catch (e) {
    console.error('Jimp non installé. Exécutez: npm install jimp');
    process.exit(1);
  }

  if (!fs.existsSync(logoPath)) {
    console.error('Logo introuvable. Tried:', possibleLogoPaths);
    process.exit(1);
  }

  const sizes = [
    { size: 192, name: 'icon-192.png' },
    { size: 512, name: 'icon-512.png' },
    { size: 180, name: 'apple-touch-icon.png' },
  ];

  const logo = await Jimp.read(logoPath);

  for (const { size, name } of sizes) {
    const outputPath = path.join(iconsDir, name);
    const padding = Math.round(size * PADDING_RATIO);
    const logoSize = size - 2 * padding;

    const bg = new Jimp(size, size, BG_HEX);
    const resizedLogo = logo.clone().contain(logoSize, logoSize);
    bg.composite(resizedLogo, padding, padding);
    await bg.writeAsync(outputPath);

    console.log(`✓ Generated ${name} (${size}x${size}) — logo centré sur fond bleu`);
  }

  console.log('\n✅ Icônes PWA générées (Jimp).');
}

generateIcons().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
