import { supabase } from './supabase';

/**
 * Enregistre une action dans l'historique des audiences officielles
 */
export const logOfficialAudienceAction = async (
  audienceId,
  action,
  performedBy,
  notes = null,
  previousStatus = null,
  newStatus = null,
  metadata = {},
  supabaseClient = null
) => {
  try {
    const client = supabaseClient || supabase;
    
    const { data, error } = await client.rpc('log_official_audience_action', {
      p_audience_id: audienceId,
      p_action: action,
      p_performed_by: performedBy,
      p_notes: notes,
      p_previous_status: previousStatus,
      p_new_status: newStatus,
      p_metadata: metadata,
    });

    if (error) {
      // Si la fonction RPC n'existe pas, insérer directement
      if (error.message.includes('function') || error.message.includes('does not exist')) {
        const { error: insertError } = await client
          .from('official_audience_history')
          .insert({
            audience_id: audienceId,
            action,
            performed_by: performedBy,
            notes,
            previous_status: previousStatus,
            new_status: newStatus,
            metadata,
          });

        if (insertError) throw insertError;
        return { success: true };
      }
      throw error;
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error logging official audience action:', error);
    throw error;
  }
};

/**
 * Récupère l'historique d'une audience officielle
 */
export const getOfficialAudienceHistory = async (audienceId, supabaseClient = null) => {
  try {
    const client = supabaseClient || supabase;
    
    const { data, error } = await client
      .from('official_audience_history')
      .select(`
        *,
        performed_by_profile:profiles!official_audience_history_performed_by_fkey(id, full_name, email)
      `)
      .eq('audience_id', audienceId)
      .order('performed_at', { ascending: false });

    if (error) throw error;

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching official audience history:', error);
    return { success: false, message: error.message, data: [] };
  }
};

/**
 * Met à jour le statut d'une audience officielle
 */
export const updateOfficialAudienceStatus = async (
  audienceId,
  newStatus,
  letterStatus = null,
  assignedTo = null,
  assignedBy = null,
  scheduledDate = null,
  scheduledTime = null,
  supabaseClient = null
) => {
  try {
    const client = supabaseClient || supabase;
    
    const updateData = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };

    if (letterStatus !== null) {
      updateData.letter_status = letterStatus;
    }

    if (assignedTo !== null) {
      updateData.assigned_to = assignedTo;
      updateData.assigned_at = new Date().toISOString();
    }

    if (assignedBy !== null) {
      updateData.assigned_by = assignedBy;
    }

    if (scheduledDate !== null) {
      updateData.scheduled_date = scheduledDate;
    }

    if (scheduledTime !== null) {
      updateData.scheduled_time = scheduledTime;
      if (scheduledDate) {
        updateData.scheduled_datetime = new Date(`${scheduledDate}T${scheduledTime}`).toISOString();
      }
    }

    const { data, error } = await client
      .from('audience_requests')
      .update(updateData)
      .eq('id', audienceId)
      .select()
      .single();

    if (error) throw error;

    return { success: true, data };
  } catch (error) {
    console.error('Error updating official audience status:', error);
    return { success: false, message: error.message };
  }
};

