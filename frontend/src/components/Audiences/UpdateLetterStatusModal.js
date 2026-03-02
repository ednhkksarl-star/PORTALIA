import React, { useState } from 'react';
import { supabase } from '../../services/supabase';
import { logOfficialAudienceAction } from '../../services/officialAudienceService';

const UpdateLetterStatusModal = ({ audience, profile, onClose, onSuccess, supabaseClient }) => {
  const [letterStatus, setLetterStatus] = useState(audience.letter_status || 'non_redigee');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const client = supabaseClient || supabase;
      
      // Mettre à jour le statut de la lettre
      const { error: updateError } = await client
        .from('audience_requests')
        .update({
          letter_status: letterStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', audience.id);

      if (updateError) throw updateError;

      // Enregistrer dans l'historique
      const statusLabels = {
        non_redigee: 'Non rédigée',
        en_cours: 'En cours de rédaction',
        redigee: 'Lettre rédigée',
        envoyee: 'Lettre envoyée',
      };

      await logOfficialAudienceAction(
        audience.id,
        'lettre_statut_modifie',
        profile.id,
        notes || `Statut de la lettre modifié: ${statusLabels[letterStatus]}`,
        audience.letter_status,
        letterStatus,
        { letter_status: letterStatus },
        supabaseClient
      );

      onSuccess();
    } catch (error) {
      console.error('Error updating letter status:', error);
      setError(error.message || 'Erreur lors de la mise à jour');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Mettre à jour le statut de la lettre</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        {/* Informations de l'audience */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold mb-2">Audience</h3>
          <div className="text-sm space-y-1">
            <div><strong>Demandeur:</strong> {audience.requester_name}</div>
            <div><strong>Objet:</strong> {audience.subject}</div>
            {audience.scheduled_date && (
              <div>
                <strong>Date programmée:</strong> {new Date(audience.scheduled_date).toLocaleDateString('fr-FR')}
                {audience.scheduled_time && ` à ${audience.scheduled_time.substring(0, 5)}`}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Statut de la lettre <span className="text-red-500">*</span>
              </label>
              <select
                value={letterStatus}
                onChange={(e) => setLetterStatus(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="non_redigee">Non rédigée</option>
                <option value="en_cours">En cours de rédaction</option>
                <option value="redigee">Lettre rédigée</option>
                <option value="envoyee">Lettre envoyée</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (optionnel)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="3"
                className="w-full border border-gray-300 rounded-lg px-4 py-2"
                placeholder="Notes sur la rédaction de la lettre..."
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Mise à jour...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save mr-2"></i>
                    Enregistrer
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateLetterStatusModal;

