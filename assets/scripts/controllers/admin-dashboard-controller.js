/**
 * Admin Dashboard Controller
 * Handles admin view with user management, seat management, settings, and data operations
 */

import authService from '../services/auth-service.js';
import adminService from '../services/admin-service.js';
import storageManager from '../storage-manager.js';
import SeatGrid from '../components/seat-grid.js';
import modal from '../components/modal.js';
import { showToast, showError, clearErrors } from '../utils/dom-utils.js';
import { validateSeatData, validateSettings } from '../utils/validation.js';

class AdminDashboardController {
  constructor() {
    this.container = null;
    this.currentUser = null;
    this.currentView = 'users'; // 'users', 'seats', 'settings', 'data'
    this.seatGrid = new SeatGrid();
  }

  /**
   * Initialize the admin dashboard
   * @param {HTMLElement} container Container element
   */
  async init(container) {
    this.container = container;
    this.currentUser = authService.getCurrentUser();

    // Check admin permissions
    if (!authService.isAdmin()) {
      showToast('Access denied. Admin permissions required.', 'error');
      return;
    }

    await this.render();
  }

  /**
   * Render the dashboard
   */
  async render() {
    this.container.innerHTML = '';

    // Create dashboard layout
    const dashboard = document.createElement('div');
    dashboard.className = 'admin-dashboard';

    // Create header
    const header = this.createHeader();
    dashboard.appendChild(header);

    // Create navigation tabs
    const nav = this.createNavigation();
    dashboard.appendChild(nav);

    // Create main content area
    const main = document.createElement('div');
    main.className = 'admin-dashboard__main';
    main.id = 'admin-content';

    dashboard.appendChild(main);
    this.container.appendChild(dashboard);

    // Load current view
    await this.loadView(this.currentView);
  }

  /**
   * Create dashboard header
   * @returns {HTMLElement} Header element
   */
  createHeader() {
    const header = document.createElement('div');
    header.className = 'admin-dashboard__header';

    const title = document.createElement('div');
    title.className = 'admin-dashboard__title-section';
    
    const h1 = document.createElement('h1');
    h1.className = 'admin-dashboard__title';
    h1.textContent = 'Admin Dashboard';
    
    const subtitle = document.createElement('p');
    subtitle.className = 'admin-dashboard__subtitle';
    subtitle.textContent = `Logged in as ${this.currentUser.displayName} (${this.currentUser.role})`;
    
    title.appendChild(h1);
    title.appendChild(subtitle);

    const actions = document.createElement('div');
    actions.className = 'admin-dashboard__actions';
    
    const logoutButton = document.createElement('button');
    logoutButton.className = 'btn btn--secondary';
    logoutButton.textContent = 'Logout';
    logoutButton.addEventListener('click', () => this.handleLogout());
    
    actions.appendChild(logoutButton);

    header.appendChild(title);
    header.appendChild(actions);

    return header;
  }

  /**
   * Create navigation tabs
   * @returns {HTMLElement} Navigation element
   */
  createNavigation() {
    const nav = document.createElement('nav');
    nav.className = 'admin-dashboard__nav';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Admin navigation');

    const tabs = [
      { id: 'users', label: 'Users', icon: '👥' },
      { id: 'seats', label: 'Seats', icon: '💺' },
      { id: 'settings', label: 'Settings', icon: '⚙️' },
      { id: 'data', label: 'Data', icon: '💾' }
    ];

    tabs.forEach(tab => {
      const button = document.createElement('button');
      button.className = 'admin-dashboard__nav-item';
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', this.currentView === tab.id ? 'true' : 'false');
      
      if (this.currentView === tab.id) {
        button.classList.add('admin-dashboard__nav-item--active');
      }
      
      button.innerHTML = `<span class="nav-item__icon">${tab.icon}</span><span class="nav-item__label">${tab.label}</span>`;
      
      button.addEventListener('click', () => {
        this.switchView(tab.id);
      });
      
      nav.appendChild(button);
    });

    return nav;
  }

