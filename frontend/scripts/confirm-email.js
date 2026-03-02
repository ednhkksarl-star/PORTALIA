/**
 * Script pour confirmer l'email d'un utilisateur Supabase
 * 
 * Usage: node confirm-email.js <email>
 * 
 * Exemple: node confirm-email.js admin@misdac.cd
 */

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const fs = require('fs');

// Essayer de charger .env depuis plusieurs emplacements
const envPaths = [
  path.resolve(__dirname, '../.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '.env')
];

for (const envPath of envPaths) {
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
    break;
  }
}

// Chercher les variables dans plusieurs formats
const supabaseUrl = 
  process.env.REACT_APP_SUPABASE_URL || 
  process.env.SUPABASE_URL ||
  process.argv.find(arg => arg.startsWith('SUPABASE_URL='))?.split('=')[1];

const supabaseServiceRoleKey = 
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.argv.find(arg => arg.startsWith('SUPABASE_SERVICE_ROLE_KEY='))?.split('=')[1];

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('❌ Variables d\'environnement manquantes');
  console.error('\n📋 Options pour fournir les variables:');
  console.error('\n1. Créer un fichier .env dans frontend/ avec:');
  console.error('   REACT_APP_SUPABASE_URL=https://votre-projet.supabase.co');
  console.error('   SUPABASE_SERVICE_ROLE_KEY=votre-cle-service-role');
  console.error('\n2. Passer les variables en ligne de commande:');
  console.error('   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/confirm-email.js <email>');
  console.error('\n3. Les définir dans votre terminal avant d\'exécuter:');
  console.error('   set SUPABASE_URL=https://...');
  console.error('   set SUPABASE_SERVICE_ROLE_KEY=...');
  console.error('   node scripts/confirm-email.js <email>');
  console.error('\n💡 Pour récupérer SUPABASE_SERVICE_ROLE_KEY:');
  console.error('   1. Allez sur https://app.supabase.com');
  console.error('   2. Sélectionnez votre projet');
  console.error('   3. Settings → API → service_role key');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

async function confirmEmail(userEmail) {
  try {
    console.log(`🔄 Recherche de l'utilisateur: ${userEmail}...\n`);

    // Trouver l'utilisateur
    const { data: { users }, error: findError } = await supabaseAdmin.auth.admin.listUsers();

    if (findError) {
      throw new Error('Erreur lors de la recherche: ' + findError.message);
    }

    const user = users.find(u => u.email === userEmail);

    if (!user) {
      console.error(`❌ Utilisateur non trouvé: ${userEmail}`);
      console.log('\n📋 Utilisateurs disponibles:');
      users.slice(0, 10).forEach(u => {
        console.log(`   - ${u.email} (${u.email_confirmed_at ? '✅ confirmé' : '❌ non confirmé'})`);
      });
      if (users.length > 10) {
        console.log(`   ... et ${users.length - 10} autres`);
      }
      process.exit(1);
    }

    console.log(`✅ Utilisateur trouvé:`);
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Créé le: ${new Date(user.created_at).toLocaleString('fr-FR')}`);
    console.log(`   Email confirmé: ${user.email_confirmed_at ? '✅ Oui' : '❌ Non'}\n`);

    if (user.email_confirmed_at) {
      console.log('✅ L\'email est déjà confirmé!');
      console.log(`   Date de confirmation: ${new Date(user.email_confirmed_at).toLocaleString('fr-FR')}`);
      return;
    }

    // Confirmer l'email
    console.log('🔄 Confirmation de l\'email...');
    const { data: updatedUser, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      user.id,
      { email_confirm: true }
    );

    if (updateError) {
      throw new Error('Erreur lors de la confirmation: ' + updateError.message);
    }

    console.log('✅ Email confirmé avec succès!');
    console.log(`📧 L'utilisateur peut maintenant se connecter avec: ${userEmail}`);
    console.log(`\n💡 Vous pouvez maintenant vous connecter avec cet email et votre mot de passe.`);

  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    process.exit(1);
  }
}

// Vérifier les arguments
const userEmail = process.argv[2];

if (!userEmail) {
  console.error('❌ Email requis');
  console.log('\nUsage: node confirm-email.js <email>');
  console.log('Exemple: node confirm-email.js admin@misdac.cd');
  process.exit(1);
}

// Valider le format de l'email
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(userEmail)) {
  console.error('❌ Format d\'email invalide');
  process.exit(1);
}

confirmEmail(userEmail);

