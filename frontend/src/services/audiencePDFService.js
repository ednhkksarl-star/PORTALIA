import { jsPDF } from 'jspdf';

/**
 * Génère un PDF de la liste des audiences
 * Version sans autoTable pour éviter les problèmes de compatibilité
 */
export const generateAudiencesPDF = async (audiences, filters = {}) => {
  try {
    if (!audiences || audiences.length === 0) {
      alert('Aucune audience à exporter');
      return false;
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const getStatusLabel = (status) => {
      const labels = {
        pending: 'En attente',
        declined: 'Refusée',
        confirmed: 'Confirmée',
        checked_in: 'Arrivée',
        completed: 'Terminée',
        cancelled: 'Annulée'
      };
      return labels[status] || status;
    };

    const formatDate = (dateString) => {
      if (!dateString) return 'Non programmée';
      try {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      } catch (e) {
        return dateString;
      }
    };

    const formatTime = (timeString) => {
      if (!timeString) return '-';
      return timeString.substring(0, 5);
    };

    // Créer un nouveau document PDF en mode paysage
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    const startX = margin;
    let currentY = margin;

    // Couleur primaire #00A896 (RGB: 0, 168, 150)
    const primaryColor = [0, 168 / 255, 150 / 255];

    // En-tête avec bande de couleur
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, pageWidth, 25, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Liste des Audiences', pageWidth / 2, 12, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Gestion d\'accès du Cabinet', 
      pageWidth / 2, 18, { align: 'center' });

    doc.text('PORTALIA - Rapport généré le ' + dateStr, 
      pageWidth / 2, 22, { align: 'center' });

    // Retour à la couleur noire
    doc.setTextColor(0, 0, 0);
    currentY = 32;

    // Informations des filtres
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Filtres appliqués:', startX, currentY);
    
    doc.setFont('helvetica', 'normal');
    currentY += 5;
    doc.text(`Statut: ${filters.status || 'Tous'}`, startX, currentY);
    currentY += 4;
    doc.text(`Service: ${filters.service_name || 'Tous'}`, startX, currentY);
    currentY += 4;
    doc.text(`Période: ${filters.period || 'Toutes'}`, startX, currentY);
    currentY += 4;
    doc.setFont('helvetica', 'bold');
    doc.text(`Total: ${audiences.length} audience(s)`, startX, currentY);
    currentY += 8;

    // Configuration du tableau
    const colWidths = [10, 35, 40, 40, 50, 45, 25]; // Largeurs des colonnes en mm
    const rowHeight = 8;
    const headerHeight = 10;
    const fontSize = 7;
    const headerFontSize = 9;

    // Dessiner l'en-tête du tableau
    let xPos = startX;
    const headers = ['#', 'Demandeur', 'Contact', 'Service', 'Objet', 'Date/Heure', 'Statut'];
    
    doc.setFillColor(...primaryColor);
    doc.rect(xPos, currentY, pageWidth - 2 * margin, headerHeight, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(headerFontSize);
    doc.setFont('helvetica', 'bold');
    
    headers.forEach((header, index) => {
      doc.text(header, xPos + colWidths[index] / 2, currentY + 6, { align: 'center' });
      xPos += colWidths[index];
    });

    currentY += headerHeight;
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', 'normal');

    // Dessiner les lignes du tableau
    audiences.forEach((audience, index) => {
      // Vérifier si on a besoin d'une nouvelle page
      if (currentY + rowHeight > pageHeight - 20) {
        doc.addPage();
        currentY = margin;
        
        // Redessiner l'en-tête sur la nouvelle page
        xPos = startX;
        doc.setFillColor(...primaryColor);
        doc.rect(xPos, currentY, pageWidth - 2 * margin, headerHeight, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(headerFontSize);
        doc.setFont('helvetica', 'bold');
        headers.forEach((header, idx) => {
          doc.text(header, xPos + colWidths[idx] / 2, currentY + 6, { align: 'center' });
          xPos += colWidths[idx];
        });
        currentY += headerHeight;
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(fontSize);
        doc.setFont('helvetica', 'normal');
      }

      // Couleur de fond alternée
      if (index % 2 === 0) {
        doc.setFillColor(245, 245, 245);
        doc.rect(startX, currentY, pageWidth - 2 * margin, rowHeight, 'F');
      }

      // Bordures
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.1);
      doc.rect(startX, currentY, pageWidth - 2 * margin, rowHeight);

      // Contenu des cellules
      xPos = startX;
      const cellData = [
        index + 1,
        audience.requester_name || '-',
        `${audience.requester_email || '-'}\n${audience.requester_whatsapp || '-'}`,
        audience.service_name || '-',
        (audience.subject || '').substring(0, 35) + (audience.subject && audience.subject.length > 35 ? '...' : ''),
        `${formatDate(audience.scheduled_date)}\n${formatTime(audience.scheduled_time)}`,
        getStatusLabel(audience.status)
      ];

      cellData.forEach((data, colIndex) => {
        // Couleur spéciale pour le statut
        if (colIndex === 6) {
          const status = audience.status;
          if (status === 'pending') {
            doc.setFillColor(255, 243, 205);
            doc.setDrawColor(255, 243, 205);
          } else if (status === 'confirmed') {
            doc.setFillColor(207, 226, 255);
            doc.setDrawColor(207, 226, 255);
          } else if (status === 'checked_in') {
            doc.setFillColor(209, 231, 221);
            doc.setDrawColor(209, 231, 221);
          } else if (status === 'declined') {
            doc.setFillColor(248, 215, 218);
            doc.setDrawColor(248, 215, 218);
          }
          doc.rect(xPos, currentY, colWidths[colIndex], rowHeight, 'F');
          doc.setDrawColor(200, 200, 200);
        }

        // Dessiner le texte
        const lines = String(data).split('\n');
        let textY = currentY + 4;
        lines.forEach((line, lineIndex) => {
          if (lineIndex > 0) textY += 3;
          doc.text(line.substring(0, Math.floor(colWidths[colIndex] / 2)), xPos + 2, textY, {
            maxWidth: colWidths[colIndex] - 4
          });
        });

        // Ligne verticale entre colonnes
        if (colIndex < cellData.length - 1) {
          doc.setDrawColor(200, 200, 200);
          doc.line(xPos + colWidths[colIndex], currentY, xPos + colWidths[colIndex], currentY + rowHeight);
        }

        xPos += colWidths[colIndex];
      });

      currentY += rowHeight;
    });

    // Pied de page sur toutes les pages
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7);
      doc.setTextColor(128, 128, 128);
      doc.text(
        `Page ${i} sur ${pageCount} - Document généré automatiquement par PORTALIA (Gestion d'accès du Cabinet) - ${now.toLocaleString('fr-FR')}`,
        pageWidth / 2,
        pageHeight - 8,
        { align: 'center' }
      );
    }

    // Sauvegarder le PDF
    const filename = `Liste_Audiences_${now.toISOString().split('T')[0]}.pdf`;
    doc.save(filename);

    return true;
  } catch (error) {
    console.error('Error generating audiences PDF:', error);
    alert('Erreur lors de la génération du PDF: ' + error.message);
    throw error;
  }
};
