/**
 * Student Dashboard Controller
 * Handles student view with seat map, reservations, and check-in/check-out
 */

import authService from '../services/auth-service.js';
import reservationService from '../services/reservation-service.js';
import seatRepository from '../repositories/seat-repository.js';
import SeatGrid from '../components/seat-grid.js';
import ReservationCard from '../components/reservation-card.js';
import modal from '../components/modal.js';
import { showToast, showError } from '../utils/dom-utils.js';
import { toInputValue, calculateEndTime } from '../utils/date-utils.js';
import { validateTimeRange } from '../utils/validation.js';

class StudentDashboardController {
  constructor() {
    this.container = null;
    this.currentUser = null;
    this.seatGrid = new SeatGrid();
    this.reservationCard = new ReservationCard();
    this.noShowCheckInterval = null;
  }

  /**
   * Initialize the student dashboard
   * @param {HTMLElement} container Container element
   */
  async init(container) {
    this.container = container;
    this.currentUser = authService.getCurrentUser();

    if (!this.currentUser) {
      console.error('No user logged in');
      return;
    }

    await this.render();
    this.startNoShowChecker();
  }

  /**
   * Render the dashboard
   */
  async render() {
    this.container.innerHTML = '';

    // Create dashboard layout
    const dashboard = document.createElement('div');
    dashboard.className = 'dashboard';

    // Create header
    const header = this.createHeader();
    dashboard.appendChild(header);

    // Create main content area
    const main = document.createElement('div');
    main.className = 'dashboard__main';

    // Create seat map section
    const seatSection = document.createElement('section');
    seatSection.className = 'dashboard__section dashboard__section--seats';
    
    const seatHeader = document.createElement('div');
    seatHeader.className = 'section__header';
    
    const seatTitle = document.createElement('h2');
    seatTitle.className = 'section__title';
    seatTitle.textContent = 'Available Seats';
    seatHeader.appendChild(seatTitle);
    
    seatSection.appendChild(seatHeader);
    
    const seatMapContainer = document.createElement('div');
    seatMapContainer.id = 'seat-map-container';
    seatMapContainer.className = 'seat-map-container';
    seatSection.appendChild(seatMapContainer);

    main.appendChild(seatSection);

    // Create reservations section
    const reservationsSection = document.createElement('section');
    reservationsSection.className = 'dashboard__section dashboard__section--reservations';
    
    const reservationsHeader = document.createElement('div');
    reservationsHeader.className = 'section__header';
    
    const reservationsTitle = document.createElement('h2');
    reservationsTitle.className = 'section__title';
    reservationsTitle.textContent = 'My Reservations';
    reservationsHeader.appendChild(reservationsTitle);
    
    reservationsSection.appendChild(reservationsHeader);
    
    const reservationsContainer = document.createElement('div');
    reservationsContainer.id = 'reservations-container';
    reservationsContainer.className = 'reservations-container';
    reservationsSection.appendChild(reservationsContainer);

    main.appendChild(reservationsSection);

    dashboard.appendChild(main);
    this.container.appendChild(dashboard);

    // Load data
    await this.loadSeatMap();
    await this.loadReservations();
  }

  /**
   * Create dashboard header
   * @returns {HTMLElement} Header element
   */
  createHeader() {
    const header = document.createElement('div');
    header.className = 'dashboard__header';

    const userInfo = document.createElement('div');
    userInfo.className = 'dashboard__user-info';
    
    const greeting = document.createElement('h1');
    greeting.className = 'dashboard__greeting';
    greeting.textContent = `Welcome to DD_Library, ${this.currentUser.displayName}`;
    
    const userDetails = document.createElement('p');
    userDetails.className = 'dashboard__user-details';
    userDetails.textContent = this.currentUser.studentId 
      ? `${this.currentUser.studentId} • ${this.currentUser.department || 'Student'}`
      : 'Student';
    
    userInfo.appendChild(greeting);
    userInfo.appendChild(userDetails);

    const actions = document.createElement('div');
    actions.className = 'dashboard__actions';
    
    const logoutButton = document.createElement('button');
    logoutButton.className = 'btn btn--secondary';
    logoutButton.textContent = 'Logout';
    logoutButton.addEventListener('click', () => this.handleLogout());
    
    actions.appendChild(logoutButton);

    header.appendChild(userInfo);
    header.appendChild(actions);

    return header;
  }

  /**
   * Load and render seat map
   */
  async loadSeatMap() {
    const container = document.getElementById('seat-map-container');
    
    if (!container) return;

    try {
      const seats = await seatRepository.findAll();
      
      this.seatGrid.render(seats, container, (seat) => {
        this.handleSeatClick(seat);
      });
    } catch (error) {
      console.error('Error loading seat map:', error);
      showError('Failed to load seat map. Please refresh the page.');
    }
  }

