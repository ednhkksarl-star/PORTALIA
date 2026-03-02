/**
 * Fonction de rendu pour le template Ordre de Mission
 * Utilise Handlebars pour remplacer les placeholders
 */

import Handlebars from 'handlebars';
import QRCode from 'qrcode';

// Template HTML intégré (sera chargé dynamiquement)
let templateCache = null;
let cssCache = null;

/**
 * Charge le template HTML depuis le serveur
 * @returns {Promise<string>} - Contenu du template HTML
 */
async function loadTemplate() {
    if (templateCache) return templateCache;
    
    try {
        const response = await fetch('/templates/ordreMission/template.html');
        if (!response.ok) {
            throw new Error('Template HTML non trouvé');
        }
        templateCache = await response.text();
        return templateCache;
    } catch (error) {
        console.error('Erreur lors du chargement du template:', error);
        throw error;
    }
}

/**
 * Charge le CSS depuis le serveur
 * @returns {Promise<string>} - Contenu du CSS
 */
async function loadCSS() {
    if (cssCache) return cssCache;
    
    try {
        const response = await fetch('/templates/ordreMission/style.css');
        if (!response.ok) {
            throw new Error('Fichier CSS non trouvé');
        }
        cssCache = await response.text();
        return cssCache;
    } catch (error) {
        console.error('Erreur lors du chargement du CSS:', error);
        throw error;
    }
}

/**
 * Charge et compile le template HTML
 * @param {Object} data - Données à injecter dans le template
 * @returns {Promise<string>} - HTML rendu avec les données
 */
export async function renderOrdreMission(data) {
    try {
        // Charger le template HTML et le CSS en parallèle
        const [html, css] = await Promise.all([loadTemplate(), loadCSS()]);

        // Extraire seulement le contenu du body si le template contient <html> et <body>
        let bodyContent = html;
        const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
        if (bodyMatch) {
            bodyContent = bodyMatch[1];
        } else {
            // Si pas de body, extraire le contenu après les balises head/html
            const contentMatch = html.match(/<\/head>([\s\S]*)/i);
            if (contentMatch) {
                bodyContent = contentMatch[1];
            }
        }

        // Injecter le CSS dans le HTML avec des styles inline pour garantir le rendu
        const htmlWithCSS = `
            <style>
                ${css}
                /* Styles supplémentaires pour garantir le rendu */
                * {
                    box-sizing: border-box;
                }
                body {
                    margin: 0;
                    padding: 0;
                }
            </style>
            ${bodyContent}
        `;

        // Compiler le template Handlebars
        const template = Handlebars.compile(htmlWithCSS);

        // Rendre le template avec les données
        const rendered = template(data);
        console.log('Template rendu, longueur:', rendered.length);
        return rendered;
    } catch (error) {
        console.error('Erreur lors du rendu du template:', error);
        throw error;
    }
}

/**
 * Prépare les données de mission pour le template
 * @param {Object} mission - Objet mission depuis Supabase
 * @param {Object} user - Utilisateur actuel
 * @returns {Object} - Données formatées pour le template
 */
