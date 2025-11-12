/**
 * Main Application Entry Point
 * Handles initialization, routing, and controller management
 */

import storageManager from './storage-manager.js';
import authService from './services/auth-service.js';
import LoginController from './controllers/login-controller.js';
import StudentDashboardController from './controllers/student-dashboard-controller.js';
import AdminDashboardController from './controllers/admin-dashboard-controller.js';
import { showToast } from './utils/dom-utils.js';

class App {
  constructor() {
    this.currentController = null;
    this.appContainer = null;
  }

  /**
   * Initialize the application
   */
  async init() {
    console.log('Initializing Library Seat Reservation System...');

    try {
      // Get app container
      this.appContainer = document.getElementById('app-content');
      
      if (!this.appContainer) {
        throw new Error('App container not found');
      }

      // Initialize database
      await this.initializeDatabase();

      // Set up event listeners
      this.setupEventListeners();

      // Handle security disclaimer
      this.setupSecurityDisclaimer();

      // Route to appropriate view
      await this.route();

      console.log('Application initialized successfully');
    } catch (error) {
      console.error('Failed to initialize application:', error);
      this.showFatalError('Failed to initialize application. Please refresh the page.');
    }
  }

  /**
   * Initialize database
   */
  async initializeDatabase() {
    try {
      // Initialize localStorage
      await storageManager.initStorage();
      console.log('Storage initialized');

      // Check if first run
      const isFirstRun = await storageManager.checkFirstRun();

      if (isFirstRun) {
        console.log('First run detected, importing initial data...');
        
        // Fetch and import initial data
        const response = await fetch('assets/data/database.json');
        if (!response.ok) {
          throw new Error('Failed to fetch database.json');
        }
        
        const jsonData = await response.json();
        await storageManager.importInitialData(jsonData);
        
        console.log('Initial data imported successfully');
      } else {
        console.log('Storage already initialized');
      }
    } catch (error) {
      console.error('Storage initialization error:', error);
      throw error;
    }
  }

  /**
   * Set up event listeners
   */
  setupEventListeners() {
    // Listen for login events
    window.addEventListener('userLoggedIn', () => {
      this.route();
    });

    // Listen for logout events
    window.addEventListener('userLoggedOut', () => {
      this.route();
    });

    // Handle browser back/forward
    window.addEventListener('popstate', () => {
      this.route();
    });
  }

  /**
   * Set up security disclaimer
   */
  setupSecurityDisclaimer() {
    const disclaimer = document.getElementById('security-disclaimer');
    const dismissButton = document.getElementById('dismiss-disclaimer');

    if (!disclaimer || !dismissButton) return;

    // Check if already dismissed in this session
    const dismissed = sessionStorage.getItem('disclaimer-dismissed');
    
    if (dismissed) {
      disclaimer.classList.add('hidden');
    } else {
      // Show disclaimer
      disclaimer.classList.remove('hidden');
      
      // Handle dismiss
      dismissButton.addEventListener('click', () => {
        disclaimer.classList.add('hidden');
        sessionStorage.setItem('disclaimer-dismissed', 'true');
      });
    }
  }

  /**
   * Route to appropriate view based on authentication state
   */
  async route() {
    // Destroy current controller
    if (this.currentController && this.currentController.destroy) {
      this.currentController.destroy();
      this.currentController = null;
    }

    // Check authentication
    const isAuthenticated = authService.isAuthenticated();
    const currentUser = authService.getCurrentUser();

    if (!isAuthenticated) {
      // Show login view
      await this.showLogin();
    } else {
      // Check user role
      if (authService.isAdmin()) {
        // Show admin dashboard
        await this.showAdminDashboard();
      } else {
        // Show student dashboard
        await this.showStudentDashboard();
      }
    }
  }

  /**
   * Show login view
   */
  async showLogin() {
    console.log('Showing login view');
    
    // Update navigation
    this.updateNavigation(false);
    
    // Create and initialize login controller
    this.currentController = new LoginController();
    await this.currentController.init(this.appContainer);
  }

  /**
   * Show student dashboard
   */
  async showStudentDashboard() {
    console.log('Showing student dashboard');
    
    // Update navigation
    this.updateNavigation(true, false);
    
    // Create and initialize student dashboard controller
    this.currentController = new StudentDashboardController();
    await this.currentController.init(this.appContainer);
  }

  /**
   * Show admin dashboard
   */
  async showAdminDashboard() {
    console.log('Showing admin dashboard');
    
    // Update navigation
    this.updateNavigation(true, true);
    
    // Create and initialize admin dashboard controller
    this.currentController = new AdminDashboardController();
    await this.currentController.init(this.appContainer);
  }

  /**
   * Update navigation based on authentication state
   * @param {boolean} isAuthenticated Whether user is authenticated
   * @param {boolean} isAdmin Whether user is admin
   */
  updateNavigation(isAuthenticated, isAdmin = false) {
    const nav = document.getElementById('main-nav');
    
    if (!nav) return;

    nav.innerHTML = '';

    if (isAuthenticated) {
      const user = authService.getCurrentUser();
      
      // User info
      const userInfo = document.createElement('span');
      userInfo.className = 'nav__user-info';
      userInfo.textContent = user.displayName;
      nav.appendChild(userInfo);
    }
  }

  /**
   * Show fatal error
   * @param {string} message Error message
   */
  showFatalError(message) {
    if (this.appContainer) {
      this.appContainer.innerHTML = `
        <div class="error-container">
          <div class="error-icon">⚠️</div>
          <h2>Application Error</h2>
          <p>${message}</p>
          <button class="btn btn--primary" onclick="window.location.reload()">Reload Page</button>
        </div>
      `;
    }
  }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
  });
} else {
  const app = new App();
  app.init();
}

// Export for debugging
window.app = App;