  /**
   * Switch to a different view
   * @param {string} viewId View ID
   */
  async switchView(viewId) {
    if (this.currentView === viewId) return;
    
    this.currentView = viewId;
    
    // Update navigation
    const navItems = this.container.querySelectorAll('.admin-dashboard__nav-item');
    navItems.forEach((item, index) => {
      const tabs = ['users', 'seats', 'settings', 'data'];
      if (tabs[index] === viewId) {
        item.classList.add('admin-dashboard__nav-item--active');
        item.setAttribute('aria-selected', 'true');
      } else {
        item.classList.remove('admin-dashboard__nav-item--active');
        item.setAttribute('aria-selected', 'false');
      }
    });
    
    // Load view
    await this.loadView(viewId);
  }

  /**
   * Load a view
   * @param {string} viewId View ID
   */
  async loadView(viewId) {
    const container = document.getElementById('admin-content');
    if (!container) return;

    container.innerHTML = '<div class="loading">Loading...</div>';

    try {
      switch (viewId) {
        case 'users':
          await this.renderUserManagement(container);
          break;
        case 'seats':
          await this.renderSeatManagement(container);
          break;
        case 'settings':
          await this.renderSettings(container);
          break;
        case 'data':
          await this.renderDataManagement(container);
          break;
        default:
          container.innerHTML = '<p>View not found</p>';
      }
    } catch (error) {
      console.error('Error loading view:', error);
      container.innerHTML = '<p class="error">Failed to load view. Please try again.</p>';
    }
  }

  /**
   * Render user management view
   * @param {HTMLElement} container Container element
   */
  async renderUserManagement(container) {
    container.innerHTML = '';

    const section = document.createElement('div');
    section.className = 'admin-section';

    const header = document.createElement('div');
    header.className = 'admin-section__header';
    
    const title = document.createElement('h2');
    title.textContent = 'User Management';
    header.appendChild(title);

    section.appendChild(header);

    // Get users
    const result = await adminService.getAllUsers();
    
    if (!result.success) {
      showError(result.error.message);
      return;
    }

    const users = result.data.users;
    
    // Get all seats and reservations
    const seatsResult = await adminService.getAllSeats();
    const seats = seatsResult.success ? seatsResult.data.seats : [];
    
    // Get all reservations from storage
    const allReservations = storageManager.getCollection('reservations');

    // Create table
    const tableContainer = document.createElement('div');
    tableContainer.className = 'table-container';
    
    const table = document.createElement('table');
    table.className = 'table table--users';
    
    // Table header
    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr>
        <th>Username</th>
        <th class="hide-mobile">Display Name</th>
        <th>Role</th>
        <th>Student ID</th>
        <th>Seat</th>
        <th class="hide-mobile">Start Date</th>
        <th>End Date</th>
        <th>Payment</th>
        <th>Status</th>
        <th>Actions</th>
      </tr>
    `;
    table.appendChild(thead);
    
    // Table body
    const tbody = document.createElement('tbody');
    
    users.forEach(user => {
      // Find active reservation for this user
      const activeReservation = allReservations.find(
        res => res.userId === user.id && res.status === 'active'
      );
      
      // Find seat if reservation exists
      const occupiedSeat = activeReservation 
        ? seats.find(s => s.id === activeReservation.seatId)
        : null;
      
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${user.username}</strong></td>
        <td class="hide-mobile">${user.displayName}</td>
        <td><span class="badge badge--${user.role}">${user.role}</span></td>
        <td>${user.studentId || '-'}</td>
        <td>${occupiedSeat ? `<strong class="seat-label">${occupiedSeat.label}</strong>` : '<span class="text-muted">-</span>'}</td>
        <td class="hide-mobile">${activeReservation ? new Date(activeReservation.start).toLocaleDateString() : '-'}</td>
        <td>${activeReservation ? new Date(activeReservation.end).toLocaleDateString() : '-'}</td>
        <td>${user.paymentStatus ? `<span class="badge badge--payment-${user.paymentStatus}">${user.paymentStatus}</span>` : '-'}</td>
        <td><span class="badge badge--${user.active ? 'active' : 'inactive'}">${user.active ? 'Active' : 'Inactive'}</span></td>
        <td class="table__actions">
          <button class="btn btn--icon btn--edit" data-action="edit" data-user-id="${user.id}" title="Edit user" aria-label="Edit ${user.username}">
            ✏️
          </button>
          ${authService.hasRole('owner') && user.role !== 'owner' ? 
            `<button class="btn btn--icon btn--delete" data-action="delete" data-user-id="${user.id}" title="Delete user permanently" aria-label="Delete ${user.username}">
              🗑️
            </button>` 
            : ''}
        </td>
      `;
      
      // Add event listener to edit button
      const editBtn = row.querySelector('[data-action="edit"]');
      editBtn.addEventListener('click', () => this.handleEditUser(user));
      
      // Add event listener to delete button if it exists
      const deleteBtn = row.querySelector('[data-action="delete"]');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', () => this.handleDeleteUser(user));
      }
      
