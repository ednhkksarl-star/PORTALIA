import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../services/supabase';

/**
 * Module Agenda du VPM
 * - Vue calendrier (mois) avec couleurs par jour
 * - Synchronisation avec les audiences confirmées
 * - Gestion de la capacité max de visiteurs par jour
 */
const VPMAgenda = ({ profile, supabaseClient }) => {
  const client = supabaseClient || supabase;

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [eventsByDate, setEventsByDate] = useState({});
  const [daySettings, setDaySettings] = useState({});
  const [audienceCounts, setAudienceCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);

  const monthLabel = useMemo(() => {
    return currentDate.toLocaleDateString('fr-FR', {
      month: 'long',
      year: 'numeric',
    });
  }, [currentDate]);

  const firstDayOfMonth = useMemo(() => {
    return new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  }, [currentDate]);

  const lastDayOfMonth = useMemo(() => {
    return new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  }, [currentDate]);

  const calendarDays = useMemo(() => {
    const days = [];
    const start = new Date(firstDayOfMonth);
    const end = new Date(lastDayOfMonth);

    // Commencer la semaine le lundi
    const startDay = (start.getDay() + 6) % 7; // 0 = lundi
    start.setDate(start.getDate() - startDay);

    // 6 semaines d'affichage pour couvrir tous les cas
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(d);
    }
    return days;
  }, [firstDayOfMonth, lastDayOfMonth]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const fromDate = firstDayOfMonth.toISOString().split('T')[0];
      const toDate = lastDayOfMonth.toISOString().split('T')[0];

      // 1) Événements d'agenda
      const { data: events, error: eventsError } = await client
        .from('vpm_agenda_events')
        .select('*')
        .gte('event_date', fromDate)
        .lte('event_date', toDate)
        .order('event_date', { ascending: true });

      if (eventsError) throw eventsError;

      const eventsMap = {};
      (events || []).forEach((e) => {
        const key = e.event_date;
        if (!eventsMap[key]) eventsMap[key] = [];
        eventsMap[key].push(e);
      });

      // 2) Paramètres de capacité par jour
      const { data: settings, error: settingsError } = await client
        .from('vpm_agenda_day_settings')
        .select('*')
        .gte('day', fromDate)
        .lte('day', toDate);

      if (settingsError) throw settingsError;

      const settingsMap = {};
      (settings || []).forEach((s) => {
        settingsMap[s.day] = s;
      });

      // 3) Comptage des audiences confirmées / check-in
      const { data: audiences, error: audiencesError } = await client
        .from('audience_requests')
        .select('id, scheduled_date, status')
        .not('scheduled_date', 'is', null)
        .gte('scheduled_date', fromDate)
        .lte('scheduled_date', toDate)
        .in('status', ['confirmed', 'checked_in']);

      if (audiencesError) throw audiencesError;

      const counts = {};
      (audiences || []).forEach((a) => {
        const key = a.scheduled_date;
        counts[key] = (counts[key] || 0) + 1;
      });

      setEventsByDate(eventsMap);
      setDaySettings(settingsMap);
      setAudienceCounts(counts);
    } catch (e) {
      console.error('Erreur chargement agenda:', e);
      setError(
        e.message ||
          "Impossible de charger l'agenda. Vérifiez vos droits ou réessayez plus tard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate?.getFullYear(), currentDate?.getMonth()]);

  const getDateKey = (date) => date.toISOString().split('T')[0];

  const getDayInfo = (date) => {
    const key = getDateKey(date);
    const events = eventsByDate[key] || [];
    const settings = daySettings[key];
    const audiences = audienceCounts[key] || 0;

    const defaultCapacity = 4;
    const maxVisitors =
      settings?.max_visitors ??
      events.find((e) => e.max_visitors != null)?.max_visitors ??
      defaultCapacity;

    const blocked =
      events.some((e) => e.is_blocked) || (settings && settings.max_visitors === 0);

    let saturation = 'normal';
    if (blocked) {
      saturation = 'blocked';
    } else if (maxVisitors > 0) {
      const ratio = audiences / maxVisitors;
      if (ratio >= 1) saturation = 'full';
      else if (ratio >= 0.75) saturation = 'high';
    }

    return {
      key,
      events,
      settings,
      audiences,
      maxVisitors,
      blocked,
      saturation,
    };
  };

  const handlePrevMonth = () => {
    setCurrentDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };

  const openEditModal = (date, existingEvent = null) => {
    setSelectedDate(date);
    if (existingEvent) {
      setEditingEvent({
        ...existingEvent,
      });
    } else {
      const key = getDateKey(date);
      const info = getDayInfo(date);
      setEditingEvent({
        event_date: key,
        title: 'Travail',
        description: '',
        event_type: 'travail',
        color: '#00A896',
        is_blocked: info.blocked,
        max_visitors:
          info.settings?.max_visitors != null ? info.settings.max_visitors : 4,
        start_time: null,
        end_time: null,
        day_setting_notes: info.settings?.notes || '',
      });
    }
  };

  const closeEditModal = () => {
    setSelectedDate(null);
    setEditingEvent(null);
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingEvent) return;

    try {
      setSaving(true);
      setError('');

      const key = editingEvent.event_date;

      // 1) Upsert de l'événement principal de la journée
      const baseEvent = {
        event_date: key,
        title: editingEvent.title || 'Travail',
        description: editingEvent.description || null,
        event_type: editingEvent.event_type || null,
        color: editingEvent.color || '#00A896',
        is_blocked: !!editingEvent.is_blocked,
        max_visitors:
          editingEvent.max_visitors !== undefined
            ? editingEvent.max_visitors
            : null,
        start_time: editingEvent.start_time || null,
        end_time: editingEvent.end_time || null,
        created_by: profile?.id || null,
      };

      if (editingEvent.id) {
        const { error: updateError } = await client
          .from('vpm_agenda_events')
          .update(baseEvent)
          .eq('id', editingEvent.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await client
          .from('vpm_agenda_events')
          .insert([baseEvent]);
        if (insertError) throw insertError;
      }

      // 2) Upsert des paramètres de capacité du jour
      if (
        editingEvent.max_visitors != null ||
        editingEvent.day_setting_notes !== undefined
      ) {
        const { error: settingsError } = await client
          .from('vpm_agenda_day_settings')
          .upsert(
            [
              {
                day: key,
                max_visitors:
                  editingEvent.max_visitors != null
                    ? editingEvent.max_visitors
                    : 4,
                notes: editingEvent.day_setting_notes || null,
                created_by: profile?.id || null,
              },
            ],
            { onConflict: 'day' }
          );

        if (settingsError) throw settingsError;
      }

      await loadData();
      closeEditModal();
    } catch (eSave) {
      console.error('Erreur sauvegarde agenda:', eSave);
      setError(
        eSave.message || "Impossible d'enregistrer les informations de l'agenda."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!editingEvent || !editingEvent.id) {
      closeEditModal();
      return;
    }

    try {
      setSaving(true);
      setError('');

      const { error: deleteError } = await client
        .from('vpm_agenda_events')
        .delete()
        .eq('id', editingEvent.id);

      if (deleteError) throw deleteError;

      await loadData();
      closeEditModal();
    } catch (eDel) {
      console.error('Erreur suppression événement agenda:', eDel);
      setError(
        eDel.message || "Impossible de supprimer l'événement de l'agenda."
      );
    } finally {
      setSaving(false);
    }
  };

  const legend = (
    <div className="flex flex-wrap gap-3 mt-4 text-xs">
      <div className="flex items-center gap-1">
        <span className="w-3 h-3 rounded-full bg-green-500"></span>
        <span>Places disponibles</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
        <span>Quasi plein (&gt;= 75%)</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="w-3 h-3 rounded-full bg-red-500"></span>
        <span>Complet</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="w-3 h-3 rounded-full bg-gray-700"></span>
        <span>Jour bloqué / indisponible</span>
      </div>
    </div>
  );

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
            Agenda du VPM
          </h1>
          <p className="text-sm text-gray-500">
            Gérez l'emploi du temps et la capacité de réception. Les données
            sont synchronisées avec les audiences confirmées.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevMonth}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            <i className="fas fa-chevron-left"></i>
          </button>
          <div className="font-semibold text-gray-800 min-w-[140px] text-center">
            {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
          </div>
          <button
            onClick={handleNextMonth}
            className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            <i className="fas fa-chevron-right"></i>
          </button>
        </div>
      </div>

      {legend}

      <div className="mt-4 bg-white rounded-lg shadow overflow-hidden">
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200 text-xs sm:text-sm font-medium text-gray-600">
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => (
            <div key={d} className="px-2 py-2 text-center uppercase">
              {d}
            </div>
          ))}
        </div>
        {loading ? (
          <div className="py-10 text-center text-gray-500">
            <i className="fas fa-spinner fa-spin mr-2"></i>
            Chargement de l'agenda...
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-px bg-gray-200 text-xs sm:text-sm">
            {calendarDays.map((date) => {
              const key = getDateKey(date);
              const info = getDayInfo(date);
              const isCurrentMonth =
                date.getMonth() === currentDate.getMonth();
              const isToday =
                key === new Date().toISOString().split('T')[0];

              let bgClass = 'bg-white';
              let borderClass = 'border border-gray-200';
              let dotBg = 'bg-green-500';

              if (info.saturation === 'blocked') {
                bgClass = 'bg-gray-900 text-white';
                borderClass = 'border border-gray-800';
                dotBg = 'bg-gray-200';
              } else if (info.saturation === 'full') {
                bgClass = 'bg-red-100';
                borderClass = 'border border-red-300';
                dotBg = 'bg-red-500';
              } else if (info.saturation === 'high') {
                bgClass = 'bg-yellow-50';
                borderClass = 'border border-yellow-300';
                dotBg = 'bg-yellow-500';
              }

              const audiencesLabel =
                info.maxVisitors && info.maxVisitors > 0
                  ? `${info.audiences}/${info.maxVisitors}`
                  : `${info.audiences}`;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => openEditModal(date)}
                  className={`relative min-h-[72px] sm:min-h-[90px] p-1 sm:p-2 text-left ${bgClass} ${borderClass} ${
                    !isCurrentMonth ? 'opacity-40' : ''
                  } hover:ring-2 hover:ring-primary focus:outline-none`}
                >
                  <div className="flex justify-between items-center">
                    <span
                      className={`text-xs sm:text-sm font-semibold ${
                        isToday ? 'text-primary' : ''
                      }`}
                    >
                      {date.getDate()}
                    </span>
                    {info.audiences > 0 && (
                      <span
                        className={`text-[10px] sm:text-xs rounded-full px-1.5 py-0.5 bg-white bg-opacity-80 ${
                          info.saturation === 'full'
                            ? 'text-red-700'
                            : info.saturation === 'high'
                            ? 'text-yellow-700'
                            : 'text-green-700'
                        }`}
                      >
                        {audiencesLabel}
                      </span>
                    )}
                  </div>
                  {info.events.length > 0 && (
                    <div className="mt-1 space-y-1">
                      {info.events.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-center gap-1 text-[10px] sm:text-xs truncate"
                          style={{
                            color: ev.is_blocked ? '#ffffff' : '#111827',
                          }}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${ev.is_blocked ? 'bg-gray-200' : ''}`}
                            style={{
                              backgroundColor: ev.is_blocked
                                ? undefined
                                : ev.color || dotBg.replace('bg-', ''),
                            }}
                          ></span>
                          <span className="truncate">
                            {ev.title || 'Événement'}
                          </span>
                        </div>
                      ))}
                      {info.events.length > 2 && (
                        <div className="text-[10px] text-gray-500">
                          +{info.events.length - 2} autres
                        </div>
                      )}
                    </div>
                  )}
                  {info.audiences === 0 && info.events.length === 0 && (
                    <div className="mt-3 text-[10px] text-gray-300 italic">
                      Libre
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal d'édition / création pour un jour */}
      {selectedDate && editingEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center px-5 py-4 border-b">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Gérer la journée du{' '}
                  {selectedDate.toLocaleDateString('fr-FR', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </h2>
                <p className="text-xs text-gray-500">
                  Les paramètres ci-dessous impactent aussi le module
                  &quot;Audiences&quot; (couleur et saturation des dates).
                </p>
              </div>
              <button
                onClick={closeEditModal}
                className="text-gray-500 hover:text-gray-700"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>

            <form onSubmit={handleSave} className="px-5 py-4 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre de la journée / événement
                </label>
                <input
                  type="text"
                  value={editingEvent.title || ''}
                  onChange={(e) =>
                    setEditingEvent((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  placeholder="Ex: Réunions internes, Déplacements, Indisponible..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Heure de début (optionnel)
                  </label>
                  <input
                    type="time"
                    value={editingEvent.start_time || ''}
                    onChange={(e) =>
                      setEditingEvent((prev) => ({
                        ...prev,
                        start_time: e.target.value || null,
                      }))
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Heure de fin (optionnel)
                  </label>
                  <input
                    type="time"
                    value={editingEvent.end_time || ''}
                    onChange={(e) =>
                      setEditingEvent((prev) => ({
                        ...prev,
                        end_time: e.target.value || null,
                      }))
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type d&apos;événement
                </label>
                <select
                  value={editingEvent.event_type || 'travail'}
                  onChange={(e) =>
                    setEditingEvent((prev) => ({
                      ...prev,
                      event_type: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                >
                  <option value="travail">Travail</option>
                  <option value="reunion">Réunion</option>
                  <option value="deplacement">Déplacement</option>
                  <option value="indisponible">Indisponible</option>
                  <option value="autre">Autre</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Couleur (optionnelle)
                  </label>
                  <input
                    type="color"
                    value={editingEvent.color || '#00A896'}
                    onChange={(e) =>
                      setEditingEvent((prev) => ({
                        ...prev,
                        color: e.target.value,
                      }))
                    }
                    className="h-10 w-20 border border-gray-300 rounded cursor-pointer"
                  />
                </div>
                <div className="flex items-center mt-4 sm:mt-7">
                  <input
                    id="is_blocked"
                    type="checkbox"
                    checked={!!editingEvent.is_blocked}
                    onChange={(e) =>
                      setEditingEvent((prev) => ({
                        ...prev,
                        is_blocked: e.target.checked,
                        max_visitors: e.target.checked
                          ? 0
                          : prev.max_visitors === 0
                          ? 4
                          : prev.max_visitors,
                      }))
                    }
                    className="h-4 w-4 text-red-600 border-gray-300 rounded"
                  />
                  <label
                    htmlFor="is_blocked"
                    className="ml-2 text-sm text-gray-700"
                  >
                    Journée bloquée (aucune audience possible)
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Capacité maximale de visiteurs pour cette journée
                </label>
                <input
                  type="number"
                  min="0"
                  value={
                    editingEvent.max_visitors != null
                      ? editingEvent.max_visitors
                      : 4
                  }
                  onChange={(e) =>
                    setEditingEvent((prev) => ({
                      ...prev,
                      max_visitors:
                        e.target.value === ''
                          ? null
                          : parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Exemple : 4 personnes par jour. Mettre 0 pour bloquer la
                  journée.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes internes (optionnel)
                </label>
                <textarea
                  rows={3}
                  value={editingEvent.day_setting_notes || ''}
                  onChange={(e) =>
                    setEditingEvent((prev) => ({
                      ...prev,
                      day_setting_notes: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                  placeholder="Détails internes pour l'équipe (non visibles par le public)..."
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 pt-3 pb-4">
                <div className="text-xs text-gray-400">
                  Les audiences confirmées pour ce jour :{' '}
                  {getDayInfo(selectedDate).audiences}
                </div>
                <div className="flex gap-3 justify-end">
                  {editingEvent.id && (
                    <button
                      type="button"
                      onClick={handleDeleteEvent}
                      disabled={saving}
                      className="px-4 py-2 text-sm bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
                    >
                      <i className="fas fa-trash mr-1"></i> Supprimer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeEditModal}
                    disabled={saving}
                    className="px-4 py-2 text-sm bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 disabled:opacity-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 flex items-center"
                  >
                    {saving ? (
                      <>
                        <i className="fas fa-spinner fa-spin mr-2"></i>
                        Enregistrement...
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
      )}
    </div>
  );
};

export default VPMAgenda;


