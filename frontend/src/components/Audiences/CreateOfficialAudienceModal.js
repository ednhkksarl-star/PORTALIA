import React, { useState } from 'react';
import { supabase } from '../../services/supabase';
import { logOfficialAudienceAction } from '../../services/officialAudienceService';

const CreateOfficialAudienceModal = ({ profile, onClose, onSuccess, supabaseClient }) => {
  const [requesterType, setRequesterType] = useState('personne'); // 'personne' ou 'entite'
  const [formData, setFormData] = useState({
    requester_name: '',
    requester_email: '',
    requester_phone: '',
    requester_whatsapp: '',
    requester_company: '',
    requester_title: 'Mr',
    // Champs pour entités
    entity_name: '',
    entity_type: '',
    representative_name: '',
    representative_title: 'Mr',
    representative_function: '',
    subject: '',
    purpose: '',
    service_name: 'VPM',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation selon le type de demandeur
    if (requesterType === 'personne') {
      if (!formData.requester_name || !formData.subject) {
        setError('Veuillez remplir tous les champs obligatoires');
        return;
      }
    } else {
      // Validation pour entité
      if (!formData.entity_name || !formData.representative_name || !formData.subject) {
        setError('Veuillez remplir tous les champs obligatoires');
        return;
      }
    }

    setLoading(true);

    try {
      const client = supabaseClient || supabase;
      
      // Préparer les données selon le type de demandeur
      const audienceData = {
        service_name: formData.service_name,
        subject: formData.subject,
        purpose: formData.purpose,
        audience_type: 'officielle',
        status: 'enregistree',
        host_id: profile.id,
      };

      if (requesterType === 'personne') {
        // Personne physique
        audienceData.requester_name = formData.requester_name;
        audienceData.requester_email = formData.requester_email || 'non-specifie@example.com';
        audienceData.requester_phone = formData.requester_phone || '000000000';
        audienceData.requester_whatsapp = formData.requester_whatsapp || formData.requester_phone || '000000000';
        audienceData.requester_company = formData.requester_company || null;
        audienceData.requester_title = formData.requester_title;
      } else {
        // Entité : utiliser le nom de l'entité comme requester_name et le représentant dans company
        audienceData.requester_name = formData.entity_name;
        audienceData.requester_email = formData.requester_email || 'non-specifie@example.com';
        audienceData.requester_phone = formData.requester_phone || '000000000';
        audienceData.requester_whatsapp = formData.requester_whatsapp || formData.requester_phone || '000000000';
        // Stocker les infos du représentant et le type d'entité dans requester_company
        audienceData.requester_company = `${formData.entity_type ? formData.entity_type + ' - ' : ''}Représentant: ${formData.representative_title} ${formData.representative_name}${formData.representative_function ? ' (' + formData.representative_function + ')' : ''}`;
        audienceData.requester_title = formData.representative_title;
      }

      // Créer l'audience officielle
      const { data: audience, error: insertError } = await client
        .from('audience_requests')
        .insert(audienceData)
        .select()
        .single();

      if (insertError) throw insertError;

      // Enregistrer dans l'historique
      try {
        await logOfficialAudienceAction(
          audience.id,
          'enregistree',
          profile.id,
          `Audience officielle enregistrée par ${profile.full_name || profile.email}`,
          null,
          'enregistree',
          {},
          supabaseClient
        );
      } catch (historyError) {
        // Ne pas bloquer si l'historique échoue
        console.warn('Error logging history:', historyError);
      }

      onSuccess();
    } catch (error) {
      console.error('Error creating official audience:', error);
      setError(error.message || 'Erreur lors de la création de l\'audience');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Enregistrer une audience officielle</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* Sélection du type de demandeur */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type de demandeur <span className="text-red-500">*</span>
              </label>
              <select
                value={requesterType}
                onChange={(e) => {
                  setRequesterType(e.target.value);
                  // Réinitialiser les champs spécifiques
                  if (e.target.value === 'personne') {
                    setFormData({ ...formData, entity_name: '', entity_type: '', representative_name: '', representative_function: '' });
                  } else {
                    setFormData({ ...formData, requester_name: '', requester_title: 'Mr' });
                  }
                }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="personne">Personne physique</option>
                <option value="entite">Entité (Ambassade, Société, ONG, Organisme, etc.)</option>
              </select>
            </div>

            {requesterType === 'personne' ? (
              /* Formulaire pour personne physique */
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Titre <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.requester_title}
                      onChange={(e) => setFormData({ ...formData, requester_title: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                      required
                    >
                      <option value="Mr">Mr</option>
                      <option value="Mme">Mme</option>
                      <option value="Mlle">Mlle</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom complet <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.requester_name}
                      onChange={(e) => setFormData({ ...formData, requester_name: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Entreprise/Organisation
                  </label>
                  <input
                    type="text"
                    value={formData.requester_company}
                    onChange={(e) => setFormData({ ...formData, requester_company: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="Optionnel"
                  />
                </div>
              </>
            ) : (
              /* Formulaire pour entité */
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type d'entité
                  </label>
                  <select
                    value={formData.entity_type}
                    onChange={(e) => setFormData({ ...formData, entity_type: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="">Sélectionner...</option>
                    <option value="Ambassade">Ambassade</option>
                    <option value="Consulat">Consulat</option>
                    <option value="Société">Société</option>
                    <option value="ONG">ONG</option>
                    <option value="Organisme International">Organisme International</option>
                    <option value="Institution Publique">Institution Publique</option>
                    <option value="Institution Privée">Institution Privée</option>
                    <option value="Association">Association</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom de l'entité <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.entity_name}
                    onChange={(e) => setFormData({ ...formData, entity_name: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="Ex: Ambassade de France, ONG Médecins Sans Frontières..."
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Titre du représentant
                    </label>
                    <select
                      value={formData.representative_title}
                      onChange={(e) => setFormData({ ...formData, representative_title: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    >
                      <option value="Mr">Mr</option>
                      <option value="Mme">Mme</option>
                      <option value="Mlle">Mlle</option>
                      <option value="S.E.">S.E. (Son Excellence)</option>
                      <option value="S.E.M.">S.E.M. (Son Excellence Monsieur)</option>
                      <option value="S.E.Mme">S.E.Mme (Son Excellence Madame)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom du représentant <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.representative_name}
                      onChange={(e) => setFormData({ ...formData, representative_name: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Fonction du représentant
                  </label>
                  <input
                    type="text"
                    value={formData.representative_function}
                    onChange={(e) => setFormData({ ...formData, representative_function: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="Ex: Ambassadeur, Directeur, Président..."
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={formData.requester_email}
                onChange={(e) => setFormData({ ...formData, requester_email: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Téléphone
                </label>
                <input
                  type="tel"
                  value={formData.requester_phone}
                  onChange={(e) => setFormData({ ...formData, requester_phone: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  WhatsApp
                </label>
                <input
                  type="tel"
                  value={formData.requester_whatsapp}
                  onChange={(e) => setFormData({ ...formData, requester_whatsapp: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Service <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.service_name}
                onChange={(e) => setFormData({ ...formData, service_name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Objet <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Détails / Raison
              </label>
              <textarea
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                rows="4"
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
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
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check mr-2"></i>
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

export default CreateOfficialAudienceModal;

