/**
 * DOM Utilities
 * Helper functions for DOM manipulation and UI feedback
 */

/**
 * Create an element with attributes and content
 * @param {string} tag HTML tag name
 * @param {Object} attributes Element attributes
 * @param {string|HTMLElement|Array} content Element content
 * @returns {HTMLElement} Created element
 */
export function createElement(tag, attributes = {}, content = null) {
  const element = document.createElement(tag);
  
  // Set attributes
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === 'className') {
      element.className = value;
    } else if (key === 'dataset') {
      Object.entries(value).forEach(([dataKey, dataValue]) => {
        element.dataset[dataKey] = dataValue;
      });
    } else {
      element.setAttribute(key, value);
    }
  });
  
  // Set content
  if (content) {
    if (typeof content === 'string') {
      element.textContent = content;
    } else if (content instanceof HTMLElement) {
      element.appendChild(content);
    } else if (Array.isArray(content)) {
      content.forEach(child => {
        if (child instanceof HTMLElement) {
          element.appendChild(child);
        }
      });
    }
  }
  
  return element;
}

/**
 * Show a toast notification
 * @param {string} message Toast message
 * @param {string} type Toast type (success, error, warning, info)
 * @param {number} duration Duration in milliseconds
 */
export function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = createElement('div', {
    className: `toast toast--${type}`,
    role: 'status',
    'aria-live': 'polite'
  });
  
  const messageEl = createElement('p', { className: 'toast__message' }, message);
  toast.appendChild(messageEl);
  
  container.appendChild(toast);
  
  // Announce to screen readers
  announceToScreenReader(message);
  
  // Auto-remove after duration
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, duration);
}

/**
 * Show an error message
 * @param {string} message Error message
 * @param {HTMLElement} container Container element
 */
export function showError(message, container = null) {
  if (container) {
    const errorEl = createElement('div', {
      className: 'form__error',
      role: 'alert'
    }, message);
    container.appendChild(errorEl);
  } else {
    showToast(message, 'error', 5000);
  }
  
  // Announce to screen readers
  announceToScreenReader(message, 'assertive');
}

/**
 * Clear all error messages in a container
 * @param {HTMLElement} container Container element
 */
export function clearErrors(container) {
  const errors = container.querySelectorAll('.form__error');
  errors.forEach(error => error.remove());
}

/**
 * Show a loading spinner
 * @param {HTMLElement} container Container element
 * @param {string} message Loading message
 * @returns {HTMLElement} Spinner element
 */
export function showLoading(container, message = 'Loading...') {
  const spinner = createElement('div', { className: 'loading' });
  
  const spinnerIcon = createElement('div', { className: 'spinner' });
  const spinnerText = createElement('p', {}, message);
  
  spinner.appendChild(spinnerIcon);
  spinner.appendChild(spinnerText);
  
  container.appendChild(spinner);
  
  return spinner;
}

/**
 * Hide loading spinner
 * @param {HTMLElement} spinner Spinner element
 */
export function hideLoading(spinner) {
  if (spinner && spinner.parentNode) {
    spinner.remove();
  }
}

/**
 * Debounce function calls
 * @param {Function} func Function to debounce
 * @param {number} wait Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function calls
 * @param {Function} func Function to throttle
 * @param {number} limit Time limit in milliseconds
 * @returns {Function} Throttled function
 */
export function throttle(func, limit = 300) {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Announce message to screen readers
 * @param {string} message Message to announce
 * @param {string} priority Priority level ('polite' or 'assertive')
 */
export function announceToScreenReader(message, priority = 'polite') {
  const announcer = priority === 'assertive' 
    ? document.getElementById('error-message')
    : document.getElementById('status-message');
    
  if (announcer) {
    announcer.textContent = message;
    // Clear after a delay
    setTimeout(() => {
      announcer.textContent = '';
    }, 1000);
  }
}

/**
 * Scroll to element smoothly
 * @param {HTMLElement} element Element to scroll to
 * @param {Object} options Scroll options
 */
export function scrollToElement(element, options = {}) {
  const defaultOptions = {
    behavior: 'smooth',
    block: 'start',
    ...options
  };
  
  element.scrollIntoView(defaultOptions);
}

/**
 * Check if element is in viewport
 * @param {HTMLElement} element Element to check
 * @returns {boolean} True if in viewport
 */
export function isInViewport(element) {
  const rect = element.getBoundingClientRect();
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  );
}

/**
 * Sanitize HTML string to prevent XSS
 * @param {string} html HTML string
 * @returns {string} Sanitized HTML
 */
export function sanitizeHTML(html) {
  const temp = document.createElement('div');
  temp.textContent = html;
  return temp.innerHTML;
}

/**
 * Format error for display
 * @param {Object} error Error object
 * @returns {string} Formatted error message
 */
export function formatError(error) {
  if (typeof error === 'string') {
    return error;
  }
  
  if (error.message) {
    return error.message;
  }
  
  if (error.error && error.error.message) {
    return error.error.message;
  }
  
  return 'An unexpected error occurred';
}

/**
 * Copy text to clipboard
 * @param {string} text Text to copy
 * @returns {Promise<boolean>} True if successful
 */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard', 'success');
    return true;
  } catch (error) {
    console.error('Failed to copy:', error);
    showToast('Failed to copy to clipboard', 'error');
    return false;
  }
}

/**
 * Download data as file
 * @param {string} data File data
 * @param {string} filename Filename
 * @param {string} mimeType MIME type
 */
export function downloadFile(data, filename, mimeType = 'text/plain') {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
