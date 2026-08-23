/**
 * Formats duration into human-readable hours and minutes (e.g., '7h 42m').
 * @param {number} val The duration value
 * @param {'s' | 'm'} unit The unit of the duration value ('s' for seconds, 'm' for minutes)
 * @returns {string} The formatted duration string
 */
export const formatDuration = (val, unit = 'm') => {
  if (val === undefined || val === null || isNaN(val)) {
    return '0m';
  }
  
  const totalMinutes = unit === 's' ? Math.round(val / 60) : Math.round(val);
  
  if (totalMinutes <= 0) {
    return '0m';
  }
  
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  
  return `${minutes}m`;
};

export default formatDuration;
