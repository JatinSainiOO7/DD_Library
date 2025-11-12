/**
 * Modal Component
 * Reusable modal dialog with focus trap and accessibility features
 */

class Modal {
  constructor() {
    this.overlay = null;
    this.modal = null;
    this.focusableElements = [];
    this.previousFocus = null;
  }

  /**
   * Show a modal dialog
   * @param {string} title Modal title
   * @param {string|HTMLElement} content Modal content (HTML string or element)
   * @param {Array} actions Array of action objects {text, onClick, className}
   * @param {Object} options Additional options {closeOnOverlay, showCloseButton}
   */
  show(title, content, actions = [], options = {}) {
    const {
      closeOnOverlay = true,
      showCloseButton = true
    } = options;

    // Store current focus
    this.previousFocus = document.activeElement;

    // Create overlay
    this.overlay = document.createElement('div');
    this.overlay.className = 'modal-overlay';
    this.overlay.setAttribute('role', 'presentation');

    // Create modal
    this.modal = document.createElement('div');
    this.modal.className = 'modal';
    this.modal.setAttribute('role', 'dialog');
    this.modal.setAttribute('aria-modal', 'true');
    this.modal.setAttribute('aria-labelledby', 'modal-title');

    // Create header
    const header = document.createElement('div');
    header.className = 'modal__header';

    const titleElement = document.createElement('h2');
    titleElement.id = 'modal-title';
    titleElement.className = 'modal__title';
    titleElement.textContent = title;
    header.appendChild(titleElement);

    if (showCloseButton) {
      const closeButton = document.createElement('button');
      closeButton.className = 'modal__close';
      closeButton.setAttribute('aria-label', 'Close modal');
      closeButton.innerHTML = '&times;';
      closeButton.addEventListener('click', () => this.hide());
      header.appendChild(closeButton);
    }

    this.modal.appendChild(header);

    // Create body
    const body = document.createElement('div');
    body.className = 'modal__body';
    
    if (typeof content === 'string') {
      body.innerHTML = content;
    } else if (content instanceof HTMLElement) {
      body.appendChild(content);
    }
    
    this.modal.appendChild(body);

    // Create footer with actions
    if (actions.length > 0) {
      const footer = document.createElement('div');
      footer.className = 'modal__footer';

      actions.forEach(action => {
        const button = document.createElement('button');
        button.className = action.className || 'btn btn--secondary';
        button.textContent = action.text;
        button.addEventListener('click', (e) => {
          if (action.onClick) {
            action.onClick(e);
          }
        });
        footer.appendChild(button);
      });

      this.modal.appendChild(footer);
    }

    // Add to DOM
    this.overlay.appendChild(this.modal);
    document.body.appendChild(this.overlay);

    // Handle overlay click
    if (closeOnOverlay) {
      this.overlay.addEventListener('click', (e) => {
        if (e.target === this.overlay) {
          this.hide();
        }
      });
    }

    // Handle escape key
    this.handleEscape = (e) => {
      if (e.key === 'Escape') {
        this.hide();
      }
    };
    document.addEventListener('keydown', this.handleEscape);

    // Set up focus trap
    this.setupFocusTrap();

    // Focus first focusable element
    setTimeout(() => {
      if (this.focusableElements.length > 0) {
        this.focusableElements[0].focus();
      }
    }, 100);

    // Prevent body scroll
    document.body.style.overflow = 'hidden';
  }

  /**
   * Hide the modal
   */
  hide() {
    if (this.overlay) {
      // Remove event listeners
      document.removeEventListener('keydown', this.handleEscape);

      // Remove from DOM
      this.overlay.remove();
      this.overlay = null;
      this.modal = null;

      // Restore body scroll
      document.body.style.overflow = '';

      // Restore focus
      if (this.previousFocus) {
        this.previousFocus.focus();
        this.previousFocus = null;
      }
    }
  }

  /**
   * Show a confirmation dialog
   * @param {string} message Confirmation message
   * @param {Function} onConfirm Callback when confirmed
   * @param {Function} onCancel Callback when cancelled
   * @param {Object} options Additional options
   * @returns {Promise} Promise that resolves with true/false
   */
  showConfirm(message, onConfirm = null, onCancel = null, options = {}) {
    const {
      title = 'Confirm',
      confirmText = 'Confirm',
      cancelText = 'Cancel',
      confirmClass = 'btn btn--primary',
      cancelClass = 'btn btn--secondary'
    } = options;

    return new Promise((resolve) => {
      const content = `<p>${message}</p>`;

      const actions = [
        {
          text: cancelText,
          className: cancelClass,
          onClick: () => {
            if (onCancel) onCancel();
            this.hide();
            resolve(false);
          }
        },
        {
          text: confirmText,
          className: confirmClass,
          onClick: () => {
            if (onConfirm) onConfirm();
            this.hide();
            resolve(true);
          }
        }
      ];

      this.show(title, content, actions, { closeOnOverlay: false });
    });
  }

  /**
   * Show an alert dialog
   * @param {string} message Alert message
   * @param {string} title Alert title
   * @param {string} type Alert type (success, error, warning, info)
   */
  showAlert(message, title = 'Notice', type = 'info') {
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };

    const content = `
      <div style="text-align: center;">
        <div style="font-size: 3rem; margin-bottom: 1rem;">${icons[type] || icons.info}</div>
        <p>${message}</p>
      </div>
    `;

    const actions = [
      {
        text: 'OK',
        className: 'btn btn--primary btn--block',
        onClick: () => this.hide()
      }
    ];

    this.show(title, content, actions);
  }

  /**
   * Set up focus trap within modal
   */
  setupFocusTrap() {
    if (!this.modal) return;

    // Get all focusable elements
    const focusableSelectors = [
      'a[href]',
      'button:not([disabled])',
      'textarea:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ];

    this.focusableElements = Array.from(
      this.modal.querySelectorAll(focusableSelectors.join(','))
    );

    if (this.focusableElements.length === 0) return;

    const firstElement = this.focusableElements[0];
    const lastElement = this.focusableElements[this.focusableElements.length - 1];

    // Handle tab key
    this.handleTab = (e) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    this.modal.addEventListener('keydown', this.handleTab);
  }

  /**
   * Check if modal is currently open
   * @returns {boolean} True if modal is open
   */
  isOpen() {
    return this.overlay !== null;
  }
}

// Export singleton instance
const modal = new Modal();
export default modal;
