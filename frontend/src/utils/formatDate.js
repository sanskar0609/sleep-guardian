/**
 * Formats date and time values into localized formats using Intl.DateTimeFormat.
 * Supports:
 * - English (en-IN)
 * - Marathi (mr-IN)
 * - Hindi (hi-IN)
 */
import i18n from '../i18n';

export const getActiveLocale = () => {
  const lang = (i18n.language || 'en').split('-')[0];
  switch (lang) {
    case 'mr':
      return 'mr-IN';
    case 'hi':
      return 'hi-IN';
    case 'en':
    default:
      return 'en-IN';
  }
};

export const formatDate = (dateStr, customLocale = null) => {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    
    const locale = customLocale || getActiveLocale();
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Kolkata'
    }).format(date);
  } catch (e) {
    return dateStr;
  }
};

export const formatFullDate = (dateStr, customLocale = null) => {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    
    const locale = customLocale || getActiveLocale();
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Kolkata'
    }).format(date);
  } catch (e) {
    return dateStr;
  }
};

export const formatTime = (dateStr, customLocale = null) => {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    
    const locale = customLocale || getActiveLocale();
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata'
    }).format(date);
  } catch (e) {
    return dateStr;
  }
};

export const formatDateTime = (dateStr, customLocale = null) => {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    
    const locale = customLocale || getActiveLocale();
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata'
    }).format(date);
  } catch (e) {
    return dateStr;
  }
};

export const formatNumber = (num, options = {}) => {
  if (num === null || num === undefined || isNaN(num)) return '0';
  const locale = getActiveLocale();
  return new Intl.NumberFormat(locale, options).format(num);
};

export default {
  formatDate,
  formatFullDate,
  formatTime,
  formatDateTime,
  formatNumber,
  getActiveLocale
};