export function prepareMissionData(mission, user) {
    const metadata = mission.metadata || {};
    const designatedPersons = metadata.designated_persons || [];

    // Calculer la durée
    const startDate = new Date(mission.start_date);
    const endDate = new Date(mission.end_date);
    const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    
    // Convertir les nombres en lettres françaises
    const numberToWords = (num) => {
        const ones = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 
                     'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 
                     'dix-huit', 'dix-neuf'];
        const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 
                     'quatre-vingt', 'quatre-vingt'];
        
        if (num === 0) return 'zéro';
        if (num < 20) return ones[num];
        if (num < 100) {
            const ten = Math.floor(num / 10);
            const one = num % 10;
            if (ten === 7 || ten === 9) {
                return tens[ten] + '-' + ones[10 + one];
            }
            if (one === 0) {
                return tens[ten] + (ten === 8 ? 's' : '');
            }
            if (one === 1 && ten !== 8) {
                return tens[ten] + '-et-un';
            }
            return tens[ten] + '-' + ones[one];
        }
        return num.toString(); // Pour les nombres >= 100, retourner le nombre
    };
    
    // Formater la durée en lettres suivie de chiffres entre parenthèses
    const formatDuration = (days) => {
        const words = numberToWords(days);
        const capitalizedWords = words.charAt(0).toUpperCase() + words.slice(1);
        return `${capitalizedWords} (${days}) jour${days > 1 ? 's' : ''}`;
    };
    
    // Formater les dates
    const formatDate = (date) => {
        const d = new Date(date);
        const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 
                       'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
        return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    };

    const formatDateShort = (date) => {
        const d = new Date(date);
        const months = ['JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUN', 
                       'JUL', 'AOÛ', 'SEP', 'OCT', 'NOV', 'DÉC'];
        return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    };

    // Préparer les personnes désignées
    const personnes = designatedPersons.length > 0
        ? designatedPersons.map(p => ({
            titre: p.title || 'Hon.',
            nom: p.name || '',
            fonction: p.function || '',
            role: p.role || ''
        }))
        : [{
            titre: 'Hon.',
            nom: mission.profiles?.full_name || user?.full_name || 'Agent non spécifié',
            fonction: mission.profiles?.role || user?.role || 'Agent',
            role: ''
        }];

    // Générer un hash de vérification pour la sécurité du document
    const generateVerificationHash = (missionData) => {
        // Créer une chaîne unique à partir des données importantes
        const verificationString = `${missionData.id || mission.id}|${missionData.numero}|${formatDateShort(new Date())}`;
        
        // Simple hash (pour une sécurité renforcée, utiliser crypto.subtle.digest)
        let hash = 0;
        for (let i = 0; i < verificationString.length; i++) {
            const char = verificationString.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convertir en 32 bits
        }
        return Math.abs(hash).toString(16).toUpperCase();
    };

    // Préparer les données pour le template
    const numero = metadata.reference_number || `N° ${mission.id.substring(0, 8).toUpperCase()}/${new Date().getFullYear()}/MISDAC/KIN`;
    const verificationHash = generateVerificationHash({ id: mission.id, numero });
    
    // Créer les données pour le QR code (JSON avec informations de vérification)
    const qrCodeData = {
        id: mission.id,
        numero: numero,
        dateGeneration: new Date().toISOString(),
        hash: verificationHash,
        type: 'ordre-mission'
    };

    return {
        logo: '/assets/logo_ministere.png',
        ministere: 'MINISTÈRE DE L\'INTÉRIEUR<br>SÉCURITÉ, DÉCENTRALISATION ET<br>AFFAIRES COUTUMIÈRES',
        numero: numero,
        intro: 'Les personnes dont les noms et qualités repris ci-dessous sont désignées pour effectuer une mission officielle à l\'extérieur du pays.',
        personnes: personnes,
        lieu: mission.locations ? mission.locations.join(', ') : 'Non spécifié',
        objet: mission.objective || 'Non spécifié',
        duree: formatDuration(durationDays),
        dateDepart: formatDate(mission.start_date),
        dateRetour: formatDate(mission.end_date),
        frais: metadata.mission_fees || 'À charge du MISDAC',
        transport: metadata.transport_means || 'Véhicule de service',
        note: 'Les autorités tant civiles, militaires que consulaires sont priées de leur apporter concours en cas de nécessité.',
        ville: metadata.signature_location || 'Kinshasa',
        dateSignature: metadata.signature_date 
            ? formatDateShort(metadata.signature_date)
            : formatDateShort(new Date()),
        signataire: metadata.signatory_name || 'Le Secrétaire Général',
        signatureImage: metadata.signature_image || null,
        qrCodeData: null, // Sera généré de manière asynchrone
        qrCodeJson: JSON.stringify(qrCodeData) // Données JSON pour générer le QR code
    };
}

