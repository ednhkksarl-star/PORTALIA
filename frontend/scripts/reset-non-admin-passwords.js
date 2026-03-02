/**
 * Script pour réinitialiser les mots de passe de tous les utilisateurs non-admin
 * 
 * Usage:
 *   cd frontend
 *   node scripts/reset-non-admin-passwords.js
 * 
 * Ou avec variables d'environnement:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/reset-non-admin-passwords.js
 */

const { createClient } = require('@supabase/supabase-js');

// Charger dotenv si disponible
try {
  require('dotenv').config();
} catch (e) {
  // dotenv non installé, on continue sans
}

// Lire les variables d'environnement
const supabaseUrl = process.env.SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL;
let supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Si pas dans les variables d'env, demander via argument CLI
if (!supabaseServiceRoleKey && process.argv.length > 2) {
  supabaseServiceRoleKey = process.argv[2];
}

if (!supabaseUrl) {
  console.error('❌ Erreur: SUPABASE_URL non trouvé dans les variables d\'environnement');
  console.log('💡 Vérifiez que REACT_APP_SUPABASE_URL est défini');
  process.exit(1);
}

if (!supabaseServiceRoleKey) {
  console.error('\n❌ Erreur: SUPABASE_SERVICE_ROLE_KEY non trouvé');
  console.log('\n💡 Options pour fournir la clé:');
  console.log('   1. Variable d\'environnement: SUPABASE_SERVICE_ROLE_KEY=...');
  console.log('   2. Argument CLI: node scripts/reset-non-admin-passwords.js VOTRE_CLE_ICI');
  console.log('   3. Récupérer depuis Vercel: vercel env pull');
  console.log('\n📋 Pour récupérer SUPABASE_SERVICE_ROLE_KEY:');
  console.log('   - Allez sur https://supabase.com/dashboard');
  console.log('   - Sélectionnez votre projet');
  console.log('   - Allez dans Settings > API');
  console.log('   - Copiez la "service_role" key (⚠️ gardez-la secrète!)\n');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
const NEW_PASSWORD = 'Misdac@2025';

async function resetNonAdminPasswords() {
  try {
    console.log('🔄 Début de la réinitialisation des mots de passe...\n');

    // Récupérer tous les utilisateurs
    console.log('📋 Récupération de la liste des utilisateurs...');
    const { data: { users }, error: usersError } = await supabaseAdmin.auth.admin.listUsers();

    if (usersError) {
      throw new Error('Erreur lors de la récupération des utilisateurs: ' + usersError.message);
    }

    console.log(`✅ ${users.length} utilisateur(s) trouvé(s)\n`);

    // Récupérer les profils pour vérifier les rôles
    console.log('📋 Récupération des profils...');
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select('id, role, full_name, email');

    if (profilesError) {
      console.warn('⚠️  Erreur lors de la récupération des profils:', profilesError.message);
    }

    // Créer un map des rôles par ID utilisateur
    const roleMap = new Map();
    (profiles || []).forEach(profile => {
      roleMap.set(profile.id, {
        role: profile.role,
        full_name: profile.full_name,
        email: profile.email
      });
    });

    // Filtrer les utilisateurs non-admin
    const nonAdminUsers = users.filter(user => {
      const profile = roleMap.get(user.id);
      const role = profile?.role;
      // Exclure admin_national et admin_provincial
      return role !== 'admin_national' && role !== 'admin_provincial';
    });

    console.log(`📊 Statistiques:`);
    console.log(`   - Total utilisateurs: ${users.length}`);
    console.log(`   - Non-admin: ${nonAdminUsers.length}`);
    console.log(`   - Admin (à exclure): ${users.length - nonAdminUsers.length}\n`);

    if (nonAdminUsers.length === 0) {
      console.log('✅ Aucun utilisateur non-admin à réinitialiser.');
      return;
    }

    // Demander confirmation
    console.log('⚠️  ATTENTION: Vous êtes sur le point de réinitialiser les mots de passe de:');
    nonAdminUsers.forEach((user, index) => {
      const profile = roleMap.get(user.id);
      console.log(`   ${index + 1}. ${user.email} (${profile?.full_name || 'N/A'}) - Rôle: ${profile?.role || 'N/A'}`);
    });
    console.log(`\n   Nouveau mot de passe: ${NEW_PASSWORD}\n`);

    // Réinitialiser les mots de passe
    console.log('🔄 Réinitialisation en cours...\n');
    const results = {
      success: [],
      errors: []
    };

    for (const user of nonAdminUsers) {
      try {
        const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
          user.id,
          { password: NEW_PASSWORD }
        );

        if (error) {
          console.error(`   ❌ ${user.email}: ${error.message}`);
          results.errors.push({
            email: user.email,
            error: error.message
          });
        } else {
          const profile = roleMap.get(user.id);
          console.log(`   ✅ ${user.email} (${profile?.full_name || 'N/A'}) - Mot de passe réinitialisé`);
          results.success.push({
            email: user.email,
            full_name: profile?.full_name,
            role: profile?.role,
            updated_at: data.user.updated_at
          });
        }
      } catch (error) {
        console.error(`   ❌ ${user.email}: ${error.message}`);
        results.errors.push({
          email: user.email,
          error: error.message
        });
      }
    }

    // Résumé
    console.log('\n' + '='.repeat(60));
    console.log('📊 RÉSUMÉ');
    console.log('='.repeat(60));
    console.log(`✅ Réussis: ${results.success.length}`);
    console.log(`❌ Erreurs: ${results.errors.length}`);
    console.log(`📝 Nouveau mot de passe pour tous: ${NEW_PASSWORD}`);
    console.log('='.repeat(60));

    if (results.errors.length > 0) {
      console.log('\n❌ Erreurs rencontrées:');
      results.errors.forEach(err => {
        console.log(`   - ${err.email}: ${err.error}`);
      });
    }

    console.log('\n✅ Opération terminée!\n');

  } catch (error) {
    console.error('\n❌ Erreur fatale:', error.message);
    process.exit(1);
  }
}

// Exécuter le script
resetNonAdminPasswords();

