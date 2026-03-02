import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../services/supabase';

/**
 * Petit calendrier compact utilisé dans l'onglet Audiences
 * - Lit les mêmes données que l'Agenda VPM (vpm_agenda_*, audience_requests)
 * - Affiche une vue mois avec couleurs (vert/jaune/rouge/gris)
 * - Optionnellement, permet de sélectionner une date pour filtrer la liste
 */
const AudienceCompactCalendar = ({
  supabaseClient,
  selectedDate,
  onSelectDate,
}) => {
  const client = supabaseClient || supabase;

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [eventsByDate, setEventsByDate] = useState({});
  const [daySettings, setDaySettings] = useState({});
  const [audienceCounts, setAudienceCounts] = useState({});
  const [loading, setLoading] = useState(true);

  const firstDayOfMonth = useMemo(
    () => new Date(currentDate.getFullYear(), currentDate.getMonth(), 1),
    [currentDate],
  );

  const lastDayOfMonth = useMemo(
    () => new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0),
    [currentDate],
  );

  const calendarDays = useMemo(() => {
    const days = [];
    const start = new Date(firstDayOfMonth);

    const startDay = (start.getDay() + 6) % 7; // lundi = 0
    start.setDate(start.getDate() - startDay);

    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(d);
    }
    return days;
  }, [firstDayOfMonth]);

  const getDateKey = (date) => date.toISOString().split('T')[0];

  const loadData = async () => {
    try {
      setLoading(true);
      const fromDate = firstDayOfMonth.toISOString().split('T')[0];
      const toDate = lastDayOfMonth.toISOString().split('T')[0];

      // Événements agenda
      const { data: events } = await client
        .from('vpm_agenda_events')
        .select('event_date, is_blocked, max_visitors')
        .gte('event_date', fromDate)
        .lte('event_date', toDate);

      const eventsMap = {};
      (events || []).forEach((e) => {
        const key = e.event_date;
        if (!eventsMap[key]) eventsMap[key] = [];
        eventsMap[key].push(e);
      });

      // Paramètres jour
      const { data: settings } = await client
        .from('vpm_agenda_day_settings')
        .select('day, max_visitors')
        .gte('day', fromDate)
        .lte('day', toDate);

      const settingsMap = {};
      (settings || []).forEach((s) => {
        settingsMap[s.day] = s;
      });

      // Comptage audiences confirmées / check-in
      const { data: audiences } = await client
        .from('audience_requests')
        .select('scheduled_date, status')
        .not('scheduled_date', 'is', null)
        .gte('scheduled_date', fromDate)
        .lte('scheduled_date', toDate)
        .in('status', ['confirmed', 'checked_in']);

      const counts = {};
      (audiences || []).forEach((a) => {
        const key = a.scheduled_date;
        counts[key] = (counts[key] || 0) + 1;
      });

      setEventsByDate(eventsMap);
      setDaySettings(settingsMap);
      setAudienceCounts(counts);
    } catch (e) {
      console.error('Erreur chargement compact agenda:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate?.getFullYear(), currentDate?.getMonth()]);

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

    return { key, audiences, maxVisitors, blocked, saturation };
  };

  const handlePrevMonth = () => {
    setCurrentDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
  };

  const handleNextMonth = () => {
    setCurrentDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
    );
  };

  const monthLabel = useMemo(
    () =>
      currentDate.toLocaleDateString('fr-FR', {
        month: 'short',
        year: 'numeric',
      }),
    [currentDate],
  );

  return (
    <div className="mt-4 w-full border-t pt-3">
      <div className="flex items-center justify-between mb-2 text-xs text-gray-700">
        <span className="font-semibold flex items-center gap-1">
          <i className="fas fa-calendar-alt text-primary" /> Vue rapide agenda
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1 rounded hover:bg-gray-100"
          >
            <i className="fas fa-chevron-left" />
          </button>
          <span className="px-1 text-[11px] font-medium">
            {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1 rounded hover:bg-gray-100"
          >
            <i className="fas fa-chevron-right" />
          </button>
        </div>
      </div>
      {loading ? (
        <div className="text-[11px] text-gray-400 py-2 flex items-center gap-1">
          <i className="fas fa-spinner fa-spin" /> Chargement...
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <div className="grid grid-cols-7 bg-gray-50 border-b text-[10px] text-gray-500">
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => (
              <div key={d} className="py-1 text-center">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 text-[10px] bg-gray-100">
            {calendarDays.map((date) => {
              const info = getDayInfo(date);
              const isCurrentMonth =
                date.getMonth() === currentDate.getMonth();
              const isToday =
                info.key === new Date().toISOString().split('T')[0];
              const isSelected = selectedDate === info.key;

              let bg = 'bg-white';
              let text = 'text-gray-800';

              if (info.saturation === 'blocked') {
                bg = 'bg-gray-800';
                text = 'text-white';
              } else if (info.saturation === 'full') {
                bg = 'bg-red-100';
                text = 'text-red-800';
              } else if (info.saturation === 'high') {
                bg = 'bg-yellow-50';
                text = 'text-yellow-800';
              }

              if (!isCurrentMonth) {
                text += ' opacity-40';
              }

              const audiencesLabel =
                info.maxVisitors && info.maxVisitors > 0
                  ? `${info.audiences}/${info.maxVisitors}`
                  : `${info.audiences}`;

              return (
                <button
                  key={info.key}
                  type="button"
                  onClick={() => onSelectDate && onSelectDate(info.key)}
                  className={`relative h-8 sm:h-9 px-1 py-0.5 border border-gray-100 ${bg} ${text} ${
                    isSelected ? 'ring-1 ring-primary' : ''
                  } ${isToday ? 'font-bold' : ''}`}
                >
                  <div className="flex justify-between items-center">
                    <span>{date.getDate()}</span>
                    {info.audiences > 0 && (
                      <span className="text-[9px] bg-white bg-opacity-80 rounded px-1">
                        {audiencesLabel}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AudienceCompactCalendar;