  /**
   * Load and render user reservations
   */
  async loadReservations() {
    const container = document.getElementById('reservations-container');
    
    if (!container) return;

    try {
      const result = await reservationService.getUserReservations(this.currentUser.id);
      
      if (result.success) {
        const reservations = result.data.reservations;
        
        this.reservationCard.renderList(reservations, container, {
          onCheckIn: (reservationId) => this.handleCheckIn(reservationId),
          onCheckOut: (reservationId) => this.handleCheckOut(reservationId),
          onCancel: (reservationId) => this.handleCancel(reservationId)
        });
      } else {
        showError(result.error.message);
      }
    } catch (error) {
      console.error('Error loading reservations:', error);
      showError('Failed to load reservations. Please refresh the page.');
    }
  }

  /**
   * Handle seat click - show reservation modal
   * @param {Object} seat Seat object
   */
  handleSeatClick(seat) {
    // Create reservation form
    const form = document.createElement('form');
    form.className = 'reservation-form';

    // Seat info
    const seatInfo = document.createElement('div');
    seatInfo.className = 'reservation-form__seat-info';
    seatInfo.innerHTML = `
      <p><strong>Seat:</strong> ${seat.label}</p>
      <p><strong>Monthly Fee:</strong> ₹${seat.monthlyFee || 1500}</p>
    `;
    form.appendChild(seatInfo);

    // Start time
    const startGroup = document.createElement('div');
    startGroup.className = 'form__group';
    
    const startLabel = document.createElement('label');
    startLabel.htmlFor = 'reservation-start';
    startLabel.className = 'form__label';
    startLabel.textContent = 'Start Time';
    
    const startInput = document.createElement('input');
    startInput.type = 'datetime-local';
    startInput.id = 'reservation-start';
    startInput.name = 'start';
    startInput.className = 'form__input';
    startInput.required = true;
    
    // Set default to now
    const now = new Date();
    startInput.value = toInputValue(now.toISOString());
    startInput.min = toInputValue(now.toISOString());
    
    startGroup.appendChild(startLabel);
    startGroup.appendChild(startInput);
    form.appendChild(startGroup);

    // Duration (Monthly allocation)
    const durationGroup = document.createElement('div');
    durationGroup.className = 'form__group';
    
    const durationLabel = document.createElement('label');
    durationLabel.htmlFor = 'reservation-duration';
    durationLabel.className = 'form__label';
    durationLabel.textContent = 'Allocation Period';
    
    const durationSelect = document.createElement('select');
    durationSelect.id = 'reservation-duration';
    durationSelect.name = 'duration';
    durationSelect.className = 'form__input';
    durationSelect.required = true;
    durationSelect.innerHTML = `
      <option value="30">1 Month (30 days)</option>
      <option value="60">2 Months (60 days)</option>
      <option value="90">3 Months (90 days)</option>
      <option value="180">6 Months (180 days)</option>
      <option value="365">1 Year (365 days)</option>
    `;
    
    const feeInfo = document.createElement('small');
    feeInfo.className = 'form__help';
    feeInfo.innerHTML = `Monthly Fee: ₹${seat.monthlyFee || 1500} per month`;
    
    durationGroup.appendChild(durationLabel);
    durationGroup.appendChild(durationSelect);
    durationGroup.appendChild(feeInfo);
    form.appendChild(durationGroup);

    // Error container
    const errorContainer = document.createElement('div');
    errorContainer.className = 'form__errors';
    errorContainer.setAttribute('role', 'alert');
    form.appendChild(errorContainer);

    // Show modal
    modal.show(
      'Reserve Seat',
      form,
      [
        {
          text: 'Cancel',
          className: 'btn btn--secondary',
          onClick: () => modal.hide()
        },
        {
          text: 'Reserve',
          className: 'btn btn--primary',
          onClick: async () => {
            await this.handleReservationSubmit(seat, form, errorContainer);
          }
        }
      ],
      { closeOnOverlay: false }
    );
  }

