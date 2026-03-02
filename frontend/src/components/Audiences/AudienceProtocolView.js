import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
// import QRCodeScanner from './QRCodeScanner'; // Ancien système QR code - désactivé
import CodeVerificationModal from './CodeVerificationModal';

const AudienceProtocolView = ({ audiences, onCheckIn, loading, profile, onBack, dateFilter = 'today', onDateFilterChange, supabaseClient }) => {
  const [showCodeVerification, setShowCodeVerification] = useState(false);
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Filtrer par date selon le filtre sélectionné
  let filteredAudiences = audiences;
  const today = new Date().toISOString().split('T')[0];

  if (dateFilter === 'today') {
    filteredAudiences = audiences.filter(a => a.scheduled_date === today);
  } else if (dateFilter === 'custom' && selectedDate) {
    filteredAudiences = audiences.filter(a => a.scheduled_date === selectedDate);
  } else if (dateFilter === 'week') {
    const todayDate = new Date();
    const weekStart = new Date(todayDate.setDate(todayDate.getDate() - todayDate.getDay()));
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    filteredAudiences = audiences.filter(a => {
      if (!a.scheduled_date) return false;
      const scheduled = new Date(a.scheduled_date);
      return scheduled >= weekStart && scheduled <= weekEnd;
    });
  } else if (dateFilter === 'month') {
    const todayDate = new Date();
    const monthStart = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
    const monthEnd = new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    filteredAudiences = audiences.filter(a => {
      if (!a.scheduled_date) return false;
      const scheduled = new Date(a.scheduled_date);
      return scheduled >= monthStart && scheduled <= monthEnd;
    });
  } else if (dateFilter === 'year') {
    const todayDate = new Date();
    const yearStart = new Date(todayDate.getFullYear(), 0, 1);
    const yearEnd = new Date(todayDate.getFullYear(), 11, 31);
    yearEnd.setHours(23, 59, 59, 999);

    filteredAudiences = audiences.filter(a => {
      if (!a.scheduled_date) return false;
      const scheduled = new Date(a.scheduled_date);
      return scheduled >= yearStart && scheduled <= yearEnd;
    });
  }
  // 'all' ne filtre pas par date

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return timeString.substring(0, 5);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          {(onBack || true) && (
            <button
              onClick={() => onBack ? onBack() : navigate(-1)}
              className="bg-gray-200 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-300 transition-colors flex items-center"
              title="Retour"
            >
              <i className="fas fa-arrow-left"></i>
            </button>
          )}
          <h1 className="text-2xl font-bold text-gray-800">
            <i className="fas fa-user-check mr-2"></i>
            Accueil - Audiences du jour
          </h1>
        </div>
        <div className="flex gap-4">
          <button
            onClick={() => setShowCodeVerification(true)}
            className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors flex items-center"
          >
            <i className="fas fa-key mr-2"></i>
            Vérifier un Code
          </button>
        </div>
      </div>

      {/* Filtres de date et statistiques */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Période</label>
            <select
              value={dateFilter}
              onChange={(e) => {
                const newFilter = e.target.value;
                if (onDateFilterChange) {
                  onDateFilterChange(newFilter);
                }
                if (newFilter === 'custom') {
                  // Garder la date sélectionnée
                } else if (newFilter === 'today') {
                  setSelectedDate(new Date().toISOString().split('T')[0]);
                }
              }}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="today">Aujourd'hui</option>
              <option value="week">Cette semaine</option>
              <option value="month">Ce mois</option>
              <option value="year">Cette année</option>
              <option value="custom">Date personnalisée</option>
              <option value="all">Toutes les dates</option>
            </select>
          </div>

          {dateFilter === 'custom' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-700">
                <i className="fas fa-calendar-day mr-2"></i>
                <strong>
                  {dateFilter === 'today' ? 'Date:' : dateFilter === 'week' ? 'Semaine:' : dateFilter === 'month' ? 'Mois:' : dateFilter === 'year' ? 'Année:' : 'Date:'}
                </strong> {dateFilter === 'custom' ? selectedDate : dateFilter === 'today' ? new Date().toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : dateFilter === 'all' ? 'Toutes les dates' : 'Voir ci-dessus'}
              </p>
            </div>
            <div className="text-2xl font-bold text-blue-700">
              {filteredAudiences.length} {filteredAudiences.length > 1 ? 'audiences' : 'audience'}
            </div>
          </div>
        </div>
      </div>

      {/* Liste des audiences */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      ) : filteredAudiences.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <i className="fas fa-calendar-times text-4xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Aucune audience programmée pour aujourd'hui</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredAudiences.map((audience) => (
            <div
              key={audience.id}
              className={`bg-white rounded-lg shadow p-6 border-l-4 ${audience.status === 'checked_in'
                  ? 'border-green-500'
                  : 'border-blue-500'
                }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-800">
                      {audience.requester_name}
                    </h3>
                    {audience.status === 'checked_in' && (
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                        <i className="fas fa-check-circle mr-1"></i>
                        Arrivé
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-4">
                    <div>
                      <i className="fas fa-building mr-2"></i>
                      <strong>Service:</strong> {audience.service_name}
                    </div>
                    <div>
                      <i className="fas fa-clock mr-2"></i>
                      <strong>Heure:</strong> {formatTime(audience.scheduled_time)}
                    </div>
                    <div>
                      <i className="fas fa-phone mr-2"></i>
                      <strong>WhatsApp:</strong> {audience.requester_whatsapp}
                    </div>
                    <div>
                      <i className="fas fa-envelope mr-2"></i>
                      <strong>Email:</strong> {audience.requester_email}
                    </div>
                  </div>

                  <div className="text-sm text-gray-700">
                    <strong>Objet:</strong> {audience.subject}
                  </div>
                </div>

                {audience.status === 'confirmed' && (
                  <div className="ml-4">
                    <button
                      onClick={() => onCheckIn(audience)}
                      className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center"
                    >
                      <i className="fas fa-check-in mr-2"></i>
                      Marquer l'arrivée
                    </button>
                  </div>
                )}
              </div>

              {/* Code de vérification pour affichage */}
              {audience.status === 'confirmed' && audience.verification_code && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-xs text-gray-500 mb-2 font-medium text-center">
                    <i className="fas fa-key mr-1"></i>Code de vérification:
                  </p>
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3 text-center">
                    <p className="text-2xl font-mono font-bold tracking-widest text-blue-900">
                      {audience.verification_code}
                    </p>
                  </div>
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Le demandeur doit présenter ce code lors de son arrivée
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal de vérification par code */}
      {showCodeVerification && (
        <CodeVerificationModal
          onClose={() => setShowCodeVerification(false)}
          onVerifySuccess={(audience) => {
            if (onCheckIn) {
              onCheckIn(audience);
            }
            setShowCodeVerification(false);
          }}
          supabaseClient={supabaseClient}
        />
      )}
    </div>
  );
};

export default AudienceProtocolView;

