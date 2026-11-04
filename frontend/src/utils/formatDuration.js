/**
 * Formats duration into human-readable hours and minutes (e.g., '7h 42m' or localized).
 * @param {number} val The duration value
 * @param {'s' | 'm'} unit The unit of the duration value ('s' for seconds, 'm' for minutes)
 * @param {Function} t Optional i18n translation function
 * @returns {string} The formatted duration string
 */
import i18n from '../i18n';

export const formatDuration = (val, unit = 'm', t = null) => {
  const translate = t || ((k) => i18n.t(k));
  const hUnit = translate('common.units.hrs');
  const mUnit = translate('common.units.mins');

  if (val === undefined || val === null || isNaN(val)) {
    return `0${mUnit}`;
  }
  
  const totalMinutes = unit === 's' ? Math.round(val / 60) : Math.round(val);
  
  if (totalMinutes <= 0) {
    return `0${mUnit}`;
  }
  
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  if (hours > 0) {
    return `${hours}${hUnit} ${minutes}${mUnit}`;
  }
  
  return `${minutes}${mUnit}`;
};

export default formatDuration;
