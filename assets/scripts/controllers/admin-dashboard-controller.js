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
    this.currentView = 'pending'; // Default view: pending reservations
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
      { id: 'pending', label: 'Pending', icon: '⏳' },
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
      const tabs = ['pending', 'users', 'seats', 'settings', 'data'];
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
        case 'pending':
          await this.renderPendingReservations(container);
          break;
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
   * Render pending reservations view
   * @param {HTMLElement} container Container element
   */
  async renderPendingReservations(container) {
    container.innerHTML = '';

    const section = document.createElement('div');
    section.className = 'admin-section';

    const header = document.createElement('div');
    header.className = 'admin-section__header';
    
    const title = document.createElement('h2');
    title.textContent = 'All Reservations';
    header.appendChild(title);

    const headerActions = document.createElement('div');
    headerActions.style.display = 'flex';
    headerActions.style.gap = 'var(--spacing-sm)';
    
    const bulkButton = document.createElement('button');
    bulkButton.className = 'btn btn--secondary btn--small';
    bulkButton.innerHTML = '⚙️ Bulk Actions';
    bulkButton.addEventListener('click', () => this.handleBulkReservationActions());
    headerActions.appendChild(bulkButton);
    
    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'btn btn--secondary btn--small';
    refreshBtn.innerHTML = '🔄 Refresh';
    refreshBtn.addEventListener('click', () => this.loadView('pending'));
    headerActions.appendChild(refreshBtn);
    
    header.appendChild(headerActions);
    section.appendChild(header);

    // Get pending reservations
    const result = await adminService.getPendingReservations();
    
    if (!result.success) {
      showError(result.error.message);
      return;
    }

    const allReservations = result.data.reservations;

    if (allReservations.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `
        <div class="empty-state__icon">✅</div>
        <div class="empty-state__text">No reservations found</div>
      `;
      section.appendChild(empty);
      container.appendChild(section);
      return;
    }

    // Get global monthly fee
    const settingsResult = await adminService.getSettings();
    const monthlyFee = settingsResult.success ? settingsResult.data.settings.defaultMonthlyFee : 600;

    // Add filter and search controls
    const controls = document.createElement('div');
    controls.className = 'reservation-controls';
    controls.style.cssText = 'display: flex; gap: var(--spacing-md); margin-bottom: var(--spacing-lg); flex-wrap: wrap; align-items: center;';
    
    // Search input
    const searchGroup = document.createElement('div');
    searchGroup.style.flex = '1';
    searchGroup.style.minWidth = '200px';
    searchGroup.innerHTML = `
      <input type="text" id="reservation-search" class="form__input" placeholder="🔍 Search by student name, seat, or ID..." style="margin: 0;">
    `;
    controls.appendChild(searchGroup);
    
    // Status filter
    const statusGroup = document.createElement('div');
    statusGroup.innerHTML = `
      <select id="reservation-status-filter" class="form__input" style="margin: 0;">
        <option value="">All Statuses</option>
        <option value="pending-unapproved">Pending Approval</option>
        <option value="pending-approved">Assigned (Awaiting Check-in)</option>
        <option value="active">Active</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
        <option value="no-show">No Show</option>
      </select>
    `;
    controls.appendChild(statusGroup);
    
    // Date range filter
    const dateGroup = document.createElement('div');
    dateGroup.innerHTML = `
      <select id="date-range-filter" class="form__input" style="margin: 0;">
        <option value="">All Dates</option>
        <option value="today">Starting Today</option>
        <option value="week">This Week</option>
        <option value="month">This Month</option>
        <option value="past">Past Reservations</option>
      </select>
    `;
    controls.appendChild(dateGroup);
    
    // Sort options
    const sortGroup = document.createElement('div');
    sortGroup.innerHTML = `
      <select id="sort-reservations" class="form__input" style="margin: 0;">
        <option value="date-desc">Newest First</option>
        <option value="date-asc">Oldest First</option>
        <option value="student-asc">Student (A-Z)</option>
        <option value="seat-asc">Seat (A-Z)</option>
        <option value="status-asc">Status</option>
      </select>
    `;
    controls.appendChild(sortGroup);
    
    section.appendChild(controls);

    // Stats summary
    const stats = document.createElement('div');
    stats.className = 'reservation-stats';
    stats.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--spacing-md); margin-bottom: var(--spacing-lg);';
    
    const pendingCount = allReservations.filter(r => r.status === 'pending' && !r.approvedBy).length;
    const assignedCount = allReservations.filter(r => r.status === 'pending' && r.approvedBy).length;
    const activeCount = allReservations.filter(r => r.status === 'active').length;
    const completedCount = allReservations.filter(r => r.status === 'completed').length;
    const cancelledCount = allReservations.filter(r => r.status === 'cancelled' || r.status === 'no-show').length;
    
    stats.innerHTML = `
      <div style="padding: var(--spacing-md); background: #fff3e0; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #f57c00;">${pendingCount}</div>
        <div style="font-size: var(--font-size-sm); color: #f57c00;">Pending</div>
      </div>
      <div style="padding: var(--spacing-md); background: #e8f5e9; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #2e7d32;">${assignedCount}</div>
        <div style="font-size: var(--font-size-sm); color: #2e7d32;">Assigned</div>
      </div>
      <div style="padding: var(--spacing-md); background: #e3f2fd; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #1976d2;">${activeCount}</div>
        <div style="font-size: var(--font-size-sm); color: #1976d2;">Active</div>
      </div>
      <div style="padding: var(--spacing-md); background: #f3e5f5; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #7b1fa2;">${completedCount}</div>
        <div style="font-size: var(--font-size-sm); color: #7b1fa2;">Completed</div>
      </div>
      <div style="padding: var(--spacing-md); background: #ffebee; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #c62828;">${cancelledCount}</div>
        <div style="font-size: var(--font-size-sm); color: #c62828;">Cancelled</div>
      </div>
    `;
    section.appendChild(stats);

    // Create table
    const tableContainer = document.createElement('div');
    tableContainer.className = 'table-container';
    
    const table = document.createElement('table');
    table.className = 'table';
    table.id = 'reservations-table';
    
    // Table header with select all
    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr>
        <th style="width: 40px;"><input type="checkbox" id="select-all-reservations" title="Select all"></th>
        <th>Student</th>
        <th>Seat</th>
        <th>Start Date</th>
        <th>End Date</th>
        <th>Duration</th>
        <th>Total Fee</th>
        <th>Status</th>
        <th>Actions</th>
      </tr>
    `;
    table.appendChild(thead);
    
    // Table body
    const tbody = document.createElement('tbody');
    tbody.id = 'reservations-tbody';
    
    // Store reservations for filtering
    this.allReservations = allReservations;
    this.monthlyFee = monthlyFee;
    this.renderReservationRows(tbody, allReservations, monthlyFee);
    
    table.appendChild(tbody);
    tableContainer.appendChild(table);
    section.appendChild(tableContainer);
    container.appendChild(section);
    
    // Setup filters
    this.setupReservationFilters();
  }

  /**
   * Render reservation table rows
   * @param {HTMLElement} tbody Table body element
   * @param {Array} reservations Array of reservation objects
   * @param {number} monthlyFee Monthly fee
   */
  renderReservationRows(tbody, reservations, monthlyFee) {
    tbody.innerHTML = '';
    
    reservations.forEach(reservation => {
      const user = reservation.user;
      const seat = reservation.seat;
      
      // Skip if user or seat is missing
      if (!user || !seat) {
        console.warn('Skipping reservation with missing data:', reservation.id);
        return;
      }
      
      // Calculate duration in months
      const startDate = new Date(reservation.start);
      const endDate = new Date(reservation.end);
      const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
      const durationMonths = Math.ceil(durationDays / 30);
      const totalFee = monthlyFee * durationMonths;
      
      // Determine status display
      const isApproved = reservation.status === 'pending' && reservation.approvedBy;
      const statusBadge = isApproved ? 'assigned' : reservation.status;
      const statusText = isApproved ? '✓ Assigned' : reservation.status.charAt(0).toUpperCase() + reservation.status.slice(1);
      
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><input type="checkbox" class="reservation-checkbox" data-reservation-id="${reservation.id}" data-status="${reservation.status}" data-approved="${!!reservation.approvedBy}"></td>
        <td><strong>${user.displayName}</strong><br><small class="text-muted">${user.studentId || 'No ID'}</small></td>
        <td><strong class="seat-label">${seat.label}</strong></td>
        <td>${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
        <td>${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
        <td>${durationMonths} month${durationMonths > 1 ? 's' : ''}</td>
        <td><strong>₹${totalFee}</strong></td>
        <td><span class="badge badge--${statusBadge}">${statusText}</span></td>
        <td class="table__actions">
          ${reservation.status === 'pending' && !reservation.approvedBy ? `
            <button class="btn btn--small btn--icon" data-action="approve" title="Approve reservation" aria-label="Approve ${user.displayName}">✓</button>
            <button class="btn btn--small btn--icon" data-action="reject" title="Reject reservation" aria-label="Reject ${user.displayName}">✕</button>
            <button class="btn btn--small btn--icon" data-action="view" title="View details" aria-label="View ${user.displayName}">👁️</button>
          ` : reservation.status === 'pending' && reservation.approvedBy ? `
            <span class="text-muted">Awaiting check-in</span>
          ` : reservation.status === 'active' ? `
            <button class="btn btn--small btn--icon" data-action="view" title="View details">👁️</button>
          ` : reservation.status === 'completed' ? `
            <button class="btn btn--small btn--icon" data-action="view" title="View details">👁️</button>
          ` : `
            <span class="text-muted">—</span>
          `}
        </td>
      `;
      
      // Add event listeners
      if (reservation.status === 'pending' && !reservation.approvedBy) {
        const approveBtn = row.querySelector('[data-action="approve"]');
        const rejectBtn = row.querySelector('[data-action="reject"]');
        const viewBtn = row.querySelector('[data-action="view"]');
        
        if (approveBtn) {
          approveBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.handleApproveReservation(reservation);
          });
        }
        
        if (rejectBtn) {
          rejectBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.handleRejectReservation(reservation);
          });
        }
        
        if (viewBtn) {
          viewBtn.addEventListener('click', () => this.handleViewReservation(reservation, monthlyFee));
        }
      } else {
        const viewBtn = row.querySelector('[data-action="view"]');
        if (viewBtn) {
          viewBtn.addEventListener('click', () => this.handleViewReservation(reservation, monthlyFee));
        }
      }
      
      tbody.appendChild(row);
    });
  }

  /**
   * Setup reservation filters and search
   */
  setupReservationFilters() {
    const searchInput = document.getElementById('reservation-search');
    const statusFilter = document.getElementById('reservation-status-filter');
    const dateFilter = document.getElementById('date-range-filter');
    const sortSelect = document.getElementById('sort-reservations');
    const selectAllCheckbox = document.getElementById('select-all-reservations');
    
    const applyFilters = () => {
      let filtered = [...this.allReservations];
      
      // Search filter
      const searchTerm = searchInput.value.toLowerCase();
      if (searchTerm) {
        filtered = filtered.filter(res => 
          res.user.displayName.toLowerCase().includes(searchTerm) ||
          res.user.studentId?.toLowerCase().includes(searchTerm) ||
          res.seat.label.toLowerCase().includes(searchTerm)
        );
      }
      
      // Status filter
      const statusValue = statusFilter.value;
      if (statusValue) {
        if (statusValue === 'pending-unapproved') {
          filtered = filtered.filter(res => res.status === 'pending' && !res.approvedBy);
        } else if (statusValue === 'pending-approved') {
          filtered = filtered.filter(res => res.status === 'pending' && res.approvedBy);
        } else {
          filtered = filtered.filter(res => res.status === statusValue);
        }
      }
      
      // Date filter
      const dateValue = dateFilter.value;
      const now = new Date();
      if (dateValue) {
        filtered = filtered.filter(res => {
          const startDate = new Date(res.start);
          switch(dateValue) {
            case 'today':
              return startDate.toDateString() === now.toDateString();
            case 'week':
              const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
              return startDate >= now && startDate <= weekFromNow;
            case 'month':
              return startDate.getMonth() === now.getMonth() && startDate.getFullYear() === now.getFullYear();
            case 'past':
              return startDate < now;
            default:
              return true;
          }
        });
      }
      
      // Sort
      const sortValue = sortSelect.value;
      switch(sortValue) {
        case 'date-asc':
          filtered.sort((a, b) => new Date(a.start) - new Date(b.start));
          break;
        case 'date-desc':
          filtered.sort((a, b) => new Date(b.start) - new Date(a.start));
          break;
        case 'student-asc':
          filtered.sort((a, b) => a.user.displayName.localeCompare(b.user.displayName));
          break;
        case 'seat-asc':
          filtered.sort((a, b) => a.seat.label.localeCompare(b.seat.label));
          break;
        case 'status-asc':
          filtered.sort((a, b) => a.status.localeCompare(b.status));
          break;
      }
      
      const tbody = document.getElementById('reservations-tbody');
      this.renderReservationRows(tbody, filtered, this.monthlyFee);
    };
    
    searchInput.addEventListener('input', applyFilters);
    statusFilter.addEventListener('change', applyFilters);
    dateFilter.addEventListener('change', applyFilters);
    sortSelect.addEventListener('change', applyFilters);
    
    // Select all functionality
    if (selectAllCheckbox) {
      selectAllCheckbox.addEventListener('change', (e) => {
        const checkboxes = document.querySelectorAll('.reservation-checkbox');
        checkboxes.forEach(cb => cb.checked = e.target.checked);
      });
    }
  }

  /**
   * Render assigned reservations (approved, awaiting check-in)
   * @param {HTMLElement} container Container element
   * @param {number} monthlyFee Monthly fee from settings
   */
  async renderAssignedReservations(container, monthlyFee) {
    // Get assigned reservations
    const result = await adminService.getAssignedReservations();
    
    if (!result.success || result.data.reservations.length === 0) {
      return; // Don't show section if no assigned reservations
    }

    const assignedReservations = result.data.reservations;

    // Create separator
    const separator = document.createElement('div');
    separator.className = 'section-separator';
    container.appendChild(separator);

    const section = document.createElement('div');
    section.className = 'admin-section assigned-section';

    const header = document.createElement('div');
    header.className = 'admin-section__header';
    
    const titleContainer = document.createElement('div');
    titleContainer.className = 'section-title-container';
    
    const title = document.createElement('h2');
    title.innerHTML = `✓ Assigned Seats <span class="count-badge count-badge--success">${assignedReservations.length}</span>`;
    titleContainer.appendChild(title);
    
    const subtitle = document.createElement('p');
    subtitle.className = 'section-subtitle';
    subtitle.textContent = 'Approved reservations awaiting student check-in';
    titleContainer.appendChild(subtitle);
    
    header.appendChild(titleContainer);
    section.appendChild(header);

    // Create table
    const tableContainer = document.createElement('div');
    tableContainer.className = 'assigned-table-container';
    
    const table = document.createElement('table');
    table.className = 'assigned-table';
    
    assignedReservations.forEach(reservation => {
      const user = reservation.user;
      const seat = reservation.seat;
      
      // Calculate duration in months
      const startDate = new Date(reservation.start);
      const endDate = new Date(reservation.end);
      const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
      const durationMonths = Math.ceil(durationDays / 30);
      const totalFee = monthlyFee * durationMonths;
      const approvedDate = new Date(reservation.approvedAt);
      
      const card = document.createElement('div');
      card.className = 'assigned-request-card';
      card.innerHTML = `
        <div class="assigned-request-card__header">
          <div class="assigned-request-card__student">
            <div class="student-avatar">${user.displayName.charAt(0).toUpperCase()}</div>
            <div class="student-info">
              <div class="student-name">${user.displayName}</div>
              <div class="student-id">${user.studentId || 'No ID'}</div>
            </div>
          </div>
          <span class="badge badge--assigned">✓ Assigned</span>
        </div>
        
        <div class="assigned-request-card__body">
          <div class="approval-banner">
            <span class="approval-banner__icon">✓</span>
            <div class="approval-banner__text">
              <strong>Approved & Assigned</strong>
              <span>on ${approvedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
          </div>
          
          <div class="request-detail">
            <span class="request-detail__icon">💺</span>
            <div class="request-detail__content">
              <div class="request-detail__label">Assigned Seat</div>
              <div class="request-detail__value"><strong>${seat.label}</strong> - ${seat.zone}</div>
            </div>
          </div>
          
          <div class="request-detail-row">
            <div class="request-detail">
              <span class="request-detail__icon">📅</span>
              <div class="request-detail__content">
                <div class="request-detail__label">Start Date</div>
                <div class="request-detail__value">${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
              </div>
            </div>
            
            <div class="request-detail">
              <span class="request-detail__icon">⏱️</span>
              <div class="request-detail__content">
                <div class="request-detail__label">Duration</div>
                <div class="request-detail__value">${durationMonths} month${durationMonths > 1 ? 's' : ''}</div>
              </div>
            </div>
          </div>
          
          <div class="waiting-notice">
            <span class="waiting-icon">⏳</span>
            <span>Waiting for student to check in...</span>
          </div>
        </div>
      `;
      
      cardsGrid.appendChild(card);
    });
    
    section.appendChild(cardsGrid);
    container.appendChild(section);
  }

  /**
   * Handle bulk reservation actions
   */
  async handleBulkReservationActions() {
    const selectedCheckboxes = document.querySelectorAll('.reservation-checkbox:checked');
    const selectedReservations = Array.from(selectedCheckboxes).map(cb => ({
      id: cb.dataset.reservationId,
      status: cb.dataset.status,
      approved: cb.dataset.approved === 'true'
    }));
    
    if (selectedReservations.length === 0) {
      showToast('Please select at least one reservation', 'error');
      return;
    }
    
    const form = document.createElement('div');
    form.className = 'admin-form';
    form.innerHTML = `
      <p><strong>${selectedReservations.length} reservation(s) selected</strong></p>
      
      <div class="form__group">
        <label class="form__label">Bulk Action</label>
        <select id="bulk-reservation-action" class="form__input">
          <option value="">-- Select Action --</option>
          <option value="approve-all">Approve All Pending</option>
          <option value="reject-all">Reject All Pending</option>
          <option value="export">Export to CSV</option>
        </select>
      </div>
      
      <div class="form__errors" role="alert"></div>
    `;
    
    modal.show(
      'Bulk Reservation Actions',
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Apply',
          className: 'btn btn--primary',
          onClick: async () => {
            const action = form.querySelector('#bulk-reservation-action').value;
            const errorContainer = form.querySelector('.form__errors');
            clearErrors(errorContainer);
            
            if (!action) {
              showError('Please select an action', errorContainer);
              return;
            }
            
            try {
              switch(action) {
                case 'approve-all':
                  await this.bulkApproveReservations(selectedReservations);
                  break;
                case 'reject-all':
                  await this.bulkRejectReservations(selectedReservations);
                  break;
                case 'export':
                  this.exportReservationsToCSV(selectedReservations);
                  break;
              }
              
              modal.hide();
              if (action !== 'export') {
                showToast('Bulk action completed successfully', 'success');
                await this.loadView('pending');
              }
            } catch (error) {
              console.error('Bulk action error:', error);
              showError('Failed to complete bulk action', errorContainer);
            }
          }
        }
      ]
    );
  }

  /**
   * Bulk approve reservations
   * @param {Array} reservations Array of reservation objects
   */
  async bulkApproveReservations(reservations) {
    const pendingReservations = reservations.filter(r => r.status === 'pending' && r.approved === false);
    
    if (pendingReservations.length === 0) {
      showToast('No pending reservations to approve', 'error');
      return;
    }
    
    for (const res of pendingReservations) {
      await adminService.approveReservation(res.id, true);
    }
  }

  /**
   * Bulk reject reservations
   * @param {Array} reservations Array of reservation objects
   */
  async bulkRejectReservations(reservations) {
    const pendingReservations = reservations.filter(r => r.status === 'pending' && r.approved === false);
    
    if (pendingReservations.length === 0) {
      showToast('No pending reservations to reject', 'error');
      return;
    }
    
    const confirmed = await modal.showConfirm(
      `Are you sure you want to reject ${pendingReservations.length} reservation(s)?`,
      null,
      null,
      {
        title: 'Reject Multiple Reservations',
        confirmText: 'Reject All',
        confirmClass: 'btn btn--danger'
      }
    );

    if (!confirmed) return;
    
    for (const res of pendingReservations) {
      await adminService.rejectReservation(res.id, 'Bulk rejection');
    }
  }

  /**
   * Export reservations to CSV
   * @param {Array} reservations Array of reservation objects
   */
  exportReservationsToCSV(reservations) {
    const headers = ['Student Name', 'Student ID', 'Seat', 'Start Date', 'End Date', 'Duration', 'Fee', 'Status'];
    const rows = reservations.map(res => {
      const reservation = this.allReservations.find(r => r.id === res.id);
      if (!reservation) return null;
      
      const startDate = new Date(reservation.start);
      const endDate = new Date(reservation.end);
      const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
      const durationMonths = Math.ceil(durationDays / 30);
      const totalFee = this.monthlyFee * durationMonths;
      
      return [
        reservation.user.displayName,
        reservation.user.studentId || 'N/A',
        reservation.seat.label,
        startDate.toLocaleDateString(),
        endDate.toLocaleDateString(),
        `${durationMonths} months`,
        `₹${totalFee}`,
        reservation.status
      ];
    }).filter(row => row !== null);
    
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reservations-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Reservations exported successfully', 'success');
  }

  /**
   * Handle view reservation details
   * @param {Object} reservation Reservation object
   * @param {number} monthlyFee Monthly fee
   */
  handleViewReservation(reservation, monthlyFee) {
    const startDate = new Date(reservation.start);
    const endDate = new Date(reservation.end);
    const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const durationMonths = Math.ceil(durationDays / 30);
    const totalFee = monthlyFee * durationMonths;
    
    const details = document.createElement('div');
    details.className = 'reservation-details';
    details.style.cssText = 'display: grid; gap: var(--spacing-md);';
    
    details.innerHTML = `
      <div style="display: grid; grid-template-columns: 120px 1fr; gap: var(--spacing-sm); padding: var(--spacing-sm); background: var(--color-background); border-radius: var(--border-radius-md);">
        <strong>Student:</strong>
        <span>${reservation.user.displayName}</span>
        <strong>Student ID:</strong>
        <span>${reservation.user.studentId || 'N/A'}</span>
        <strong>Department:</strong>
        <span>${reservation.user.department || 'N/A'}</span>
      </div>
      
      <div style="display: grid; grid-template-columns: 120px 1fr; gap: var(--spacing-sm); padding: var(--spacing-sm); background: var(--color-background); border-radius: var(--border-radius-md);">
        <strong>Seat:</strong>
        <span>${reservation.seat.label} (${reservation.seat.zone})</span>
        <strong>Start Date:</strong>
        <span>${startDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        <strong>End Date:</strong>
        <span>${endDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        <strong>Duration:</strong>
        <span>${durationMonths} month${durationMonths > 1 ? 's' : ''} (${durationDays} days)</span>
      </div>
      
      <div style="display: grid; grid-template-columns: 120px 1fr; gap: var(--spacing-sm); padding: var(--spacing-sm); background: var(--color-background); border-radius: var(--border-radius-md);">
        <strong>Monthly Fee:</strong>
        <span>₹${monthlyFee}</span>
        <strong>Total Fee:</strong>
        <span style="font-size: var(--font-size-lg); font-weight: bold; color: var(--color-primary);">₹${totalFee}</span>
        <strong>Status:</strong>
        <span><span class="badge badge--${reservation.status}">${reservation.status}</span></span>
        ${reservation.approvedBy ? `
          <strong>Approved:</strong>
          <span>✓ Yes (${new Date(reservation.approvedAt).toLocaleDateString()})</span>
        ` : ''}
        ${reservation.paymentVerified ? `
          <strong>Payment:</strong>
          <span>✓ Verified</span>
        ` : ''}
      </div>
      
      <div style="padding: var(--spacing-sm); background: #e3f2fd; border-radius: var(--border-radius-md); font-size: var(--font-size-sm);">
        <strong>Reservation ID:</strong> ${reservation.id}<br>
        <strong>Created:</strong> ${new Date(reservation.createdAt).toLocaleString()}
      </div>
    `;
    
    modal.show(
      'Reservation Details',
      details,
      [
        {
          text: 'Close',
          className: 'btn btn--primary',
          onClick: () => modal.hide()
        }
      ]
    );
  }

  /**
   * Handle approve reservation
   * @param {Object} reservation Reservation object with user and seat data
   */
  async handleApproveReservation(reservation) {
    console.log('Approving reservation:', reservation);
    
    const confirmed = await modal.showConfirm(
      `Approve reservation for ${reservation.user.displayName}?\n\nSeat: ${reservation.seat.label}\nThis will assign the seat and mark payment as verified.`,
      null,
      null,
      {
        title: 'Approve Reservation',
        confirmText: 'Approve',
        confirmClass: 'btn btn--success'
      }
    );

    if (!confirmed) {
      console.log('Approval cancelled by user');
      return;
    }

    try {
      console.log('Calling adminService.approveReservation with ID:', reservation.id);
      const result = await adminService.approveReservation(reservation.id, true);
      console.log('Approve result:', result);

      if (result.success) {
        showToast('Reservation approved successfully!', 'success');
        await this.loadView('pending');
      } else {
        console.error('Approval failed:', result.error);
        showToast(result.error.message, 'error');
      }
    } catch (error) {
      console.error('Approve reservation error:', error);
      showToast('Failed to approve reservation: ' + error.message, 'error');
    }
  }

  /**
   * Handle reject reservation
   * @param {Object} reservation Reservation object with user and seat data
   */
  async handleRejectReservation(reservation) {
    // Create rejection form
    const form = document.createElement('form');
    form.className = 'admin-form';

    const formGroup = document.createElement('div');
    formGroup.className = 'form__group';

    const label = document.createElement('label');
    label.htmlFor = 'rejection-reason';
    label.className = 'form__label';
    label.textContent = 'Rejection Reason (Optional)';

    const textarea = document.createElement('textarea');
    textarea.id = 'rejection-reason';
    textarea.name = 'reason';
    textarea.className = 'form__input';
    textarea.placeholder = 'e.g., Payment not verified, Seat unavailable, etc.';
    textarea.rows = 3;

    formGroup.appendChild(label);
    formGroup.appendChild(textarea);
    form.appendChild(formGroup);

    const errorContainer = document.createElement('div');
    errorContainer.className = 'form__errors';
    form.appendChild(errorContainer);

    modal.show(
      `Reject Reservation - ${reservation.user.displayName}`,
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Reject',
          className: 'btn btn--danger',
          onClick: async () => {
            const reason = textarea.value.trim();
            
            try {
              const result = await adminService.rejectReservation(reservation.id, reason);

              if (result.success) {
                modal.hide();
                showToast('Reservation rejected', 'success');
                await this.loadView('pending');
              } else {
                showError(result.error.message, errorContainer);
              }
            } catch (error) {
              console.error('Reject reservation error:', error);
              showError('Failed to reject reservation', errorContainer);
            }
          }
        }
      ]
    );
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
        <td>${occupiedSeat ? `<strong class="seat-label">${occupiedSeat.label}</strong>${occupiedSeat.customName ? `<br><small class="text-muted">"${occupiedSeat.customName}"</small>` : ''}` : '<span class="text-muted">-</span>'}</td>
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

    const headerActions = document.createElement('div');
    headerActions.className = 'admin-section__actions';
    headerActions.style.display = 'flex';
    headerActions.style.gap = 'var(--spacing-sm)';
    
    // View toggle button
    if (!this.seatViewMode) this.seatViewMode = 'table';
    const viewToggle = document.createElement('button');
    viewToggle.className = 'btn btn--secondary';
    viewToggle.innerHTML = this.seatViewMode === 'grid' ? '📋 Table View' : '🎯 Grid View';
    viewToggle.addEventListener('click', () => {
      this.seatViewMode = this.seatViewMode === 'grid' ? 'table' : 'grid';
      this.loadView('seats');
    });
    headerActions.appendChild(viewToggle);
    
    const addButton = document.createElement('button');
    addButton.className = 'btn btn--primary';
    addButton.textContent = '+ Add Seats';
    addButton.addEventListener('click', () => this.handleAddSeat());
    headerActions.appendChild(addButton);
    
    const bulkButton = document.createElement('button');
    bulkButton.className = 'btn btn--secondary';
    bulkButton.textContent = '⚙️ Bulk Actions';
    bulkButton.addEventListener('click', () => this.handleBulkSeatActions());
    headerActions.appendChild(bulkButton);
    
    header.appendChild(headerActions);
    section.appendChild(header);

    // Get seats
    const result = await adminService.getAllSeats();
    
    if (!result.success) {
      showError(result.error.message);
      return;
    }

    const seats = result.data.seats;

    // Add filter and search controls
    const controls = document.createElement('div');
    controls.className = 'seat-controls';
    controls.style.cssText = 'display: flex; gap: var(--spacing-md); margin-bottom: var(--spacing-lg); flex-wrap: wrap; align-items: center;';
    
    // Search input
    const searchGroup = document.createElement('div');
    searchGroup.style.flex = '1';
    searchGroup.style.minWidth = '200px';
    searchGroup.innerHTML = `
      <input type="text" id="seat-search" class="form__input" placeholder="🔍 Search by label or zone..." style="margin: 0;">
    `;
    controls.appendChild(searchGroup);
    
    // Status filter
    const statusGroup = document.createElement('div');
    statusGroup.innerHTML = `
      <select id="status-filter" class="form__input" style="margin: 0;">
        <option value="">All Statuses</option>
        <option value="available">Available</option>
        <option value="reserved">Reserved</option>
        <option value="occupied">Occupied</option>
        <option value="maintenance">Maintenance</option>
      </select>
    `;
    controls.appendChild(statusGroup);
    
    // Zone filter
    const zoneGroup = document.createElement('div');
    const zones = [...new Set(seats.map(s => s.zone))];
    zoneGroup.innerHTML = `
      <select id="zone-filter" class="form__input" style="margin: 0;">
        <option value="">All Zones</option>
        ${zones.map(zone => `<option value="${zone}">${zone}</option>`).join('')}
      </select>
    `;
    controls.appendChild(zoneGroup);
    
    // Sort options
    const sortGroup = document.createElement('div');
    sortGroup.innerHTML = `
      <select id="sort-seats" class="form__input" style="margin: 0;">
        <option value="label-asc">Label (A-Z)</option>
        <option value="label-desc">Label (Z-A)</option>
        <option value="status-asc">Status (A-Z)</option>
        <option value="zone-asc">Zone (A-Z)</option>
      </select>
    `;
    controls.appendChild(sortGroup);
    
    section.appendChild(controls);

    // Stats summary
    const stats = document.createElement('div');
    stats.className = 'seat-stats';
    stats.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: var(--spacing-md); margin-bottom: var(--spacing-lg);';
    
    const availableCount = seats.filter(s => s.status === 'available').length;
    const reservedCount = seats.filter(s => s.status === 'reserved').length;
    const occupiedCount = seats.filter(s => s.status === 'occupied').length;
    const maintenanceCount = seats.filter(s => s.status === 'maintenance').length;
    
    stats.innerHTML = `
      <div style="padding: var(--spacing-md); background: #e8f5e9; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #2e7d32;">${availableCount}</div>
        <div style="font-size: var(--font-size-sm); color: #2e7d32;">Available</div>
      </div>
      <div style="padding: var(--spacing-md); background: #fff3e0; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #f57c00;">${reservedCount}</div>
        <div style="font-size: var(--font-size-sm); color: #f57c00;">Reserved</div>
      </div>
      <div style="padding: var(--spacing-md); background: #e3f2fd; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #1976d2;">${occupiedCount}</div>
        <div style="font-size: var(--font-size-sm); color: #1976d2;">Occupied</div>
      </div>
      <div style="padding: var(--spacing-md); background: #ffebee; border-radius: var(--border-radius-md); text-align: center;">
        <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #c62828;">${maintenanceCount}</div>
        <div style="font-size: var(--font-size-sm); color: #c62828;">Maintenance</div>
      </div>
    `;
    section.appendChild(stats);

    // Render based on view mode
    if (this.seatViewMode === 'grid') {
      // Render visual grid
      this.renderSeatGrid(section, seats);
      container.appendChild(section);
      return;
    }

    // Create table
    const tableContainer = document.createElement('div');
    tableContainer.className = 'table-container';
    
    const table = document.createElement('table');
    table.className = 'table';
    table.id = 'seats-table';
    
    // Table header with select all checkbox
    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr>
        <th style="width: 40px;"><input type="checkbox" id="select-all-seats" title="Select all"></th>
        <th>Label</th>
        <th>Zone</th>
        <th>Position</th>
        <th>Status</th>
        <th>Occupied By</th>
        <th>Actions</th>
      </tr>
    `;
    table.appendChild(thead);
    
    // Table body
    const tbody = document.createElement('tbody');
    tbody.id = 'seats-tbody';
    
    // Store original seats for filtering
    this.allSeats = seats;
    this.renderSeatRows(tbody, seats);
    
    table.appendChild(tbody);
    tableContainer.appendChild(table);
    section.appendChild(tableContainer);

    container.appendChild(section);
    
    // Add event listeners for filters
    this.setupSeatFilters();
  }

  /**
   * Render visual seat grid
   * @param {HTMLElement} section Section element
   * @param {Array} seats Array of seat objects
   */
  renderSeatGrid(section, seats) {
    // Create legend
    const legend = document.createElement('div');
    legend.style.cssText = 'display: flex; gap: var(--spacing-lg); padding: var(--spacing-md); background: var(--color-surface); border-radius: var(--border-radius-md); margin-bottom: var(--spacing-lg); flex-wrap: wrap; justify-content: center;';
    
    const statuses = [
      { icon: '💺', label: 'Available', color: '#e8f5e9', textColor: '#2e7d32' },
      { icon: '🔒', label: 'Reserved', color: '#fff3e0', textColor: '#f57c00' },
      { icon: '👤', label: 'Occupied', color: '#e3f2fd', textColor: '#1976d2' },
      { icon: '🔧', label: 'Maintenance', color: '#ffebee', textColor: '#c62828' }
    ];
    
    statuses.forEach(({ icon, label, color, textColor }) => {
      const item = document.createElement('div');
      item.style.cssText = 'display: flex; align-items: center; gap: 8px;';
      item.innerHTML = `
        <div style="width: 32px; height: 32px; background: ${color}; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 18px;">${icon}</div>
        <span style="font-size: var(--font-size-sm); color: ${textColor}; font-weight: 600;">${label}</span>
      `;
      legend.appendChild(item);
    });
    
    section.appendChild(legend);
    
    // Create grid container
    const gridContainer = document.createElement('div');
    gridContainer.style.cssText = 'background: var(--color-background); padding: var(--spacing-lg); border-radius: var(--border-radius-lg); overflow-x: auto;';
    
    // Calculate grid dimensions
    const maxX = Math.max(...seats.map(s => s.x));
    const maxY = Math.max(...seats.map(s => s.y));
    const columns = maxX + 1;
    
    // Create grid
    const grid = document.createElement('div');
    grid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(${columns}, minmax(80px, 1fr));
      gap: 12px;
      max-width: 100%;
    `;
    
    // Render seats in grid
    for (let y = 0; y <= maxY; y++) {
      for (let x = 0; x <= maxX; x++) {
        const seat = seats.find(s => s.x === x && s.y === y);
        
        if (seat) {
          const seatEl = this.createSeatGridElement(seat);
          grid.appendChild(seatEl);
        } else {
          // Empty space
          const empty = document.createElement('div');
          empty.style.minHeight = '80px';
          grid.appendChild(empty);
        }
      }
    }
    
    gridContainer.appendChild(grid);
    section.appendChild(gridContainer);
    
    // Selection info
    const selectionInfo = document.createElement('div');
    selectionInfo.id = 'grid-selection-info';
    selectionInfo.style.cssText = 'margin-top: var(--spacing-lg); padding: var(--spacing-md); background: var(--color-surface); border-radius: var(--border-radius-md); text-align: center; display: none;';
    selectionInfo.innerHTML = '<strong>Selected:</strong> <span id="grid-selected-count">0</span> seat(s) | <button class="btn btn--small btn--secondary" id="clear-grid-selection">Clear</button> <button class="btn btn--small btn--primary" id="bulk-action-grid">Bulk Action</button>';
    section.appendChild(selectionInfo);
    
    // Setup clear button
    setTimeout(() => {
      const clearBtn = document.getElementById('clear-grid-selection');
      const bulkBtn = document.getElementById('bulk-action-grid');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => this.clearGridSelection());
      }
      if (bulkBtn) {
        bulkBtn.addEventListener('click', () => this.handleBulkSeatActions());
      }
    }, 100);
  }

  /**
   * Create seat grid element
   * @param {Object} seat Seat object
   * @returns {HTMLElement} Seat element
   */
  createSeatGridElement(seat) {
    const seatEl = document.createElement('div');
    seatEl.className = 'seat-grid-item';
    seatEl.dataset.seatId = seat.id;
    seatEl.dataset.status = seat.status;
    
    // Get user info if occupied
    let occupiedByName = '';
    if (seat.occupiedBy) {
      const user = storageManager.getById('users', seat.occupiedBy);
      if (user) {
        occupiedByName = user.displayName;
      }
    }
    
    // Status colors and icons
    const statusConfig = {
      available: { bg: '#e8f5e9', color: '#2e7d32', icon: '💺' },
      reserved: { bg: '#fff3e0', color: '#f57c00', icon: '🔒' },
      occupied: { bg: '#e3f2fd', color: '#1976d2', icon: '👤' },
      maintenance: { bg: '#ffebee', color: '#c62828', icon: '🔧' }
    };
    
    const config = statusConfig[seat.status] || statusConfig.available;
    
    seatEl.style.cssText = `
      min-height: 80px;
      background: ${config.bg};
      color: ${config.color};
      border-radius: 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--spacing-sm);
      cursor: pointer;
      transition: all 0.2s ease;
      border: 3px solid transparent;
      position: relative;
    `;
    
    seatEl.innerHTML = `
      <div style="font-size: 28px; margin-bottom: 4px;">${config.icon}</div>
      <div style="font-weight: 700; font-size: var(--font-size-base);">${seat.label}</div>
      ${seat.customName ? `<div style="font-size: 0.7rem; font-style: italic; margin-top: 2px;">"${seat.customName}"</div>` : ''}
      ${occupiedByName ? `<div style="font-size: 0.7rem; margin-top: 2px;">${occupiedByName}</div>` : ''}
    `;
    
    // Click handler
    seatEl.addEventListener('click', () => {
      this.handleSeatGridClick(seatEl, seat);
    });
    
    // Hover effects
    seatEl.addEventListener('mouseenter', () => {
      seatEl.style.transform = 'scale(1.05)';
      seatEl.style.boxShadow = '0 6px 12px rgba(0,0,0,0.15)';
    });
    
    seatEl.addEventListener('mouseleave', () => {
      if (!seatEl.classList.contains('selected')) {
        seatEl.style.transform = 'scale(1)';
        seatEl.style.boxShadow = 'none';
      }
    });
    
    return seatEl;
  }

  /**
   * Handle seat grid click
   * @param {HTMLElement} seatEl Seat element
   * @param {Object} seat Seat object
   */
  handleSeatGridClick(seatEl, seat) {
    if (!this.selectedGridSeats) {
      this.selectedGridSeats = new Set();
    }
    
    if (seatEl.classList.contains('selected')) {
      // Deselect
      seatEl.classList.remove('selected');
      seatEl.style.borderColor = 'transparent';
      seatEl.style.transform = 'scale(1)';
      seatEl.style.boxShadow = 'none';
      this.selectedGridSeats.delete(seat.id);
    } else {
      // Select
      seatEl.classList.add('selected');
      seatEl.style.borderColor = '#2563eb';
      seatEl.style.transform = 'scale(1.05)';
      seatEl.style.boxShadow = '0 6px 16px rgba(37, 99, 235, 0.4)';
      this.selectedGridSeats.add(seat.id);
    }
    
    // Update selection info
    const selectionInfo = document.getElementById('grid-selection-info');
    const countEl = document.getElementById('grid-selected-count');
    
    if (this.selectedGridSeats.size > 0) {
      selectionInfo.style.display = 'block';
      countEl.textContent = this.selectedGridSeats.size;
    } else {
      selectionInfo.style.display = 'none';
    }
  }

  /**
   * Clear grid selection
   */
  clearGridSelection() {
    if (!this.selectedGridSeats) return;
    
    document.querySelectorAll('.seat-grid-item.selected').forEach(el => {
      el.classList.remove('selected');
      el.style.borderColor = 'transparent';
      el.style.transform = 'scale(1)';
      el.style.boxShadow = 'none';
    });
    
    this.selectedGridSeats.clear();
    
    const selectionInfo = document.getElementById('grid-selection-info');
    if (selectionInfo) {
      selectionInfo.style.display = 'none';
    }
  }

  /**
   * Render seat table rows
   * @param {HTMLElement} tbody Table body element
   * @param {Array} seats Array of seat objects
   */
  renderSeatRows(tbody, seats) {
    tbody.innerHTML = '';
    
    seats.forEach(seat => {
      // Get user info if seat is occupied
      let occupiedByName = '-';
      if (seat.occupiedBy) {
        const user = storageManager.getById('users', seat.occupiedBy);
        if (user) {
          occupiedByName = user.displayName;
        }
      }
      
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><input type="checkbox" class="seat-checkbox" data-seat-id="${seat.id}"></td>
        <td><strong>${seat.label}</strong></td>
        <td>${seat.zone}</td>
        <td>(${seat.x}, ${seat.y})</td>
        <td><span class="badge badge--${seat.status}">${seat.status}</span></td>
        <td>${occupiedByName}</td>
        <td class="table__actions">
          <button class="btn btn--small btn--icon" data-action="edit" title="Edit seat" aria-label="Edit ${seat.label}">
            <span>✏️</span>
          </button>
          <button class="btn btn--small btn--icon" data-action="clone" title="Clone seat" aria-label="Clone ${seat.label}">
            <span>📋</span>
          </button>
          <button class="btn btn--small btn--icon btn--delete" data-action="delete" title="Delete seat" aria-label="Delete ${seat.label}">
            <span>🗑️</span>
          </button>
        </td>
      `;
      
      const editBtn = row.querySelector('[data-action="edit"]');
      editBtn.addEventListener('click', () => this.handleEditSeat(seat));
      
      const cloneBtn = row.querySelector('[data-action="clone"]');
      cloneBtn.addEventListener('click', () => this.handleCloneSeat(seat));
      
      const deleteBtn = row.querySelector('[data-action="delete"]');
      deleteBtn.addEventListener('click', () => this.handleDeleteSeat(seat));
      
      tbody.appendChild(row);
    });
  }

  /**
   * Setup seat filters and search
   */
  setupSeatFilters() {
    const searchInput = document.getElementById('seat-search');
    const statusFilter = document.getElementById('status-filter');
    const zoneFilter = document.getElementById('zone-filter');
    const sortSelect = document.getElementById('sort-seats');
    const selectAllCheckbox = document.getElementById('select-all-seats');
    
    const applyFilters = () => {
      let filtered = [...this.allSeats];
      
      // Search filter
      const searchTerm = searchInput.value.toLowerCase();
      if (searchTerm) {
        filtered = filtered.filter(seat => 
          seat.label.toLowerCase().includes(searchTerm) ||
          seat.zone.toLowerCase().includes(searchTerm)
        );
      }
      
      // Status filter
      const statusValue = statusFilter.value;
      if (statusValue) {
        filtered = filtered.filter(seat => seat.status === statusValue);
      }
      
      // Zone filter
      const zoneValue = zoneFilter.value;
      if (zoneValue) {
        filtered = filtered.filter(seat => seat.zone === zoneValue);
      }
      
      // Sort
      const sortValue = sortSelect.value;
      switch(sortValue) {
        case 'label-asc':
          filtered.sort((a, b) => a.label.localeCompare(b.label));
          break;
        case 'label-desc':
          filtered.sort((a, b) => b.label.localeCompare(a.label));
          break;
        case 'status-asc':
          filtered.sort((a, b) => a.status.localeCompare(b.status));
          break;
        case 'zone-asc':
          filtered.sort((a, b) => a.zone.localeCompare(b.zone));
          break;
      }
      
      const tbody = document.getElementById('seats-tbody');
      this.renderSeatRows(tbody, filtered);
    };
    
    searchInput.addEventListener('input', applyFilters);
    statusFilter.addEventListener('change', applyFilters);
    zoneFilter.addEventListener('change', applyFilters);
    sortSelect.addEventListener('change', applyFilters);
    
    // Select all functionality
    if (selectAllCheckbox) {
      selectAllCheckbox.addEventListener('change', (e) => {
        const checkboxes = document.querySelectorAll('.seat-checkbox');
        checkboxes.forEach(cb => cb.checked = e.target.checked);
      });
    }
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
        <small class="form__help">Seats will be automatically named (A1, A2, B1, B2, etc.) and positioned in a grid. All seats use the global monthly fee from settings.</small>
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
        <small class="form__help">Reserved/Occupied status is managed by the system. Monthly fee is set globally in settings.</small>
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

    if (!count || count < 1 || count > 100) {
      showError('Please enter a valid number of seats (1-100)', errorContainer);
      return;
    }

    try {
      // Get existing seats to determine starting position
      const existingSeats = storageManager.getCollection('seats');
      const startIndex = existingSeats.length;
      
      // Grid configuration: 10 seats per row
      const seatsPerRow = 10;
      
      // Create seats (monthly fee is global from settings)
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
          status: 'available'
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
      status: formData.get('status')
    };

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
   * Handle bulk seat actions
   */
  async handleBulkSeatActions() {
    // Get selected seats from either table or grid view
    let selectedSeatIds = [];
    
    if (this.seatViewMode === 'grid' && this.selectedGridSeats) {
      selectedSeatIds = Array.from(this.selectedGridSeats);
    } else {
      const selectedCheckboxes = document.querySelectorAll('.seat-checkbox:checked');
      selectedSeatIds = Array.from(selectedCheckboxes).map(cb => cb.dataset.seatId);
    }
    
    if (selectedSeatIds.length === 0) {
      showToast('Please select at least one seat', 'error');
      return;
    }
    
    const form = document.createElement('div');
    form.className = 'admin-form';
    form.innerHTML = `
      <p><strong>${selectedSeatIds.length} seat(s) selected</strong></p>
      
      <div class="form__group">
        <label class="form__label">Bulk Action</label>
        <select id="bulk-action" class="form__input">
          <option value="">-- Select Action --</option>
          <option value="set-available">Set to Available</option>
          <option value="set-maintenance">Set to Maintenance</option>
          <option value="change-zone">Change Zone</option>
          <option value="delete">Delete Selected</option>
        </select>
      </div>
      
      <div id="zone-input-group" class="form__group" style="display: none;">
        <label for="new-zone" class="form__label">New Zone</label>
        <input type="text" id="new-zone" class="form__input" placeholder="Enter zone name">
      </div>
      
      <div class="form__errors" role="alert"></div>
    `;
    
    const actionSelect = form.querySelector('#bulk-action');
    const zoneGroup = form.querySelector('#zone-input-group');
    
    actionSelect.addEventListener('change', (e) => {
      zoneGroup.style.display = e.target.value === 'change-zone' ? 'block' : 'none';
    });
    
    modal.show(
      'Bulk Seat Actions',
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Apply',
          className: 'btn btn--primary',
          onClick: async () => {
            const action = actionSelect.value;
            const errorContainer = form.querySelector('.form__errors');
            clearErrors(errorContainer);
            
            if (!action) {
              showError('Please select an action', errorContainer);
              return;
            }
            
            try {
              switch(action) {
                case 'set-available':
                  await this.bulkUpdateSeatStatus(selectedSeatIds, 'available');
                  break;
                case 'set-maintenance':
                  await this.bulkUpdateSeatStatus(selectedSeatIds, 'maintenance');
                  break;
                case 'change-zone':
                  const newZone = form.querySelector('#new-zone').value.trim();
                  if (!newZone) {
                    showError('Please enter a zone name', errorContainer);
                    return;
                  }
                  await this.bulkUpdateSeatZone(selectedSeatIds, newZone);
                  break;
                case 'delete':
                  await this.bulkDeleteSeats(selectedSeatIds);
                  break;
              }
              
              modal.hide();
              showToast('Bulk action completed successfully', 'success');
              await this.loadView('seats');
            } catch (error) {
              console.error('Bulk action error:', error);
              showError('Failed to complete bulk action', errorContainer);
            }
          }
        }
      ]
    );
  }

  /**
   * Bulk update seat status
   * @param {Array} seatIds Array of seat IDs
   * @param {string} status New status
   */
  async bulkUpdateSeatStatus(seatIds, status) {
    for (const seatId of seatIds) {
      await adminService.updateSeat(seatId, { status });
    }
  }

  /**
   * Bulk update seat zone
   * @param {Array} seatIds Array of seat IDs
   * @param {string} zone New zone
   */
  async bulkUpdateSeatZone(seatIds, zone) {
    for (const seatId of seatIds) {
      await adminService.updateSeat(seatId, { zone });
    }
  }

  /**
   * Bulk delete seats
   * @param {Array} seatIds Array of seat IDs
   */
  async bulkDeleteSeats(seatIds) {
    const confirmed = await modal.showConfirm(
      `Are you sure you want to delete ${seatIds.length} seat(s)?\n\nThis action cannot be undone!`,
      null,
      null,
      {
        title: 'Delete Multiple Seats',
        confirmText: 'Delete All',
        confirmClass: 'btn btn--danger'
      }
    );

    if (!confirmed) return;

    for (const seatId of seatIds) {
      // Check for active reservations
      const allReservations = storageManager.getCollection('reservations');
      const activeReservation = allReservations.find(
        res => res.seatId === seatId && (res.status === 'active' || res.status === 'pending')
      );

      if (!activeReservation) {
        await storageManager.delete('seats', seatId);
      }
    }
  }

  /**
   * Handle clone seat
   * @param {Object} seat Seat object
   */
  async handleCloneSeat(seat) {
    const form = document.createElement('form');
    form.className = 'admin-form';
    form.innerHTML = `
      <p>Clone seat <strong>${seat.label}</strong></p>
      
      <div class="form__group">
        <label for="clone-label" class="form__label">New Seat Label <span class="form__required">*</span></label>
        <input type="text" id="clone-label" name="label" class="form__input" placeholder="e.g., A11" required>
      </div>
      
      <div class="form__group">
        <label for="clone-zone" class="form__label">Zone</label>
        <input type="text" id="clone-zone" name="zone" class="form__input" value="${seat.zone}">
      </div>
      
      <div class="form__group">
        <label for="clone-x" class="form__label">Position X</label>
        <input type="number" id="clone-x" name="x" class="form__input" value="${seat.x + 1}">
      </div>
      
      <div class="form__group">
        <label for="clone-y" class="form__label">Position Y</label>
        <input type="number" id="clone-y" name="y" class="form__input" value="${seat.y}">
      </div>
      
      <div class="form__errors" role="alert"></div>
    `;
    
    modal.show(
      'Clone Seat',
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Create Clone',
          className: 'btn btn--primary',
          onClick: async () => {
            const errorContainer = form.querySelector('.form__errors');
            clearErrors(errorContainer);
            
            const formData = new FormData(form);
            const seatData = {
              label: formData.get('label').trim(),
              zone: formData.get('zone').trim(),
              x: parseInt(formData.get('x')),
              y: parseInt(formData.get('y')),
              status: 'available'
            };
            
            if (!seatData.label) {
              showError('Seat label is required', errorContainer);
              return;
            }
            
            const result = await adminService.createSeat(seatData);
            
            if (result.success) {
              modal.hide();
              showToast('Seat cloned successfully', 'success');
              await this.loadView('seats');
            } else {
              showError(result.error.message, errorContainer);
            }
          }
        }
      ]
    );
  }

  /**
   * Handle delete seat
   * @param {Object} seat Seat object
   */
  async handleDeleteSeat(seat) {
    const confirmed = await modal.showConfirm(
      `Are you sure you want to delete seat "${seat.label}"?\n\nThis action cannot be undone!`,
      null,
      null,
      {
        title: 'Delete Seat',
        confirmText: 'Delete',
        confirmClass: 'btn btn--danger'
      }
    );

    if (!confirmed) return;

    try {
      // Check if seat has any active reservations
      const allReservations = storageManager.getCollection('reservations');
      const activeReservation = allReservations.find(
        res => res.seatId === seat.id && (res.status === 'active' || res.status === 'pending')
      );

      if (activeReservation) {
        showToast('Cannot delete seat with active or pending reservations', 'error');
        return;
      }

      // Delete seat from storage
      await storageManager.delete('seats', seat.id);
      
      showToast('Seat deleted successfully', 'success');
      await this.loadView('seats');
    } catch (error) {
      console.error('Delete seat error:', error);
      showToast('Failed to delete seat', 'error');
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
        <label for="default-fee" class="form__label">Global Monthly Fee (₹) ${authService.hasRole('owner') ? '' : '<span class="badge badge--owner">Owner Only</span>'}</label>
        <input type="number" id="default-fee" name="defaultMonthlyFee" class="form__input" 
               value="${settings.defaultMonthlyFee || 600}" min="100" max="10000" step="100" required
               ${authService.hasRole('owner') ? '' : 'disabled'}>
        <small class="form__help">Global monthly fee applied to all seats (only owner can modify)</small>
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
