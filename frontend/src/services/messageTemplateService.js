import { supabase } from './supabase';

/**
 * Service pour gérer les templates de messages et générer les messages automatiquement
 */

/**
 * Récupère un template par type
 */
export const getTemplate = async (templateType) => {
  try {
    const { data, error } = await supabase
      .from('message_templates')
      .select('*')
      .eq('template_type', templateType)
      .eq('is_active', true)
      .eq('is_default', true)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  } catch (error) {
    console.error('Erreur récupération template:', error);
    throw error;
  }
};

/**
 * Remplace les variables dans un template
 */
export const replaceTemplateVariables = (template, variables) => {
  let content = template.content || template;
  
  // Remplacer toutes les variables {{variable_name}}
  Object.keys(variables).forEach(key => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    const value = variables[key] || '';
    content = content.replace(regex, value);
  });
  
  return content;
};

/**
 * Formate une date pour les messages
 */
export const formatDateForMessage = (dateString) => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const options = { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  };
  
  return date.toLocaleDateString('fr-FR', options);
};

/**
 * Formate une heure pour les messages
 */
export const formatTimeForMessage = (timeString) => {
  if (!timeString) return '';
  
  // Si c'est déjà au format HH:MM, retourner tel quel
  if (timeString.match(/^\d{2}:\d{2}$/)) {
    return timeString;
  }
  
  // Sinon, essayer de parser
  const time = new Date(`2000-01-01T${timeString}`);
  return time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
};

/**
 * Génère un message automatiquement à partir d'un template
 */
export const generateMessage = async (templateType, audienceRequest, decision = null) => {
  try {
    // Récupérer le template
    const template = await getTemplate(templateType);
    
    if (!template) {
      throw new Error(`Template non trouvé pour le type: ${templateType}`);
    }
    
    // Préparer les variables
    // Le service est récupéré dynamiquement depuis la base de données
    const serviceName = audienceRequest.service_name || audienceRequest.service?.name || 'Service demandé';
    const variables = {
      requester_title: audienceRequest.requester_title || '',
      requester_name: audienceRequest.requester_name || '',
      service_name: serviceName,
    };
    
    // Variables selon le type de template
    if (templateType === 'validation') {
      variables.scheduled_date = formatDateForMessage(audienceRequest.scheduled_date);
      variables.scheduled_time = formatTimeForMessage(audienceRequest.scheduled_time);
      // Le code de vérification sera ajouté après génération
      variables.verification_code = '{{verification_code}}'; // Placeholder
    } else if (templateType === 'cancellation') {
      variables.scheduled_date = formatDateForMessage(audienceRequest.scheduled_date);
      variables.scheduled_time = formatTimeForMessage(audienceRequest.scheduled_time);
      variables.cancellation_reason = decision?.cancellation_reason || 'Non spécifié';
    } else if (templateType === 'reschedule') {
      variables.old_scheduled_date = formatDateForMessage(audienceRequest.scheduled_date);
      variables.old_scheduled_time = formatTimeForMessage(audienceRequest.scheduled_time);
      variables.new_scheduled_date = formatDateForMessage(decision?.new_scheduled_date);
      variables.new_scheduled_time = formatTimeForMessage(decision?.new_scheduled_time);
      variables.reschedule_reason = decision?.reschedule_reason || 'Non spécifié';
      variables.verification_code = '{{verification_code}}'; // Placeholder
    }
    
    // Générer le message
    let message = replaceTemplateVariables(template, variables);
    
    return {
      message,
      template_id: template.id,
      template_name: template.template_name
    };
  } catch (error) {
    console.error('Erreur génération message:', error);
    throw error;
  }
};

/**
 * Nettoie un numéro de téléphone pour WhatsApp
 */
export const cleanPhoneNumber = (phone) => {
  if (!phone) return '';
  
  // Retirer tous les caractères non numériques sauf le +
  let cleaned = phone.replace(/[^\d+]/g, '');
  
  // Si commence par 243, ajouter le +
  if (cleaned.startsWith('243') && !cleaned.startsWith('+243')) {
    cleaned = '+' + cleaned;
  }
  
  // Si ne commence pas par +, ajouter +243
  if (!cleaned.startsWith('+')) {
    cleaned = '+243' + cleaned;
  }
  
  return cleaned;
};

/**
 * Génère l'URL WhatsApp avec le message pré-rempli
 */
export const generateWhatsAppUrl = (phoneNumber, message) => {
  const cleanedPhone = cleanPhoneNumber(phoneNumber);
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanedPhone.replace('+', '')}?text=${encodedMessage}`;
};