      tbody.appendChild(row);
    });
    
    table.appendChild(tbody);
    tableContainer.appendChild(table);
    section.appendChild(tableContainer);

    container.appendChild(section);
  }

  /**
   * Handle edit user
   * @param {Object} user User object
   */
  handleEditUser(user) {
    // Create edit form
    const form = document.createElement('form');
    form.className = 'admin-form';

    // Role
    const roleGroup = document.createElement('div');
    roleGroup.className = 'form__group';
    roleGroup.innerHTML = `
      <label for="edit-role" class="form__label">Role</label>
      <select id="edit-role" name="role" class="form__input" required>
        <option value="student" ${user.role === 'student' ? 'selected' : ''}>Student</option>
        <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
        <option value="owner" ${user.role === 'owner' ? 'selected' : ''}>Owner</option>
      </select>
    `;
    form.appendChild(roleGroup);

    // Active status
    const activeGroup = document.createElement('div');
    activeGroup.className = 'form__group';
    activeGroup.innerHTML = `
      <label class="form__label">
        <input type="checkbox" name="active" ${user.active ? 'checked' : ''}> Active
      </label>
    `;
    form.appendChild(activeGroup);

    // Error container
    const errorContainer = document.createElement('div');
    errorContainer.className = 'form__errors';
    form.appendChild(errorContainer);

    modal.show(
      `Edit User: ${user.username}`,
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Save',
          className: 'btn btn--primary',
          onClick: async () => {
            await this.handleSaveUser(user.id, form, errorContainer);
          }
        }
      ]
    );
  }

  /**
   * Handle save user
   * @param {string} userId User ID
   * @param {HTMLFormElement} form Form element
   * @param {HTMLElement} errorContainer Error container
   */
  async handleSaveUser(userId, form, errorContainer) {
    clearErrors(errorContainer);

    const formData = new FormData(form);
    const updates = {
      role: formData.get('role'),
      active: formData.has('active')
    };

    const result = await adminService.updateUser(userId, updates);

    if (result.success) {
      modal.hide();
      showToast('User updated successfully', 'success');
      await this.loadView('users');
    } else {
      showError(result.error.message, errorContainer);
    }
  }

  /**
   * Handle delete user
   * @param {Object} user User object
   */
  async handleDeleteUser(user) {
    const confirmed = await modal.showConfirm(
      `Are you sure you want to delete user "${user.displayName}" (${user.username})? This action cannot be undone!`,
      null,
      null,
      {
        title: 'Delete User',
        confirmText: 'Delete',
        confirmClass: 'btn btn--danger'
      }
    );

    if (!confirmed) return;

    try {
      // Delete user from storage
      await storageManager.delete('users', user.id);
      
      // Also delete any reservations for this user
      const reservations = storageManager.findBy('reservations', 'userId', user.id);
      for (const reservation of reservations) {
        await storageManager.delete('reservations', reservation.id);
      }
      
      showToast('User deleted successfully', 'success');
      await this.loadView('users');
    } catch (error) {
      console.error('Delete user error:', error);
      showToast('Failed to delete user', 'error');
    }
  }

  /**
   * Render seat management view
   * @param {HTMLElement} container Container element
   */
  async renderSeatManagement(container) {
    container.innerHTML = '';

    const section = document.createElement('div');
    section.className = 'admin-section';

    const header = document.createElement('div');
    header.className = 'admin-section__header';
    
    const title = document.createElement('h2');
    title.textContent = 'Seat Management';
    header.appendChild(title);

    const addButton = document.createElement('button');
    addButton.className = 'btn btn--primary';
    addButton.textContent = '+ Add Seat';
    addButton.addEventListener('click', () => this.handleAddSeat());
    header.appendChild(addButton);

    section.appendChild(header);

    // Get seats
    const result = await adminService.getAllSeats();
    
    if (!result.success) {
      showError(result.error.message);
      return;
    }

    const seats = result.data.seats;

    // Create table
    const tableContainer = document.createElement('div');
    tableContainer.className = 'table-container';
    
    const table = document.createElement('table');
    table.className = 'table';
    
    // Table header
    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr>
        <th>Label</th>
        <th>Zone</th>
        <th>Position (X, Y)</th>
        <th>Status</th>
        <th>Actions</th>
      </tr>
    `;
    table.appendChild(thead);
    
    // Table body
    const tbody = document.createElement('tbody');
    
    seats.forEach(seat => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${seat.label}</td>
        <td>${seat.zone}</td>
        <td>(${seat.x}, ${seat.y})</td>
        <td><span class="badge badge--${seat.status}">${seat.status}</span></td>
        <td class="table__actions">
          <button class="btn btn--small btn--icon" data-action="edit" data-seat-id="${seat.id}" title="Edit seat">
            <span>✏️</span>
          </button>
        </td>
      `;
      
      const editBtn = row.querySelector('[data-action="edit"]');
      editBtn.addEventListener('click', () => this.handleEditSeat(seat));
      
      tbody.appendChild(row);
    });
    
    table.appendChild(tbody);
    tableContainer.appendChild(table);
    section.appendChild(tableContainer);

    container.appendChild(section);
  }

  /**
   * Handle add seat
   */
  handleAddSeat() {
    // Create simplified form for bulk seat creation
    const form = document.createElement('form');
    form.className = 'admin-form';

    form.innerHTML = `
      <div class="form__group">
        <label for="seat-count" class="form__label">Number of Seats to Create <span class="form__required">*</span></label>
        <input type="number" id="seat-count" name="count" class="form__input" value="10" min="1" max="100" required>
        <small class="form__help">Seats will be automatically named (A1, A2, B1, B2, etc.) and positioned in a grid</small>
      </div>
      
      <div class="form__group">
        <label for="seat-fee" class="form__label">Monthly Fee (₹) <span class="form__required">*</span></label>
        <input type="number" id="seat-fee" name="monthlyFee" class="form__input" value="1500" min="100" max="10000" step="100" required>
        <small class="form__help">Monthly fee for each seat</small>
      </div>
      
      <div class="form__errors" role="alert"></div>
    `;

    modal.show(
      'Add New Seats',
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Create Seats',
          className: 'btn btn--primary',
          onClick: async () => {
            await this.handleCreateSeats(form);
          }
        }
      ]
    );
  }

  /**
   * Handle edit seat
   * @param {Object} seat Seat object
   */
  handleEditSeat(seat) {
    const form = this.createSeatForm(seat);

    modal.show(
      `Edit Seat: ${seat.label}`,
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Save',
          className: 'btn btn--primary',
          onClick: async () => {
            await this.handleSaveSeat(seat.id, form);
          }
        }
      ]
    );
  }

  /**
   * Create seat form (for editing only)
   * @param {Object} seat Seat object
   * @returns {HTMLElement} Form element
   */
  createSeatForm(seat) {
    const form = document.createElement('form');
    form.className = 'admin-form';

    form.innerHTML = `
      <div class="form__group">
        <label class="form__label">Seat Label</label>
        <input type="text" class="form__input" value="${seat.label}" disabled>
        <small class="form__help">Seat label cannot be changed</small>
      </div>
      
      <div class="form__group">
        <label class="form__label">Zone</label>
        <input type="text" class="form__input" value="${seat.zone}" disabled>
        <small class="form__help">All seats are in Quiet Zone</small>
      </div>
      
      <div class="form__group">
        <label for="seat-status" class="form__label">Status</label>
        <select id="seat-status" name="status" class="form__input">
          <option value="available" ${seat.status === 'available' ? 'selected' : ''}>Available</option>
          <option value="maintenance" ${seat.status === 'maintenance' ? 'selected' : ''}>Maintenance</option>
        </select>
        <small class="form__help">Reserved/Occupied status is managed by the system</small>
      </div>
      
      <div class="form__group">
        <label for="seat-fee" class="form__label">Monthly Fee (₹)</label>
        <input type="number" id="seat-fee" name="monthlyFee" class="form__input" 
               value="${seat.monthlyFee || 1500}" min="100" max="10000" step="100" required>
      </div>
      
      <div class="form__errors" role="alert"></div>
    `;

    return form;
  }

  /**
   * Handle create seats (bulk)
   * @param {HTMLFormElement} form Form element
   */
  async handleCreateSeats(form) {
    const errorContainer = form.querySelector('.form__errors');
    clearErrors(errorContainer);

    const formData = new FormData(form);
    const count = parseInt(formData.get('count'));
    const monthlyFee = parseInt(formData.get('monthlyFee'));

    if (!count || count < 1 || count > 100) {
      showError('Please enter a valid number of seats (1-100)', errorContainer);
      return;
    }

    if (!monthlyFee || monthlyFee < 100) {
      showError('Please enter a valid monthly fee (minimum ₹100)', errorContainer);
      return;
    }

    try {
      // Get existing seats to determine starting position
      const existingSeats = storageManager.getCollection('seats');
      const startIndex = existingSeats.length;
      
      // Grid configuration: 10 seats per row
      const seatsPerRow = 10;
      
      // Create seats
      let created = 0;
      for (let i = 0; i < count; i++) {
        const seatIndex = startIndex + i;
        
        // Calculate row (A, B, C, etc.)
        const rowIndex = Math.floor(seatIndex / seatsPerRow);
        const rowLetter = String.fromCharCode(65 + rowIndex); // A=65, B=66, etc.
        
        // Calculate column (1, 2, 3, etc.)
        const colIndex = (seatIndex % seatsPerRow) + 1;
        
        // Calculate grid position
        const x = (seatIndex % seatsPerRow);
        const y = Math.floor(seatIndex / seatsPerRow);
        
        const seatData = {
          label: `${rowLetter}${colIndex}`,
          zone: 'Quiet Zone',
          x: x,
          y: y,
          status: 'available',
          monthlyFee: monthlyFee
        };

        const result = await adminService.createSeat(seatData);
        if (result.success) {
          created++;
        }
      }

      modal.hide();
      showToast(`Successfully created ${created} seat(s)`, 'success');
      await this.loadView('seats');
    } catch (error) {
      console.error('Create seats error:', error);
      showError('Failed to create seats. Please try again.', errorContainer);
    }
  }

  /**
   * Handle save seat
   * @param {string} seatId Seat ID
   * @param {HTMLFormElement} form Form element
   */
  async handleSaveSeat(seatId, form) {
    const errorContainer = form.querySelector('.form__errors');
    clearErrors(errorContainer);

    const formData = new FormData(form);
    const updates = {
      status: formData.get('status'),
      monthlyFee: parseInt(formData.get('monthlyFee'))
    };

    // Validate monthly fee
    if (!updates.monthlyFee || updates.monthlyFee < 100) {
      showError('Monthly fee must be at least ₹100', errorContainer);
      return;
    }

    const result = await adminService.updateSeat(seatId, updates);

    if (result.success) {
      modal.hide();
      showToast('Seat updated successfully', 'success');
      await this.loadView('seats');
    } else {
      showError(result.error.message, errorContainer);
    }
  }

  /**
   * Render settings view
   * @param {HTMLElement} container Container element
   */
  async renderSettings(container) {
    container.innerHTML = '';

    const section = document.createElement('div');
    section.className = 'admin-section';

    const header = document.createElement('div');
    header.className = 'admin-section__header';
    
    const title = document.createElement('h2');
    title.textContent = 'System Settings';
    header.appendChild(title);

    section.appendChild(header);

    // Get settings
    const result = await adminService.getSettings();
    
    if (!result.success) {
      showError(result.error.message);
      return;
    }

    const settings = result.data.settings;

    // Create form
    const form = document.createElement('form');
    form.className = 'admin-form admin-form--settings';

    form.innerHTML = `
      <div class="form__group">
        <label for="grace-period" class="form__label">Grace Period (minutes)</label>
        <input type="number" id="grace-period" name="gracePeriodMinutes" class="form__input" 
               value="${settings.gracePeriodMinutes || 10}" min="1" max="120" required>
        <small class="form__help">Time allowed for check-in after reservation start</small>
      </div>
      
      <div class="form__group">
        <label for="no-show-timeout" class="form__label">No-Show Timeout (minutes)</label>
        <input type="number" id="no-show-timeout" name="noShowTimeoutMinutes" class="form__input" 
               value="${settings.noShowTimeoutMinutes || 15}" min="1" max="120" required>
        <small class="form__help">Time before marking reservation as no-show</small>
      </div>
      
      <div class="form__group">
        <label for="max-months" class="form__label">Maximum Allocation Period (months)</label>
        <input type="number" id="max-months" name="maxAllocationMonths" class="form__input" 
               value="${settings.maxAllocationMonths || 12}" min="1" max="24" step="1" required>
        <small class="form__help">Maximum duration for seat allocation in months</small>
      </div>
      
      <div class="form__group">
        <label for="default-fee" class="form__label">Default Monthly Fee (₹)</label>
        <input type="number" id="default-fee" name="defaultMonthlyFee" class="form__input" 
               value="${settings.defaultMonthlyFee || 1500}" min="100" max="10000" step="100" required>
        <small class="form__help">Default monthly fee for seat allocation</small>
      </div>
      
      <div class="form__group">
        <label for="daily-hours" class="form__label">Daily Usage Hours</label>
        <input type="number" id="daily-hours" name="maxDailyHours" class="form__input" 
               value="${settings.maxDailyHours || 12}" min="1" max="24" step="1" required>
        <small class="form__help">Maximum hours per day a student can use their allocated seat</small>
      </div>
      
      <div class="form__errors" role="alert"></div>
      
      <div class="form__actions">
        <button type="submit" class="btn btn--primary">Save Settings</button>
      </div>
    `;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleSaveSettings(form);
    });

    section.appendChild(form);
    container.appendChild(section);
  }

  /**
   * Handle save settings
   * @param {HTMLFormElement} form Form element
   */
  async handleSaveSettings(form) {
    const errorContainer = form.querySelector('.form__errors');
    clearErrors(errorContainer);

    const formData = new FormData(form);
    const settingsData = {
      gracePeriodMinutes: parseInt(formData.get('gracePeriodMinutes')),
      noShowTimeoutMinutes: parseInt(formData.get('noShowTimeoutMinutes')),
      maxAllocationMonths: parseInt(formData.get('maxAllocationMonths')),
      defaultMonthlyFee: parseInt(formData.get('defaultMonthlyFee')),
      maxDailyHours: parseInt(formData.get('maxDailyHours'))
    };

    // Validate
    const validation = validateSettings(settingsData);
    if (!validation.valid) {
      showError(validation.error, errorContainer);
      return;
    }

    const result = await adminService.updateSettings(settingsData);

    if (result.success) {
      showToast('Settings updated successfully', 'success');
    } else {
      showError(result.error.message, errorContainer);
    }
  }

  /**
   * Render data management view
   * @param {HTMLElement} container Container element
   */
  async renderDataManagement(container) {
    container.innerHTML = '';

    const section = document.createElement('div');
    section.className = 'admin-section';

    const header = document.createElement('div');
    header.className = 'admin-section__header';
    
    const title = document.createElement('h2');
    title.textContent = 'Data Management';
    header.appendChild(title);

    section.appendChild(header);

    // Export section
    const exportCard = document.createElement('div');
    exportCard.className = 'data-card';
    exportCard.innerHTML = `
      <h3 class="data-card__title">Export Database</h3>
      <p class="data-card__description">Download all data as a JSON file for backup or migration.</p>
      <button class="btn btn--primary" id="export-btn">Export Data</button>
    `;
    
    exportCard.querySelector('#export-btn').addEventListener('click', () => this.handleExport());
    section.appendChild(exportCard);

    // Import section
    const importCard = document.createElement('div');
    importCard.className = 'data-card';
    importCard.innerHTML = `
      <h3 class="data-card__title">Import Database</h3>
      <p class="data-card__description">Replace all data with data from a JSON file.</p>
      <p class="data-card__warning">⚠️ Warning: This will replace all existing data!</p>
      <input type="file" id="import-file" accept=".json" style="display: none;">
      <button class="btn btn--secondary" id="import-btn">Import Data</button>
    `;
    
    const fileInput = importCard.querySelector('#import-file');
    const importBtn = importCard.querySelector('#import-btn');
    
    importBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => this.handleImport(e.target.files[0]));
    
    section.appendChild(importCard);

    // Reset section
    const resetCard = document.createElement('div');
    resetCard.className = 'data-card data-card--danger';
    resetCard.innerHTML = `
      <h3 class="data-card__title">Reset Database</h3>
      <p class="data-card__description">Reset all data to default values from database.json.</p>
      <p class="data-card__warning">⚠️ Warning: This action cannot be undone!</p>
      <button class="btn btn--danger" id="reset-btn">Reset to Defaults</button>
    `;
    
    resetCard.querySelector('#reset-btn').addEventListener('click', () => this.handleReset());
    section.appendChild(resetCard);

    container.appendChild(section);
  }

  /**
   * Handle export
   */
  async handleExport() {
    try {
      const result = await adminService.exportDatabase();
      
      if (result.success) {
        showToast(`Database exported as ${result.data.filename}`, 'success');
      } else {
        showToast(result.error.message, 'error');
      }
    } catch (error) {
      console.error('Export error:', error);
      showToast('Failed to export database', 'error');
    }
  }

  /**
   * Handle import
   * @param {File} file JSON file
   */
  async handleImport(file) {
    if (!file) return;

    const confirmed = await modal.showConfirm(
      'Are you sure you want to import this file? All existing data will be replaced!',
      null,
      null,
      {
        title: 'Confirm Import',
        confirmText: 'Import',
        confirmClass: 'btn btn--danger'
      }
    );

    if (!confirmed) return;

    try {
      const result = await adminService.importDatabase(file);
      
      if (result.success) {
        showToast('Database imported successfully. Reloading...', 'success');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        showToast(result.error.message, 'error');
      }
    } catch (error) {
      console.error('Import error:', error);
      showToast('Failed to import database', 'error');
    }
  }

  /**
   * Handle reset
   */
  async handleReset() {
    const confirmed = await modal.showConfirm(
      'Are you sure you want to reset the database to default values? This action cannot be undone!',
      null,
      null,
      {
        title: 'Confirm Reset',
        confirmText: 'Reset',
        confirmClass: 'btn btn--danger'
      }
    );

    if (!confirmed) return;

    try {
      const result = await adminService.resetDatabase();
      
      if (result.success) {
        showToast('Database reset successfully. Reloading...', 'success');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        showToast(result.error.message, 'error');
      }
    } catch (error) {
      console.error('Reset error:', error);
      showToast('Failed to reset database', 'error');
    }
  }

  /**
   * Handle logout
   */
  handleLogout() {
    authService.logout();
    showToast('Logged out successfully', 'success');
    
    const event = new CustomEvent('userLoggedOut');
    window.dispatchEvent(event);
  }

  /**
   * Destroy the controller and clean up
   */
  destroy() {
    if (this.container) {
      this.container.innerHTML = '';
    }
  }
}

export default AdminDashboardController;
