/**
 * Script pour corriger l'email d'un utilisateur dans Supabase Auth
 * 
 * Usage:
 *   node scripts/fix-user-email.js OLD_EMAIL NEW_EMAIL
 */

const { createClient } = require('@supabase/supabase-js');

// Charger dotenv si disponible
try {
  require('dotenv').config();
} catch (e) {
  // dotenv non installé, on continue sans
}

const supabaseUrl = process.env.SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL;
let supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Si pas dans les variables d'env, demander via argument CLI
if (!supabaseServiceRoleKey && process.argv.length > 2) {
  supabaseServiceRoleKey = process.argv[3] || process.argv[2];
}

const oldEmail = process.argv[2] || 'coneiller@misdac.cd';
const newEmail = process.argv[3] || 'protocole@misdac.cd';

if (!supabaseUrl) {
  console.error('❌ Erreur: SUPABASE_URL non trouvé');
  process.exit(1);
}

if (!supabaseServiceRoleKey) {
  console.error('❌ Erreur: SUPABASE_SERVICE_ROLE_KEY non trouvé');
  console.log('💡 Utilisez: node scripts/fix-user-email.js OLD_EMAIL NEW_EMAIL SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

async function fixEmail() {
  try {
    console.log(`🔄 Recherche de l'utilisateur avec l'email: ${oldEmail}...\n`);

    // Trouver l'utilisateur par email
    const { data: { users }, error: findError } = await supabaseAdmin.auth.admin.listUsers();

    if (findError) {
      throw new Error('Erreur lors de la recherche: ' + findError.message);
    }

    const user = users.find(u => u.email === oldEmail || u.email === newEmail);

    if (!user) {
      console.error(`❌ Utilisateur non trouvé avec l'email: ${oldEmail}`);
      process.exit(1);
    }

    console.log(`✅ Utilisateur trouvé:`);
    console.log(`   ID: ${user.id}`);
    console.log(`   Email actuel: ${user.email}`);
    console.log(`   Nouveau email: ${newEmail}\n`);

    if (user.email === newEmail) {
      console.log('✅ L\'email est déjà correct!');
      
      // Vérifier aussi dans profiles
      const { data: profile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profile && profile.email !== newEmail) {
        console.log('🔄 Mise à jour de l\'email dans profiles...');
        const { error: updateError } = await supabaseAdmin
          .from('profiles')
          .update({ email: newEmail })
          .eq('id', user.id);

        if (updateError) {
          console.error('❌ Erreur lors de la mise à jour du profil:', updateError.message);
        } else {
          console.log('✅ Email mis à jour dans profiles');
        }
      }
      return;
    }

    // Mettre à jour l'email dans auth.users
    console.log('🔄 Mise à jour de l\'email dans Supabase Auth...');
    const { data: updatedUser, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      user.id,
      { email: newEmail }
    );

    if (updateError) {
      throw new Error('Erreur lors de la mise à jour: ' + updateError.message);
    }

    console.log('✅ Email mis à jour dans auth.users');

    // Mettre à jour aussi dans profiles
    console.log('🔄 Mise à jour de l\'email dans profiles...');
    const { error: profileUpdateError } = await supabaseAdmin
      .from('profiles')
      .update({ email: newEmail })
      .eq('id', user.id);

    if (profileUpdateError) {
      console.warn('⚠️  Erreur lors de la mise à jour du profil:', profileUpdateError.message);
    } else {
      console.log('✅ Email mis à jour dans profiles');
    }

    console.log('\n✅ Opération terminée avec succès!');
    console.log(`📧 L'utilisateur peut maintenant se connecter avec: ${newEmail}`);

  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    process.exit(1);
  }
}

fixEmail();

