/**
 * Date Utilities
 * Helper functions for date/time formatting and calculations
 */

/**
 * Format ISO date string to readable format
 * @param {string} isoString ISO date string
 * @param {Object} options Formatting options
 * @returns {string} Formatted date string
 */
export function formatDateTime(isoString, options = {}) {
  const date = new Date(isoString);
  
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...options
  };
  
  return date.toLocaleString('en-US', defaultOptions);
}

/**
 * Format date only (no time)
 * @param {string} isoString ISO date string
 * @returns {string} Formatted date string
 */
export function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Format time only (no date)
 * @param {string} isoString ISO date string
 * @returns {string} Formatted time string
 */
export function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Parse user input to ISO date string
 * @param {string} dateString Date string
 * @param {string} timeString Time string
 * @returns {string} ISO date string
 */
export function parseDateTime(dateString, timeString) {
  const combined = `${dateString}T${timeString}`;
  const date = new Date(combined);
  return date.toISOString();
}

/**
 * Check if current time is within grace period of reservation start
 * @param {string} startTime Reservation start time (ISO string)
 * @param {number} gracePeriodMinutes Grace period in minutes
 * @returns {boolean} True if within grace period
 */
export function isWithinGracePeriod(startTime, gracePeriodMinutes) {
  const now = new Date();
  const start = new Date(startTime);
  const graceEnd = new Date(start.getTime() + gracePeriodMinutes * 60 * 1000);
  
  return now >= start && now <= graceEnd;
}

/**
 * Calculate end time by adding hours to start time
 * @param {string} startTime Start time (ISO string)
 * @param {number} hours Hours to add
 * @returns {string} End time (ISO string)
 */
export function calculateEndTime(startTime, hours) {
  const start = new Date(startTime);
  const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
  return end.toISOString();
}

/**
 * Check if two time ranges overlap
 * @param {string} start1 First range start (ISO string)
 * @param {string} end1 First range end (ISO string)
 * @param {string} start2 Second range start (ISO string)
 * @param {string} end2 Second range end (ISO string)
 * @returns {boolean} True if ranges overlap
 */
export function checkOverlap(start1, end1, start2, end2) {
  const s1 = new Date(start1).getTime();
  const e1 = new Date(end1).getTime();
  const s2 = new Date(start2).getTime();
  const e2 = new Date(end2).getTime();
  
  return s1 < e2 && e1 > s2;
}

/**
 * Calculate duration between two times in hours
 * @param {string} start Start time (ISO string)
 * @param {string} end End time (ISO string)
 * @returns {number} Duration in hours
 */
export function calculateDuration(start, end) {
  const startTime = new Date(start).getTime();
  const endTime = new Date(end).getTime();
  const durationMs = endTime - startTime;
  return durationMs / (1000 * 60 * 60);
}

/**
 * Get current date/time as ISO string
 * @returns {string} Current date/time in ISO format
 */
export function now() {
  return new Date().toISOString();
}

/**
 * Get date/time input value (for datetime-local input)
 * @param {string} isoString ISO date string
 * @returns {string} Formatted for datetime-local input
 */
export function toInputValue(isoString) {
  const date = new Date(isoString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Get relative time string (e.g., "2 hours ago", "in 30 minutes")
 * @param {string} isoString ISO date string
 * @returns {string} Relative time string
 */
export function getRelativeTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = date - now;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMins < 0) {
    // Past
    const absMins = Math.abs(diffMins);
    if (absMins < 60) {
      return `${absMins} minute${absMins !== 1 ? 's' : ''} ago`;
    } else if (absMins < 1440) {
      const hours = Math.floor(absMins / 60);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(absMins / 1440);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  } else {
    // Future
    if (diffMins < 60) {
      return `in ${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
    } else if (diffMins < 1440) {
      const hours = Math.floor(diffMins / 60);
      return `in ${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(diffMins / 1440);
      return `in ${days} day${days !== 1 ? 's' : ''}`;
    }
  }
}
