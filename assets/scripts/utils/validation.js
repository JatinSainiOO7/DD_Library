/**
 * Validation Utilities
 * Helper functions for input validation
 */

/**
 * Validate username
 * @param {string} username Username to validate
 * @returns {Object} Validation result {valid, error}
 */
export function validateUsername(username) {
  if (!username || username.trim().length === 0) {
    return {
      valid: false,
      error: 'Username is required'
    };
  }
  
  if (username.trim().length < 3) {
    return {
      valid: false,
      error: 'Username must be at least 3 characters'
    };
  }
  
  if (username.trim().length > 50) {
    return {
      valid: false,
      error: 'Username must be less than 50 characters'
    };
  }
  
  // Check for valid characters (alphanumeric, underscore, hyphen)
  if (!/^[a-zA-Z0-9_-]+$/.test(username.trim())) {
    return {
      valid: false,
      error: 'Username can only contain letters, numbers, underscores, and hyphens'
    };
  }
  
  return { valid: true };
}

/**
 * Validate password
 * @param {string} password Password to validate
 * @returns {Object} Validation result {valid, error}
 */
export function validatePassword(password) {
  if (!password || password.length === 0) {
    return {
      valid: false,
      error: 'Password is required'
    };
  }
  
  if (password.length < 6) {
    return {
      valid: false,
      error: 'Password must be at least 6 characters'
    };
  }
  
  if (password.length > 100) {
    return {
      valid: false,
      error: 'Password must be less than 100 characters'
    };
  }
  
  return { valid: true };
}

/**
 * Validate display name
 * @param {string} displayName Display name to validate
 * @returns {Object} Validation result {valid, error}
 */
export function validateDisplayName(displayName) {
  if (!displayName || displayName.trim().length === 0) {
    return {
      valid: false,
      error: 'Display name is required'
    };
  }
  
  if (displayName.trim().length > 100) {
    return {
      valid: false,
      error: 'Display name must be less than 100 characters'
    };
  }
  
  return { valid: true };
}

/**
 * Validate email address
 * @param {string} email Email to validate
 * @returns {Object} Validation result {valid, error}
 */
export function validateEmail(email) {
  if (!email || email.trim().length === 0) {
    return {
      valid: false,
      error: 'Email is required'
    };
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return {
      valid: false,
      error: 'Please enter a valid email address'
    };
  }
  
  return { valid: true };
}

/**
 * Validate time range
 * @param {string} start Start time (ISO string)
 * @param {string} end End time (ISO string)
 * @returns {Object} Validation result {valid, error}
 */
export function validateTimeRange(start, end) {
  if (!start || !end) {
    return {
      valid: false,
      error: 'Start and end times are required'
    };
  }
  
  const startTime = new Date(start);
  const endTime = new Date(end);
  
  if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
    return {
      valid: false,
      error: 'Invalid date format'
    };
  }
  
  if (endTime <= startTime) {
    return {
      valid: false,
      error: 'End time must be after start time'
    };
  }
  
  // Check if start time is in the past
  const now = new Date();
  if (startTime < now) {
    return {
      valid: false,
      error: 'Start time cannot be in the past'
    };
  }
  
  return { valid: true };
}

/**
 * Validate seat data
 * @param {Object} seatData Seat data to validate
 * @returns {Object} Validation result {valid, error}
 */
export function validateSeatData(seatData) {
  if (!seatData.label || seatData.label.trim().length === 0) {
    return {
      valid: false,
      error: 'Seat label is required'
    };
  }
  
  if (!seatData.zone || seatData.zone.trim().length === 0) {
    return {
      valid: false,
      error: 'Zone is required'
    };
  }
  
  if (seatData.x === undefined || seatData.x === null) {
    return {
      valid: false,
      error: 'X coordinate is required'
    };
  }
  
  if (seatData.y === undefined || seatData.y === null) {
    return {
      valid: false,
      error: 'Y coordinate is required'
    };
  }
  
  if (!Number.isInteger(seatData.x) || seatData.x < 0) {
    return {
      valid: false,
      error: 'X coordinate must be a non-negative integer'
    };
  }
  
  if (!Number.isInteger(seatData.y) || seatData.y < 0) {
    return {
      valid: false,
      error: 'Y coordinate must be a non-negative integer'
    };
  }
  
  return { valid: true };
}

/**
 * Validate settings
 * @param {Object} settings Settings to validate
 * @returns {Object} Validation result {valid, error}
 */
export function validateSettings(settings) {
  if (settings.gracePeriodMinutes !== undefined) {
    const value = Number(settings.gracePeriodMinutes);
    if (isNaN(value) || value <= 0 || value > 120) {
      return {
        valid: false,
        error: 'Grace period must be between 1 and 120 minutes'
      };
    }
  }
  
  if (settings.noShowTimeoutMinutes !== undefined) {
    const value = Number(settings.noShowTimeoutMinutes);
    if (isNaN(value) || value <= 0 || value > 120) {
      return {
        valid: false,
        error: 'No-show timeout must be between 1 and 120 minutes'
      };
    }
  }
  
  if (settings.maxAllocationMonths !== undefined) {
    const value = Number(settings.maxAllocationMonths);
    if (isNaN(value) || value <= 0 || value > 24) {
      return {
        valid: false,
        error: 'Max allocation period must be between 1 and 24 months'
      };
    }
  }
  
  if (settings.defaultMonthlyFee !== undefined) {
    const value = Number(settings.defaultMonthlyFee);
    if (isNaN(value) || value <= 0) {
      return {
        valid: false,
        error: 'Default monthly fee must be a positive number'
      };
    }
  }
  
  if (settings.maxDailyHours !== undefined) {
    const value = Number(settings.maxDailyHours);
    if (isNaN(value) || value <= 0 || value > 24) {
      return {
        valid: false,
        error: 'Max daily hours must be between 1 and 24 hours'
      };
    }
  }
  
  return { valid: true };
}

/**
 * Validate required field
 * @param {any} value Value to validate
 * @param {string} fieldName Field name for error message
 * @returns {Object} Validation result {valid, error}
 */
export function validateRequired(value, fieldName = 'This field') {
  if (value === undefined || value === null || value === '') {
    return {
      valid: false,
      error: `${fieldName} is required`
    };
  }
  
  if (typeof value === 'string' && value.trim().length === 0) {
    return {
      valid: false,
      error: `${fieldName} is required`
    };
  }
  
  return { valid: true };
}

/**
 * Validate number range
 * @param {number} value Value to validate
 * @param {number} min Minimum value
 * @param {number} max Maximum value
 * @param {string} fieldName Field name for error message
 * @returns {Object} Validation result {valid, error}
 */
export function validateNumberRange(value, min, max, fieldName = 'Value') {
  const num = Number(value);
  
  if (isNaN(num)) {
    return {
      valid: false,
      error: `${fieldName} must be a number`
    };
  }
  
  if (num < min || num > max) {
    return {
      valid: false,
      error: `${fieldName} must be between ${min} and ${max}`
    };
  }
  
  return { valid: true };
}

/**
 * Validate form data
 * @param {Object} data Form data
 * @param {Object} rules Validation rules
 * @returns {Object} Validation result {valid, errors}
 */
export function validateForm(data, rules) {
  const errors = {};
  let valid = true;
  
  Object.entries(rules).forEach(([field, validators]) => {
    const value = data[field];
    
    for (const validator of validators) {
      const result = validator(value);
      if (!result.valid) {
        errors[field] = result.error;
        valid = false;
        break; // Stop at first error for this field
      }
    }
  });
  
  return { valid, errors };
}
