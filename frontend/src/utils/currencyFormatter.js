/**
 * Utilitaire de formatage des devises
 * Supporte CDF (Franc Congolais) et USD (Dollar US)
 */

/**
 * Formate un montant avec sa devise
 * @param {number} amount - Montant à formater
 * @param {string} currency - Devise (CDF ou USD)
 * @param {object} options - Options de formatage
 * @returns {string} Montant formaté
 */
export const formatCurrency = (amount, currency = 'CDF', options = {}) => {
    if (amount === null || amount === undefined || amount === '') {
        return '-';
    }

    const {
        minimumFractionDigits = 0,
        maximumFractionDigits = 2,
        showSymbol = true
    } = options;

    const numAmount = parseFloat(amount) || 0;
    
    // Gérer chaque devise spécifiquement car CDF n'est pas reconnu par Intl.NumberFormat
    if (currency === 'CDF') {
        const minFrac = minimumFractionDigits !== undefined ? minimumFractionDigits : 0;
        const maxFrac = maximumFractionDigits !== undefined ? maximumFractionDigits : 0;
        const formatted = new Intl.NumberFormat('fr-FR', {
            style: 'decimal',
            minimumFractionDigits: minFrac,
            maximumFractionDigits: maxFrac
        }).format(numAmount);
        
        return showSymbol ? `${formatted} CDF` : formatted;
    } else if (currency === 'USD') {
        const minFrac = minimumFractionDigits !== undefined ? minimumFractionDigits : 0;
        const maxFrac = maximumFractionDigits !== undefined ? maximumFractionDigits : 0;
        const formatted = new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: minFrac,
            maximumFractionDigits: maxFrac
        }).format(numAmount);
        
        return showSymbol ? `${formatted} USD` : formatted;
    } else {
        // Fallback pour d'autres devises
        const formatted = new Intl.NumberFormat('fr-FR', {
            style: 'decimal',
            minimumFractionDigits: minimumFractionDigits || 0,
            maximumFractionDigits: maximumFractionDigits || 2
        }).format(numAmount);
        
        return showSymbol ? `${formatted} ${currency}` : formatted;
    }
};

/**
 * Formate un montant de manière compacte (avec K, M, etc.)
 * @param {number} amount - Montant à formater
 * @param {string} currency - Devise
 * @returns {string} Montant formaté de manière compacte
 */
export const formatCurrencyCompact = (amount, currency = 'CDF') => {
    if (amount === null || amount === undefined || amount === '') {
        return '-';
    }

    const numAmount = parseFloat(amount) || 0;
    const symbols = {
        CDF: 'CDF',
        USD: 'USD'
    };

    if (numAmount >= 1000000) {
        return `${(numAmount / 1000000).toFixed(1)}M ${symbols[currency] || 'CDF'}`;
    } else if (numAmount >= 1000) {
        return `${(numAmount / 1000).toFixed(1)}K ${symbols[currency] || 'CDF'}`;
    }

    return formatCurrency(numAmount, currency, { maximumFractionDigits: 0 });
};

/**
 * Obtient le symbole de devise
 * @param {string} currency - Code devise
 * @returns {string} Symbole de la devise
 */
export const getCurrencySymbol = (currency = 'CDF') => {
    const symbols = {
        CDF: 'CDF',
        USD: 'USD'
    };
    return symbols[currency] || 'CDF';
};

/**
 * Liste des devises disponibles
 */
export const AVAILABLE_CURRENCIES = [
    { code: 'CDF', name: 'Franc Congolais (CDF)', symbol: 'CDF' },
    { code: 'USD', name: 'Dollar US (USD)', symbol: 'USD' }
];

/**
 * Convertit un montant d'une devise à une autre (taux de change basique)
 * ⚠️ Pour un vrai système, il faudrait utiliser un service de taux de change en temps réel
 * @param {number} amount - Montant à convertir
 * @param {string} fromCurrency - Devise source
 * @param {string} toCurrency - Devise cible
 * @param {number} exchangeRate - Taux de change (par défaut: 1 USD = 2800 CDF)
 * @returns {number} Montant converti
 */
export const convertCurrency = (amount, fromCurrency, toCurrency, exchangeRate = 2800) => {
    if (fromCurrency === toCurrency) {
        return amount;
    }

    if (fromCurrency === 'USD' && toCurrency === 'CDF') {
        return amount * exchangeRate;
    } else if (fromCurrency === 'CDF' && toCurrency === 'USD') {
        return amount / exchangeRate;
    }

    return amount;
};

