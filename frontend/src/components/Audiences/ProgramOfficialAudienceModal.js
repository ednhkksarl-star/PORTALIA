import React, { useState } from 'react';
import { updateOfficialAudienceStatus, logOfficialAudienceAction } from '../../services/officialAudienceService';
import { supabase } from '../../services/supabase';

const ProgramOfficialAudienceModal = ({ audience, profile, onClose, onSuccess, supabaseClient }) => {
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Date minimale : aujourd'hui
  const minDate = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!scheduledDate || !scheduledTime) {
      setError('Veuillez remplir la date et l\'heure');
      return;
    }

    setLoading(true);

    try {
      const client = supabaseClient || supabase;
      
      // Mettre à jour l'audience : programmer
      const result = await updateOfficialAudienceStatus(
        audience.id,
        'programmee',
        null,
        null,
        null,
        scheduledDate,
        scheduledTime,
        supabaseClient
      );

      if (!result.success) {
        throw new Error(result.message || 'Erreur lors de la programmation');
      }

      // Enregistrer dans l'historique
      await logOfficialAudienceAction(
        audience.id,
        'programmee',
        profile.id,
        notes || `Programmée pour le ${new Date(scheduledDate).toLocaleDateString('fr-FR')} à ${scheduledTime}`,
        'en_attente_programmation',
        'programmee',
        { scheduled_date: scheduledDate, scheduled_time: scheduledTime },
        supabaseClient
      );

      // TODO: Envoyer une notification au secab pour rédiger la lettre
      // await sendNotification(secabId, 'Une audience officielle a été programmée, veuillez rédiger la lettre', ...);

      onSuccess();
    } catch (error) {
      console.error('Error programming audience:', error);
      setError(error.message || 'Erreur lors de la programmation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Programmer l'audience officielle</h2>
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
            {audience.requester_company && (
              <div><strong>Organisation:</strong> {audience.requester_company}</div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date de l'audience <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                min={minDate}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Heure de l'audience <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (optionnel)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="3"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                placeholder="Notes internes sur la programmation..."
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
                    Programmation...
                  </>
                ) : (
                  <>
                    <i className="fas fa-calendar-check mr-2"></i>
                    Programmer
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

export default ProgramOfficialAudienceModal;

