/**
 * ============================================
 * SCRIPT POUR CRÉER L'UTILISATEUR ADMIN NATIONAL
 * ============================================
 * Email: admin@misdac.cd
 * Mot de passe: Lisu@2025
 * Rôle: admin_national
 * ============================================
 * 
 * UTILISATION:
 * 1. Installez les dépendances: npm install @supabase/supabase-js dotenv
 * 2. Créez un fichier .env avec vos variables Supabase
 * 3. Exécutez: node CREER_ADMIN.js
 * ============================================
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configuration Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // ⚠️ Service Role Key (pas anon key!)

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('❌ Erreur: SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être définis dans .env');
  console.error('');
  console.error('Exemple de fichier .env:');
  console.error('SUPABASE_URL=https://votre-projet.supabase.co');
  console.error('SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...');
  process.exit(1);
}

// Créer le client Supabase Admin (avec service_role key)
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Informations de l'admin
const adminData = {
  email: 'admin@misdac.cd',
  password: 'Lisu@2025',
  full_name: 'Administrateur National',
  role: 'admin_national',
  entity_id: null // Admin national n'a pas d'entité spécifique
};

async function createAdminUser() {
  try {
    console.log('🚀 Création de l\'utilisateur admin...');
    console.log(`   Email: ${adminData.email}`);
    console.log(`   Rôle: ${adminData.role}`);
    console.log('');

    // Vérifier si l'utilisateur existe déjà
    const { data: existingUsers, error: checkError } = await supabaseAdmin.auth.admin.listUsers();
    
    if (checkError) {
      console.error('❌ Erreur lors de la vérification des utilisateurs:', checkError.message);
      throw checkError;
    }

    const existingUser = existingUsers.users.find(u => u.email === adminData.email);

    if (existingUser) {
      console.log('⚠️  L\'utilisateur existe déjà dans auth.users');
      console.log(`   ID: ${existingUser.id}`);
      console.log('');

      // Vérifier si le profil existe
      const { data: existingProfile, error: profileCheckError } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', existingUser.id)
        .single();

      if (profileCheckError && profileCheckError.code !== 'PGRST116') { // PGRST116 = not found
        console.error('❌ Erreur lors de la vérification du profil:', profileCheckError.message);
        throw profileCheckError;
      }

      if (existingProfile) {
        // Mettre à jour le profil existant
        console.log('📝 Mise à jour du profil existant...');
        const { data: updatedProfile, error: updateError } = await supabaseAdmin
          .from('profiles')
          .update({
            email: adminData.email,
            full_name: adminData.full_name,
            role: adminData.role,
            entity_id: adminData.entity_id,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingUser.id)
          .select()
          .single();

        if (updateError) {
          console.error('❌ Erreur lors de la mise à jour du profil:', updateError.message);
          throw updateError;
        }

        console.log('✅ Profil mis à jour avec succès!');
        console.log('');
        console.log('📋 Informations:');
        console.log(`   ID: ${updatedProfile.id}`);
        console.log(`   Email: ${updatedProfile.email}`);
        console.log(`   Nom: ${updatedProfile.full_name}`);
        console.log(`   Rôle: ${updatedProfile.role}`);
        console.log('');
        console.log('⚠️  Note: Le mot de passe n\'a pas été modifié.');
        console.log('   Pour changer le mot de passe, utilisez le Dashboard Supabase ou réinitialisez-le.');
        return;
      } else {
        // Créer le profil pour l'utilisateur existant
        console.log('📝 Création du profil pour l\'utilisateur existant...');
        const { data: newProfile, error: createError } = await supabaseAdmin
          .from('profiles')
          .insert([{
            id: existingUser.id,
            email: adminData.email,
            full_name: adminData.full_name,
            role: adminData.role,
            entity_id: adminData.entity_id
          }])
          .select()
          .single();

        if (createError) {
          console.error('❌ Erreur lors de la création du profil:', createError.message);
          throw createError;
        }

        console.log('✅ Profil créé avec succès!');
        console.log('');
        console.log('📋 Informations:');
        console.log(`   ID: ${newProfile.id}`);
        console.log(`   Email: ${newProfile.email}`);
        console.log(`   Nom: ${newProfile.full_name}`);
        console.log(`   Rôle: ${newProfile.role}`);
        return;
      }
    }

    // Créer l'utilisateur dans auth.users
    console.log('📝 Création de l\'utilisateur dans auth.users...');
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: adminData.email,
      password: adminData.password,
      email_confirm: true, // Auto-confirmer l'email (pas besoin de vérification)
      user_metadata: {
        full_name: adminData.full_name,
        role: adminData.role
      }
    });

    if (authError) {
      console.error('❌ Erreur lors de la création de l\'utilisateur:', authError.message);
      throw authError;
    }

    console.log('✅ Utilisateur créé dans auth.users');
    console.log(`   ID: ${authData.user.id}`);
    console.log('');

    // Créer le profil
    console.log('📝 Création du profil...');
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert([{
        id: authData.user.id,
        email: adminData.email,
        full_name: adminData.full_name,
        role: adminData.role,
        entity_id: adminData.entity_id
      }])
      .select()
      .single();

    if (profileError) {
      console.error('❌ Erreur lors de la création du profil:', profileError.message);
      console.error('⚠️  L\'utilisateur a été créé dans auth.users mais le profil a échoué.');
      console.error('   Vous devrez créer le profil manuellement ou supprimer l\'utilisateur.');
      throw profileError;
    }

    console.log('✅ Profil créé avec succès!');
    console.log('');
    console.log('🎉 Utilisateur admin créé avec succès!');
    console.log('');
    console.log('📋 Informations de connexion:');
    console.log(`   Email: ${adminData.email}`);
    console.log(`   Mot de passe: ${adminData.password}`);
    console.log(`   Rôle: ${adminData.role}`);
    console.log('');
    console.log('📋 Informations techniques:');
    console.log(`   User ID: ${authData.user.id}`);
    console.log(`   Profile ID: ${profileData.id}`);
    console.log(`   Email confirmé: ${authData.user.email_confirmed_at ? 'Oui' : 'Non'}`);
    console.log('');

  } catch (error) {
    console.error('');
    console.error('❌ Erreur:', error.message);
    console.error('');
    if (error.details) {
      console.error('Détails:', error.details);
    }
    process.exit(1);
  }
}

// Exécuter le script
createAdminUser()
  .then(() => {
    console.log('✅ Script terminé avec succès!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
  });

