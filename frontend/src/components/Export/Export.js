import React, { useState } from 'react';
import { supabase } from '../../services/supabase';
import { generateMissionPDF } from '../../services/pdfService';

const Export = () => {
  const [loading, setLoading] = useState({ 
    csvVisitors: false, 
    csvMail: false, 
    csvMissions: false, 
    db: false, 
    pdfMissions: false 
  });
  const [message, setMessage] = useState({ type: '', text: '' });

  // Export CSV des visiteurs
  const handleExportCSVVisitors = async () => {
    setLoading({ ...loading, csvVisitors: true });
    setMessage({ type: '', text: '' });
    try {
      const { data, error } = await supabase
        .from('visitors')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Convertir en CSV
      const headers = ['Nom Complet', 'Société', 'Type Pièce', 'Numéro Pièce', 'Hôte', 'Motif', 'Statut', 'Heure Arrivée', 'Heure Départ', 'Date Création'];
      const csvRows = [
        headers.join(','),
        ...data.map(visitor => [
          `"${visitor.full_name || ''}"`,
          `"${visitor.company || ''}"`,
          `"${visitor.id_type || ''}"`,
          `"${visitor.id_number || ''}"`,
          `"${visitor.host_name || ''}"`,
          `"${visitor.purpose || ''}"`,
          `"${visitor.status || ''}"`,
          `"${visitor.check_in_time ? new Date(visitor.check_in_time).toLocaleString('fr-FR') : ''}"`,
          `"${visitor.check_out_time ? new Date(visitor.check_out_time).toLocaleString('fr-FR') : ''}"`,
          `"${visitor.created_at ? new Date(visitor.created_at).toLocaleString('fr-FR') : ''}"`,
        ].join(','))
      ];

      const csvContent = csvRows.join('\n');
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `visiteurs_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setMessage({ type: 'success', text: `Export CSV réussi ! ${data.length} visiteurs exportés.` });
    } catch (error) {
      console.error('Erreur export CSV visiteurs:', error);
      setMessage({ type: 'error', text: 'Erreur lors de l\'export CSV des visiteurs : ' + error.message });
    } finally {
      setLoading({ ...loading, csvVisitors: false });
    }
  };

  // Export CSV des courriers
  const handleExportCSVMail = async () => {
    setLoading({ ...loading, csvMail: true });
    setMessage({ type: '', text: '' });
    try {
      const { data, error } = await supabase
        .from('mail_entries')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Convertir en CSV
      const headers = ['Référence', 'Type', 'Classification', 'Objet', 'Expéditeur', 'Destinataire', 'Statut', 'Date Création'];
      const csvRows = [
        headers.join(','),
        ...data.map(mail => [
          `"${mail.reference_number || ''}"`,
          `"${mail.type === 'incoming' ? 'Entrant' : 'Sortant'}"`,
          `"${mail.classification || ''}"`,
          `"${mail.subject || ''}"`,
          `"${mail.sender || ''}"`,
          `"${mail.recipient || ''}"`,
          `"${mail.status || ''}"`,
          `"${mail.created_at ? new Date(mail.created_at).toLocaleString('fr-FR') : ''}"`,
        ].join(','))
      ];

      const csvContent = csvRows.join('\n');
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `courriers_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setMessage({ type: 'success', text: `Export CSV réussi ! ${data.length} courriers exportés.` });
    } catch (error) {
      console.error('Erreur export CSV courriers:', error);
      setMessage({ type: 'error', text: 'Erreur lors de l\'export CSV des courriers : ' + error.message });
    } finally {
      setLoading({ ...loading, csvMail: false });
    }
  };

  // Export CSV des missions
  const handleExportCSVMissions = async () => {
    setLoading({ ...loading, csvMissions: true });
    setMessage({ type: '', text: '' });
    try {
      const { data, error } = await supabase
        .from('missions')
        .select(`
          *,
          agent:agent_id (
            full_name,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Convertir en CSV
      const headers = ['Agent', 'Objectif', 'Localisations', 'Date Début', 'Date Fin', 'Statut', 'Classification', 'Niveau Risque', 'Budget Estimé', 'Date Création'];
      const csvRows = [
        headers.join(','),
        ...data.map(mission => [
          `"${mission.agent?.full_name || mission.agent?.email || 'N/A'}"`,
          `"${mission.objective || ''}"`,
          `"${Array.isArray(mission.locations) ? mission.locations.join('; ') : ''}"`,
          `"${mission.start_date || ''}"`,
          `"${mission.end_date || ''}"`,
          `"${mission.status || ''}"`,
          `"${mission.classification || ''}"`,
          `"${mission.risk_level || ''}"`,
          `"${mission.budget_estimated || ''}"`,
          `"${mission.created_at ? new Date(mission.created_at).toLocaleString('fr-FR') : ''}"`,
        ].join(','))
      ];

      const csvContent = csvRows.join('\n');
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `missions_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setMessage({ type: 'success', text: `Export CSV réussi ! ${data.length} missions exportées.` });
    } catch (error) {
      console.error('Erreur export CSV missions:', error);
      setMessage({ type: 'error', text: 'Erreur lors de l\'export CSV des missions : ' + error.message });
    } finally {
      setLoading({ ...loading, csvMissions: false });
    }
  };

  // Export Base de Données (JSON pour l'instant, car Supabase ne permet pas d'exporter directement)
  const handleExportDatabase = async () => {
    setLoading({ ...loading, db: true });
    setMessage({ type: '', text: '' });
    try {
      // Exporter toutes les données principales en JSON
      const [visitors, mail, missions, profiles, entities] = await Promise.all([
        supabase.from('visitors').select('*'),
        supabase.from('mail_entries').select('*'),
        supabase.from('missions').select('*'),
        supabase.from('profiles').select('*'),
        supabase.from('entities').select('*'),
      ]);

      const exportData = {
        export_date: new Date().toISOString(),
        version: '1.0.0',
        data: {
          visitors: visitors.data || [],
          mail_entries: mail.data || [],
          missions: missions.data || [],
          profiles: profiles.data || [],
          entities: entities.data || [],
        },
      };

      // Créer un JSON (pour l'instant, on pourrait ajouter du chiffrement AES plus tard)
      const jsonContent = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `backup_corviax_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setMessage({ 
        type: 'success', 
        text: 'Export base de données réussi ! (Format JSON - chiffrement AES à implémenter)' 
      });
    } catch (error) {
      console.error('Erreur export base de données:', error);
      setMessage({ type: 'error', text: 'Erreur lors de l\'export de la base de données : ' + error.message });
    } finally {
      setLoading({ ...loading, db: false });
    }
  };

  // Générer tous les ordres de mission en PDF
  const handleGenerateAllMissionsPDF = async () => {
    if (!window.confirm('Générer les ordres de mission PDF pour toutes les missions approuvées ?\nCela peut prendre du temps.')) {
      return;
    }

    setLoading({ ...loading, pdfMissions: true });
    setMessage({ type: '', text: '' });

    try {
      // Récupérer toutes les missions approuvées
      const { data: missions, error } = await supabase
        .from('missions')
        .select(`
          *,
          agent:agent_id (
            full_name,
            email
          )
        `)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!missions || missions.length === 0) {
        setMessage({ type: 'info', text: 'Aucune mission approuvée à générer.' });
        return;
      }

      let successCount = 0;
      let errorCount = 0;

      for (const mission of missions) {
        try {
          // Générer le PDF avec la fonction du service
          await generateMissionPDF(mission, mission.agent);
          successCount++;
        } catch (error) {
          console.error(`Erreur pour la mission ${mission.id}:`, error);
          errorCount++;
        }
      }

      setMessage({
        type: successCount > 0 ? 'success' : 'error',
        text: `Génération terminée: ${successCount} PDF généré(s), ${errorCount} erreur(s)`,
      });
    } catch (error) {
      console.error('Erreur génération PDF missions:', error);
      setMessage({ type: 'error', text: 'Erreur lors de la génération des PDF : ' + error.message });
    } finally {
      setLoading({ ...loading, pdfMissions: false });
    }
  };

  return (
    <div className="p-8 bg-background min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-text mb-8 flex items-center">
          <i className="fas fa-file-export mr-3 text-primary"></i>
          Export de Données
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Export CSV Visiteurs */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <i className="fas fa-file-csv text-3xl text-primary mr-4"></i>
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Export CSV Visiteurs</h2>
                <p className="text-sm text-gray-500">Exporter tous les visiteurs en format CSV</p>
              </div>
            </div>
            <button
              onClick={handleExportCSVVisitors}
              disabled={loading.csvVisitors}
              className="w-full px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading.csvVisitors ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>Export en cours...
                </>
              ) : (
                <>
                  <i className="fas fa-download mr-2"></i>Exporter CSV Visiteurs
                </>
              )}
            </button>
          </div>

          {/* Export CSV Courriers */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <i className="fas fa-file-csv text-3xl text-primary mr-4"></i>
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Export CSV Courriers</h2>
                <p className="text-sm text-gray-500">Exporter tous les courriers en format CSV</p>
              </div>
            </div>
            <button
              onClick={handleExportCSVMail}
              disabled={loading.csvMail}
              className="w-full px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading.csvMail ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>Export en cours...
                </>
              ) : (
                <>
                  <i className="fas fa-download mr-2"></i>Exporter CSV Courriers
                </>
              )}
            </button>
          </div>

          {/* Export CSV Missions */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <i className="fas fa-file-csv text-3xl text-primary mr-4"></i>
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Export CSV Missions</h2>
                <p className="text-sm text-gray-500">Exporter toutes les missions en format CSV</p>
              </div>
            </div>
            <button
              onClick={handleExportCSVMissions}
              disabled={loading.csvMissions}
              className="w-full px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading.csvMissions ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>Export en cours...
                </>
              ) : (
                <>
                  <i className="fas fa-download mr-2"></i>Exporter CSV Missions
                </>
              )}
            </button>
          </div>

          {/* Export Base de Données */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
              <i className="fas fa-database text-3xl text-primary mr-4"></i>
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Export Base de Données</h2>
                <p className="text-sm text-gray-500">Exporter la base de données (JSON)</p>
              </div>
            </div>
            <button
              onClick={handleExportDatabase}
              disabled={loading.db}
              className="w-full px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading.db ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>Export en cours...
                </>
              ) : (
                <>
                  <i className="fas fa-download mr-2"></i>Exporter DB
                </>
              )}
            </button>
          </div>

          {/* Générer Toutes les Missions PDF */}
          <div className="bg-white rounded-lg shadow-lg p-6 md:col-span-2">
            <div className="flex items-center mb-4">
              <i className="fas fa-file-pdf text-3xl text-primary mr-4"></i>
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Générer Tous les Ordres de Mission</h2>
                <p className="text-sm text-gray-500">
                  Générer les ordres de mission PDF pour toutes les missions approuvées
                </p>
              </div>
            </div>
            <button
              onClick={handleGenerateAllMissionsPDF}
              disabled={loading.pdfMissions}
              className="w-full px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading.pdfMissions ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>Génération en cours...
                </>
              ) : (
                <>
                  <i className="fas fa-file-pdf mr-2"></i>Générer Tous les Ordres de Mission PDF
                </>
              )}
            </button>
          </div>
        </div>

        {message.text && (
          <div
            className={`mt-6 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-100 text-green-700 border border-green-400'
                : message.type === 'info'
                ? 'bg-blue-100 text-blue-700 border border-blue-400'
                : 'bg-red-100 text-red-700 border border-red-400'
            }`}
          >
            <i
              className={`fas ${
                message.type === 'success' 
                  ? 'fa-check-circle' 
                  : message.type === 'info'
                  ? 'fa-info-circle'
                  : 'fa-exclamation-circle'
              } mr-2`}
            ></i>
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
};

export default Export;

