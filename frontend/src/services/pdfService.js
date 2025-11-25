/**
 * Service de génération PDF pour les ordres de mission
 * Utilise un système de templates dynamiques avec Handlebars et html2pdf.js
 */

import html2pdf from 'html2pdf.js';
import QRCode from 'qrcode';
import { renderOrdreMission, prepareMissionData } from '../templates/ordreMission/render';

/**
 * Génère un ordre de mission officiel au format PDF
 * Utilise le système de templates dynamiques
 * 
 * @param {Object} mission - Objet mission depuis Supabase
 * @param {Object} user - Utilisateur actuel (optionnel)
 * @returns {Promise<void>}
 */
export const generateMissionPDF = async (mission, user) => {
    let element = null;
    
    try {
        // Utiliser le nouveau système de templates avec html2pdf.js
        console.log('Génération PDF avec système de templates...');
        
        // Préparer les données pour le template
        const templateData = prepareMissionData(mission, user);
        console.log('Données préparées:', templateData);

        // Générer le QR code avec les données de vérification
        if (templateData.qrCodeJson) {
            try {
                // Créer un format texte simple et lisible pour le QR code
                const qrData = JSON.parse(templateData.qrCodeJson);
                const qrText = `ORDRE DE MISSION\nNuméro: ${qrData.numero}\nID: ${qrData.id}\nDate: ${qrData.dateGeneration}\nHash: ${qrData.hash}\nType: ${qrData.type}`;
                
                const qrCodeDataUrl = await QRCode.toDataURL(qrText, {
                    width: 800, // Haute résolution pour meilleure lisibilité
                    margin: 4,
                    color: {
                        dark: '#000000',
                        light: '#FFFFFF'
                    },
                    errorCorrectionLevel: 'H', // High error correction pour meilleure lisibilité
                    type: 'image/png',
                    quality: 1.0
                });
                templateData.qrCodeData = qrCodeDataUrl;
                console.log('QR code généré avec succès avec le texte:', qrText);
            } catch (qrError) {
                console.error('Erreur lors de la génération du QR code:', qrError);
                // Continuer sans QR code si la génération échoue
                templateData.qrCodeData = null;
            }
        }

        // Rendre le template HTML avec Handlebars
        const html = await renderOrdreMission(templateData);
        console.log('HTML généré, longueur:', html.length);

        // Créer un élément temporaire pour le rendu
        element = document.createElement('div');
        element.innerHTML = html;
        
        // Styles pour que l'élément soit visible pour html2canvas
        // html2canvas nécessite que l'élément soit dans le viewport et visible
        element.style.width = '794px'; // 210mm à 96dpi
        element.style.minHeight = '1123px'; // 297mm à 96dpi
        element.style.position = 'absolute';
        element.style.top = '0';
        element.style.left = '0';
        element.style.backgroundColor = '#ffffff';
        element.style.padding = '0';
        element.style.margin = '0';
        element.style.zIndex = '9999';
        element.style.overflow = 'visible';
        element.style.display = 'block';
        element.style.visibility = 'visible';
        element.style.opacity = '1';
        
        document.body.appendChild(element);
        
        // Forcer le reflow pour s'assurer que l'élément est rendu
        const height = element.offsetHeight;
        const width = element.offsetWidth;
        console.log(`Élément créé, dimensions: ${width}x${height}px`);

        // Attendre que le DOM soit rendu
        await new Promise(resolve => setTimeout(resolve, 100));

        // Charger toutes les images avant de générer le PDF
        const images = element.querySelectorAll('img');
        console.log(`Nombre d'images trouvées: ${images.length}`);
        
        const imagePromises = Array.from(images).map((img, index) => {
            return new Promise((resolve) => {
                // Convertir les chemins relatifs en URLs absolues si nécessaire
                if (img.src && !img.src.startsWith('http') && !img.src.startsWith('data:')) {
                    const imgPath = img.src.startsWith('/') ? img.src : `/${img.src}`;
                    img.src = window.location.origin + imgPath;
                }
                
                if (img.complete && img.naturalWidth > 0) {
                    console.log(`Image ${index + 1} déjà chargée:`, img.src);
                    resolve();
                } else {
                    const timeout = setTimeout(() => {
                        console.warn(`Timeout pour l'image ${index + 1}:`, img.src);
                        resolve(); // Continuer même si l'image échoue
                    }, 5000);
                    
                    img.onload = () => {
                        clearTimeout(timeout);
                        console.log(`Image ${index + 1} chargée:`, img.src);
                        resolve();
                    };
                    img.onerror = () => {
                        clearTimeout(timeout);
                        console.warn(`Image ${index + 1} non chargée:`, img.src);
                        resolve(); // Continuer même si l'image échoue
                    };
                }
            });
        });

        await Promise.all(imagePromises);
        console.log('Toutes les images traitées');

        // Attendre que le CSS soit appliqué et que tout soit rendu
        await new Promise(resolve => setTimeout(resolve, 300));

        // Vérifier que le contenu est présent et calculer la hauteur réelle
        const documentContent = element.querySelector('.document');
        if (!documentContent) {
            // Essayer de trouver n'importe quel contenu
            const anyContent = element.querySelector('div, section, article');
            if (!anyContent) {
                console.error('Aucun contenu trouvé dans l\'élément');
                console.log('HTML généré:', html.substring(0, 500));
                throw new Error('Le contenu du document n\'a pas été trouvé');
            }
            console.warn('Contenu .document non trouvé, utilisation du contenu disponible');
        }
        
        // Calculer la hauteur réelle du contenu pour éviter les pages vierges
        const actualHeight = documentContent ? documentContent.scrollHeight : element.scrollHeight;
        console.log('Contenu trouvé, hauteur:', actualHeight, 'px');
        
        // Configuration pour html2pdf.js
        const opt = {
            margin: [0, 0, 0, 0],
            filename: `Ordre_Mission_${templateData.numero.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2,
                useCORS: true,
                logging: false,
                letterRendering: true,
                allowTaint: true, // Permettre les images cross-origin
                backgroundColor: '#ffffff',
                width: 794, // 210mm en pixels à 96dpi
                height: actualHeight, // Hauteur réelle du contenu
                windowWidth: 794,
                windowHeight: actualHeight,
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0
            },
            jsPDF: { 
                unit: 'mm', 
                format: 'a4', 
                orientation: 'portrait',
                compress: true,
                precision: 16,
                putOnlyUsedFonts: true,
                floatPrecision: 16
            },
            pagebreak: { 
                mode: ['css'],
                avoid: ['.logo-container', '.footer', '.document']
            },
            enableLinks: false
        };

        console.log('Génération du PDF en cours...');
        console.log('Dimensions:', {
            width: element.scrollWidth,
            height: actualHeight,
            scrollHeight: element.scrollHeight
        });
        
        // Générer le PDF en ciblant uniquement le contenu .document pour éviter les pages vierges
        const pdfContent = documentContent || element;
        
        // S'assurer que la hauteur ne dépasse pas ce qui est nécessaire
        // Si le contenu est sur une seule page, limiter la capture à une page
        const maxSinglePageHeight = 1123; // Hauteur A4 en pixels
        if (actualHeight <= maxSinglePageHeight) {
            opt.html2canvas.height = actualHeight;
            opt.html2canvas.windowHeight = actualHeight;
        }
        
        await html2pdf().set(opt).from(pdfContent).save();
        
        console.log('PDF généré avec succès');
        
    } catch (error) {
        console.error('Erreur lors de la génération du PDF avec templates:', error);
        console.error('Stack:', error.stack);
        
        // Fallback vers la méthode legacy qui fonctionne
        console.warn('Utilisation de la méthode de fallback (jsPDF)...');
        try {
            await generateMissionPDFLegacy(mission, user);
        } catch (legacyError) {
            console.error('Erreur avec la méthode legacy également:', legacyError);
            throw legacyError;
        }
    } finally {
        // Nettoyer l'élément temporaire
        if (element && element.parentNode) {
            try {
                document.body.removeChild(element);
            } catch (cleanupError) {
                console.warn('Erreur lors du nettoyage:', cleanupError);
            }
        }
    }
};

/**
 * Méthode de fallback utilisant jsPDF (ancienne méthode)
 * Conservée pour compatibilité
 * 
 * @param {Object} mission - Objet mission depuis Supabase
 * @param {Object} user - Utilisateur actuel
 */
const generateMissionPDFLegacy = async (mission, user) => {
    // Import dynamique pour éviter les erreurs si jsPDF n'est pas disponible
    const { default: jsPDF } = await import('jspdf');
    
    const doc = new jsPDF();
    doc.setFont("times");

    const metadata = mission.metadata || {};
    const designatedPersons = metadata.designated_persons || [];
    const refNumber = metadata.reference_number || `N° ${mission.id.substring(0, 8).toUpperCase()}/${new Date().getFullYear()}/MISDAC/KIN`;

    const primaryColor = [0, 51, 102];
    const textColor = [0, 0, 0];

    // En-tête
    try {
        const logoMinistere = await loadImage('/assets/logo_ministere.png');
        if (logoMinistere) {
            doc.addImage(logoMinistere, 'PNG', 15, 10, 35, 35);
        }
    } catch (error) {
        console.warn('Logo non chargé:', error);
    }

    doc.setFontSize(11);
    doc.setFont("times", 'bold');
    doc.setTextColor(...primaryColor);
    doc.text("MINISTÈRE DE L'INTÉRIEUR", 55, 20);
    doc.text("SÉCURITÉ, DÉCENTRALISATION ET", 55, 27);
    doc.text("AFFAIRES COUTUMIÈRES", 55, 34);

    doc.setLineWidth(0.8);
    doc.setDrawColor(0, 0, 0);
    doc.line(15, 50, 195, 50);

    // Titre
    doc.setFontSize(18);
    doc.setFont("times", 'bold');
    doc.setTextColor(...textColor);
    doc.text("ORDRE DE MISSION", 105, 65, { align: "center" });

    doc.setFontSize(12);
    doc.setFont("times", 'bold');
    const refText = refNumber;
    const refWidth = doc.getTextWidth(refText);
    const refX = 105 - (refWidth / 2);
    doc.text(refText, 105, 75, { align: "center" });
    doc.setLineWidth(0.5);
    doc.line(refX, 76, refX + refWidth, 76);

    // Introduction
    let yPos = 88;
    const leftMargin = 20;
    const rightMargin = 190;
    const lineHeight = 6;

    doc.setFontSize(11);
    doc.setFont("times", 'normal');
    const intro = "Les personnes dont les noms et qualités repris ci-dessous sont désignées pour effectuer une mission officielle à l'extérieur du pays.";
    const introLines = doc.splitTextToSize(intro, rightMargin - leftMargin);
    doc.text(introLines, leftMargin, yPos);
    yPos += introLines.length * lineHeight + 5;

    // Liste des personnes
    doc.setFont("times", 'normal');
    doc.text("Il s'agit de :", leftMargin, yPos);
    yPos += lineHeight + 2;

    if (designatedPersons.length > 0) {
        designatedPersons.forEach((person, index) => {
            const personText = `${index + 1}. ${person.title} ${person.name}, ${person.function}${person.role ? ', ' + person.role : ''} ;`;
            const personLines = doc.splitTextToSize(personText, rightMargin - leftMargin - 8);
            doc.text(personLines, leftMargin + 8, yPos);
            yPos += personLines.length * lineHeight + 1;
        });
    } else {
        const agentName = mission.profiles?.full_name || user?.full_name || "Agent non spécifié";
        const agentRole = mission.profiles?.role || user?.role || "Agent";
        doc.text(`1. ${agentName}, ${agentRole} ;`, leftMargin + 8, yPos);
        yPos += lineHeight + 1;
    }
    yPos += 8;

    // Détails de la mission
    const addUnderlinedTitle = (title, yPosition) => {
        doc.setFont("times", 'bold');
        doc.text(title, leftMargin, yPosition);
        const titleWidth = doc.getTextWidth(title);
        doc.setLineWidth(0.3);
        doc.line(leftMargin, yPosition + 1, leftMargin + titleWidth, yPosition + 1);
        return yPosition + lineHeight + 2;
    };

    yPos = addUnderlinedTitle("Lieu de la mission :", yPos);
    doc.setFont("times", 'normal');
    const locations = mission.locations ? mission.locations.join(', ') : "Non spécifié";
    const locationLines = doc.splitTextToSize(locations, rightMargin - leftMargin);
    doc.text(locationLines, leftMargin, yPos);
    yPos += locationLines.length * lineHeight + 5;

    yPos = addUnderlinedTitle("Objet de la mission :", yPos);
    doc.setFont("times", 'normal');
    const objectiveLines = doc.splitTextToSize(mission.objective, rightMargin - leftMargin);
    doc.text(objectiveLines, leftMargin, yPos);
    yPos += objectiveLines.length * lineHeight + 5;

    const startDate = new Date(mission.start_date);
    const endDate = new Date(mission.end_date);
    const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

    yPos = addUnderlinedTitle("Durée de la mission :", yPos);
    doc.setFont("times", 'normal');
    doc.text(`${durationDays} jour(s)`, leftMargin, yPos);
    yPos += lineHeight + 5;

    yPos = addUnderlinedTitle("Date de départ :", yPos);
    doc.setFont("times", 'normal');
    doc.text(startDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }), leftMargin, yPos);
    yPos += lineHeight + 5;

    yPos = addUnderlinedTitle("Date de retour :", yPos);
    doc.setFont("times", 'normal');
    doc.text(endDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }), leftMargin, yPos);
    yPos += lineHeight + 5;

    yPos = addUnderlinedTitle("Frais de mission :", yPos);
    doc.setFont("times", 'normal');
    const missionFees = metadata.mission_fees || "À charge du MISDAC";
    doc.text(missionFees, leftMargin, yPos);
    yPos += lineHeight + 5;

    yPos = addUnderlinedTitle("Moyen de transport :", yPos);
    doc.setFont("times", 'normal');
    const transportMeans = metadata.transport_means || "Véhicule de service";
    doc.text(transportMeans, leftMargin, yPos);
    yPos += lineHeight + 10;

    // Mention administrative
    doc.setFont("times", 'italic');
    doc.setFontSize(10);
    const mention = "Les autorités tant civiles, militaires que consulaires sont priées de leur apporter concours en cas de nécessité.";
    const mentionLines = doc.splitTextToSize(mention, rightMargin - leftMargin);
    doc.text(mentionLines, leftMargin, yPos);
    yPos += mentionLines.length * lineHeight + 15;

    // Signature
    const signatureY = Math.max(yPos, 215);
    const signatureX = 120;

    doc.setFontSize(11);
    doc.setFont("times", 'normal');

    const signatureLocation = metadata.signature_location || "Kinshasa";
    const signatureDate = metadata.signature_date
        ? new Date(metadata.signature_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
        : new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

    doc.text(`Fait à ${signatureLocation}, le ${signatureDate}`, signatureX, signatureY);

    doc.setFont("times", 'bold');
    const signatoryTitle = metadata.signatory_title || "Pour le Ministre,";
    const signatoryName = metadata.signatory_name || "Le Secrétaire Général";

    doc.text(signatoryTitle, signatureX, signatureY + 10);
    doc.text(signatoryName, signatureX, signatureY + 20);

    doc.setFont("times", 'normal');
    doc.setLineWidth(0.5);
    doc.setDrawColor(0, 0, 0);
    doc.line(signatureX, signatureY + 40, signatureX + 60, signatureY + 40);

    // Pied de page
    const footerY = 270;

    doc.setLineWidth(0.5);
    doc.setDrawColor(170, 170, 170);
    doc.line(15, footerY, 195, footerY);

    doc.setFontSize(9);
    doc.setFont("times", 'normal');
    doc.setTextColor(100, 100, 100);

    doc.text("4ème niveau de l'Immeuble du Gouvernement, Sis Boulevard Triomphal site Ex Tembe na Tembe", 105, footerY + 5, { align: "center" });
    doc.text("● Kinshasa - Lingwala ● République Démocratique du Congo", 105, footerY + 10, { align: "center" });
    doc.text("+243 83 83 94 946 | info@interieur.gouv.cd | www.interieur.gouv.cd", 105, footerY + 15, { align: "center" });

    const filename = `Ordre_Mission_${refNumber.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`;
    doc.save(filename);
};

/**
 * Fonction helper pour charger les images
 */
const loadImage = (src) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
};