  /**
   * Handle reservation form submission
   * @param {Object} seat Seat object
   * @param {HTMLFormElement} form Form element
   * @param {HTMLElement} errorContainer Error container
   */
  async handleReservationSubmit(seat, form, errorContainer) {
    errorContainer.innerHTML = '';

    const formData = new FormData(form);
    const startInput = formData.get('start');
    const durationDays = parseInt(formData.get('duration'));

    if (!startInput || !durationDays) {
      showError('Please fill in all fields', errorContainer);
      return;
    }

    // Convert datetime-local to ISO string
    const start = new Date(startInput).toISOString();
    // Calculate end date based on days
    const endDate = new Date(startInput);
    endDate.setDate(endDate.getDate() + durationDays);
    const end = endDate.toISOString();

    // Validate time range
    const validation = validateTimeRange(start, end);
    if (!validation.valid) {
      showError(validation.error, errorContainer);
      return;
    }

    try {
      const result = await reservationService.createReservation(
        this.currentUser.id,
        seat.id,
        start,
        end
      );

      if (result.success) {
        modal.hide();
        showToast('Reservation created successfully!', 'success');
        
        // Reload seat map and reservations
        await this.loadSeatMap();
        await this.loadReservations();
      } else {
        showError(result.error.message, errorContainer);
      }
    } catch (error) {
      console.error('Reservation error:', error);
      showError('Failed to create reservation. Please try again.', errorContainer);
    }
  }

  /**
   * Handle check-in
   * @param {string} reservationId Reservation ID
   */
  async handleCheckIn(reservationId) {
    const confirmed = await modal.showConfirm(
      'Are you sure you want to check in to this reservation?',
      null,
      null,
      { title: 'Check In' }
    );

    if (!confirmed) return;

    try {
      const result = await reservationService.checkIn(reservationId);

      if (result.success) {
        showToast('Checked in successfully!', 'success');
        
        // Reload seat map and reservations
        await this.loadSeatMap();
        await this.loadReservations();
      } else {
        showToast(result.error.message, 'error');
      }
    } catch (error) {
      console.error('Check-in error:', error);
      showToast('Failed to check in. Please try again.', 'error');
    }
  }

  /**
   * Handle check-out
   * @param {string} reservationId Reservation ID
   */
  async handleCheckOut(reservationId) {
    const confirmed = await modal.showConfirm(
      'Are you sure you want to check out from this reservation?',
      null,
      null,
      { title: 'Check Out' }
    );

    if (!confirmed) return;

    try {
      const result = await reservationService.checkOut(reservationId);

      if (result.success) {
        showToast('Checked out successfully!', 'success');
        
        // Reload seat map and reservations
        await this.loadSeatMap();
        await this.loadReservations();
      } else {
        showToast(result.error.message, 'error');
      }
    } catch (error) {
      console.error('Check-out error:', error);
      showToast('Failed to check out. Please try again.', 'error');
    }
  }

  /**
   * Handle reservation cancellation
   * @param {string} reservationId Reservation ID
   */
  async handleCancel(reservationId) {
    const confirmed = await modal.showConfirm(
      'Are you sure you want to cancel this reservation?',
      null,
      null,
      { 
        title: 'Cancel Reservation',
        confirmText: 'Yes, Cancel',
        confirmClass: 'btn btn--danger'
      }
    );

    if (!confirmed) return;

    try {
      const result = await reservationService.cancelReservation(reservationId);

      if (result.success) {
        showToast('Reservation cancelled successfully', 'success');
        
        // Reload seat map and reservations
        await this.loadSeatMap();
        await this.loadReservations();
      } else {
        showToast(result.error.message, 'error');
      }
    } catch (error) {
      console.error('Cancel error:', error);
      showToast('Failed to cancel reservation. Please try again.', 'error');
    }
  }

  /**
   * Handle logout
   */
  handleLogout() {
    authService.logout();
    showToast('Logged out successfully', 'success');
    
    // Dispatch custom event to notify app
    const event = new CustomEvent('userLoggedOut');
    window.dispatchEvent(event);
  }

  /**
   * Start no-show checker interval
   */
  startNoShowChecker() {
    // Check immediately
    this.checkForNoShows();
    
    // Then check every 60 seconds
    this.noShowCheckInterval = setInterval(() => {
      this.checkForNoShows();
    }, 60000);
  }

  /**
   * Check for no-shows and update UI
   */
  async checkForNoShows() {
    try {
      const result = await reservationService.checkForNoShows();
      
      if (result.success && result.data.noShowCount > 0) {
        console.log(`Marked ${result.data.noShowCount} reservation(s) as no-show`);
        
        // Reload seat map and reservations to reflect changes
        await this.loadSeatMap();
        await this.loadReservations();
      }
    } catch (error) {
      console.error('No-show check error:', error);
    }
  }

  /**
   * Destroy the controller and clean up
   */
  destroy() {
    // Clear interval
    if (this.noShowCheckInterval) {
      clearInterval(this.noShowCheckInterval);
      this.noShowCheckInterval = null;
    }

    // Clear container
    if (this.container) {
      this.container.innerHTML = '';
    }
  }
}

export default StudentDashboardController;
