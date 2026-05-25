/**
 * Currency formatting utilities for Kenyan Shillings (KSh)
 */

/**
 * Format a number as Kenyan Shillings
 * @param {number} amount - The amount to format
 * @param {boolean} includeSymbol - Whether to include the KSh symbol (default: true)
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount, includeSymbol = true) => {
    const formatted = Number(amount || 0).toLocaleString('en-KE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    return includeSymbol ? `KSh ${formatted}` : formatted;
};

/**
 * Format currency for input fields (without symbol)
 * @param {number} amount - The amount to format
 * @returns {string} Formatted number string
 */
export const formatCurrencyInput = (amount) => {
    return formatCurrency(amount, false);
};

/**
 * Parse currency string to number
 * @param {string} value - The currency string to parse
 * @returns {number} Parsed number
 */
export const parseCurrency = (value) => {
    if (typeof value === 'number') return value;
    const cleaned = String(value).replace(/[^0-9.-]/g, '');
    return parseFloat(cleaned) || 0;
};

export default {
    formatCurrency,
    formatCurrencyInput,
    parseCurrency
};
