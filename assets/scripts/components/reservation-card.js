/**
 * Reservation Card Component
 * Renders a card displaying reservation details with action buttons
 */

class ReservationCard {
  /**
   * Render a reservation card
   * @param {Object} reservation Reservation object
   * @param {Object} seat Seat object
   * @param {Object} handlers Event handlers {onCheckIn, onCheckOut, onCancel}
   * @param {number} monthlyFee Global monthly fee from settings
   * @returns {HTMLElement} Card element
   */
  render(reservation, seat, handlers = {}, monthlyFee = 600) {
    const card = document.createElement('div');
    card.className = `reservation-card reservation-card--${reservation.status}`;
    card.setAttribute('data-reservation-id', reservation.id);

    // Header with seat info and status badge
    const header = document.createElement('div');
    header.className = 'reservation-card__header';

    const seatInfo = document.createElement('div');
    const seatLabel = document.createElement('div');
    seatLabel.className = 'reservation-card__seat-info';
    
    // Show custom name if available, otherwise show seat label
    if (seat?.customName) {
      seatLabel.innerHTML = `
        <strong>${seat.customName}</strong>
        <small style="display: block; color: var(--color-text-secondary); font-size: 0.85em; margin-top: 2px;">
          (Seat ${seat.label})
        </small>
      `;
    } else {
      seatLabel.textContent = `Seat ${seat?.label || 'Unknown'}`;
    }
    seatInfo.appendChild(seatLabel);

    // Show monthly fee
    const fee = document.createElement('div');
    fee.className = 'reservation-card__fee';
    fee.textContent = `₹${monthlyFee}/month`;
    seatInfo.appendChild(fee);

    // Status badges container
    const badgesContainer = document.createElement('div');
    badgesContainer.className = 'reservation-card__badges';
    
    // Check if reservation is approved (assigned)
    const isAssigned = reservation.status === 'pending' && reservation.paymentVerified && reservation.approvedBy;
    
    if (isAssigned) {
      // Show only "Assigned" badge when approved
      const assignedBadge = document.createElement('span');
      assignedBadge.className = 'badge badge--assigned';
      assignedBadge.innerHTML = '✓ Assigned';
      badgesContainer.appendChild(assignedBadge);
    } else {
      // Show regular status badge for other states
      const badge = document.createElement('span');
      badge.className = `badge badge--${reservation.status}`;
      badge.textContent = this.formatStatus(reservation.status);
      badgesContainer.appendChild(badge);
    }

    header.appendChild(seatInfo);
    header.appendChild(badgesContainer);
    card.appendChild(header);

    // Time information
    const timeSection = document.createElement('div');
    timeSection.className = 'reservation-card__time';

    const startTime = document.createElement('div');
    startTime.innerHTML = `
      <span class="reservation-card__time-label">Start:</span>
      <span class="reservation-card__time-value">${this.formatDateTime(reservation.start)}</span>
    `;

    const endTime = document.createElement('div');
    endTime.innerHTML = `
      <span class="reservation-card__time-label">End:</span>
      <span class="reservation-card__time-value">${this.formatDateTime(reservation.end)}</span>
    `;

    timeSection.appendChild(startTime);
    timeSection.appendChild(endTime);
    card.appendChild(timeSection);

    // Check-in/out times if available
    if (reservation.checkInTime) {
      const checkInTime = document.createElement('div');
      checkInTime.className = 'reservation-card__time';
      checkInTime.innerHTML = `
        <span class="reservation-card__time-label">Checked in:</span>
        <span class="reservation-card__time-value">${this.formatDateTime(reservation.checkInTime)}</span>
      `;
      card.appendChild(checkInTime);
    }

    if (reservation.checkOutTime) {
      const checkOutTime = document.createElement('div');
      checkOutTime.className = 'reservation-card__time';
      checkOutTime.innerHTML = `
        <span class="reservation-card__time-label">Checked out:</span>
        <span class="reservation-card__time-value">${this.formatDateTime(reservation.checkOutTime)}</span>
      `;
      card.appendChild(checkOutTime);
    }

    // Show approval info if approved
    if (reservation.status === 'pending' && reservation.paymentVerified && reservation.approvedBy && reservation.approvedAt) {
      const approvalInfo = document.createElement('div');
      approvalInfo.className = 'reservation-card__approval-info';
      approvalInfo.innerHTML = `
        <div class="approval-message">
          <span class="approval-icon">✓</span>
          <div class="approval-text">
            <strong>Seat Assigned!</strong>
            <span>Approved on ${this.formatDateTime(reservation.approvedAt)}</span>
            <span class="approval-note">You can now check in to activate your seat.</span>
          </div>
        </div>
      `;
      card.appendChild(approvalInfo);
    }

    // Action buttons
    const actions = this.createActions(reservation, handlers);
    if (actions) {
      card.appendChild(actions);
    }

    return card;
  }

  /**
   * Create action buttons based on reservation status
   * @param {Object} reservation Reservation object
   * @param {Object} handlers Event handlers
   * @returns {HTMLElement|null} Actions element or null
   */
  createActions(reservation, handlers) {
    const actions = document.createElement('div');
    actions.className = 'reservation-card__actions';

    let hasActions = false;

    // Check-in button (for pending reservations within grace period)
    if (reservation.status === 'pending' && this.canCheckIn(reservation)) {
      const checkInBtn = document.createElement('button');
      checkInBtn.className = 'btn btn--success';
      checkInBtn.textContent = 'Check In';
      checkInBtn.setAttribute('aria-label', 'Check in to reservation');
      checkInBtn.addEventListener('click', () => {
        if (handlers.onCheckIn) {
          handlers.onCheckIn(reservation.id);
        }
      });
      actions.appendChild(checkInBtn);
      hasActions = true;
    }

    // Check-out button (for active reservations)
    if (reservation.status === 'active') {
      // Custom name button
      if (handlers.onSetCustomName) {
        const customNameBtn = document.createElement('button');
        customNameBtn.className = 'btn btn--secondary btn--small';
        customNameBtn.innerHTML = '✏️ Name';
        customNameBtn.setAttribute('aria-label', 'Set custom seat name');
        customNameBtn.addEventListener('click', () => {
          handlers.onSetCustomName(reservation.seatId, reservation.seat?.customName);
        });
        actions.appendChild(customNameBtn);
        hasActions = true;
      }

      const checkOutBtn = document.createElement('button');
      checkOutBtn.className = 'btn btn--primary';
      checkOutBtn.textContent = 'Check Out';
      checkOutBtn.setAttribute('aria-label', 'Check out from reservation');
      checkOutBtn.addEventListener('click', () => {
        if (handlers.onCheckOut) {
          handlers.onCheckOut(reservation.id);
        }
      });
      actions.appendChild(checkOutBtn);
      hasActions = true;
    }

    // Cancel button (for pending reservations)
    if (reservation.status === 'pending' && handlers.onCancel) {
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn btn--secondary';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.setAttribute('aria-label', 'Cancel reservation');
      cancelBtn.addEventListener('click', () => {
        handlers.onCancel(reservation.id);
      });
      actions.appendChild(cancelBtn);
      hasActions = true;
    }

    return hasActions ? actions : null;
  }

  /**
   * Check if user can check in to a reservation
   * @param {Object} reservation Reservation object
   * @returns {boolean} True if can check in
   */
  canCheckIn(reservation) {
    const now = new Date();
    const startTime = new Date(reservation.start);
    
    // Can check in if current time is past start time
    // (Grace period check is done in the service layer)
    return now >= startTime;
  }

  /**
   * Format date/time for display
   * @param {string} isoString ISO date string
   * @returns {string} Formatted date/time
   */
  formatDateTime(isoString) {
    const date = new Date(isoString);
    const options = {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return date.toLocaleString('en-US', options);
  }

  /**
   * Format status for display
   * @param {string} status Status string
   * @returns {string} Formatted status
   */
  formatStatus(status) {
    const statusMap = {
      'pending': 'Pending',
      'active': 'Active',
      'completed': 'Completed',
      'no-show': 'No Show',
      'cancelled': 'Cancelled'
    };
    return statusMap[status] || status;
  }

  /**
   * Render a list of reservation cards
   * @param {Array} reservations Array of reservations with seat data
   * @param {HTMLElement} container Container element
   * @param {Object} handlers Event handlers
   * @param {number} monthlyFee Global monthly fee from settings
   */
  renderList(reservations, container, handlers = {}, monthlyFee = 600) {
    container.innerHTML = '';

    if (!reservations || reservations.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'reservation-list__empty';
      empty.innerHTML = `
        <div class="reservation-list__empty-icon">📅</div>
        <div class="reservation-list__empty-text">No reservations found</div>
      `;
      container.appendChild(empty);
      return;
    }

    // Group by status
    const grouped = this.groupByStatus(reservations);

    // Render sections
    const sections = [
      { key: 'active', title: 'Active Reservations' },
      { key: 'pending', title: 'Upcoming Reservations' },
      { key: 'completed', title: 'Past Reservations' },
      { key: 'no-show', title: 'No Shows' },
      { key: 'cancelled', title: 'Cancelled' }
    ];

    sections.forEach(({ key, title }) => {
      if (grouped[key] && grouped[key].length > 0) {
        const section = document.createElement('div');
        section.className = 'reservation-list__section';

        const sectionTitle = document.createElement('h3');
        sectionTitle.className = 'reservation-list__section-title';
        sectionTitle.textContent = title;
        section.appendChild(sectionTitle);

        grouped[key].forEach(reservation => {
          const card = this.render(reservation, reservation.seat, handlers, monthlyFee);
          section.appendChild(card);
        });

        container.appendChild(section);
      }
    });
  }

  /**
   * Group reservations by status
   * @param {Array} reservations Array of reservations
   * @returns {Object} Grouped reservations
   */
  groupByStatus(reservations) {
    return reservations.reduce((groups, reservation) => {
      const status = reservation.status;
      if (!groups[status]) {
        groups[status] = [];
      }
      groups[status].push(reservation);
      return groups;
    }, {});
  }

  /**
   * Update a specific reservation card
   * @param {string} reservationId Reservation ID
   * @param {Object} updates Updated data
   */
  updateCard(reservationId, updates) {
    const card = document.querySelector(`[data-reservation-id="${reservationId}"]`);
    if (!card) return;

    // Update status badge if status changed
    if (updates.status) {
      const badge = card.querySelector('.badge');
      if (badge) {
        badge.className = `badge badge--${updates.status}`;
        badge.textContent = this.formatStatus(updates.status);
      }

      // Update card class
      card.className = `reservation-card reservation-card--${updates.status}`;
    }

    // Update check-in time if provided
    if (updates.checkInTime) {
      const existingCheckIn = card.querySelector('.reservation-card__time:has(.reservation-card__time-label:contains("Checked in"))');
      if (!existingCheckIn) {
        const checkInTime = document.createElement('div');
        checkInTime.className = 'reservation-card__time';
        checkInTime.innerHTML = `
          <span class="reservation-card__time-label">Checked in:</span>
          <span class="reservation-card__time-value">${this.formatDateTime(updates.checkInTime)}</span>
        `;
        const actions = card.querySelector('.reservation-card__actions');
        if (actions) {
          card.insertBefore(checkInTime, actions);
        } else {
          card.appendChild(checkInTime);
        }
      }
    }

    // Update check-out time if provided
    if (updates.checkOutTime) {
      const existingCheckOut = card.querySelector('.reservation-card__time:has(.reservation-card__time-label:contains("Checked out"))');
      if (!existingCheckOut) {
        const checkOutTime = document.createElement('div');
        checkOutTime.className = 'reservation-card__time';
        checkOutTime.innerHTML = `
          <span class="reservation-card__time-label">Checked out:</span>
          <span class="reservation-card__time-value">${this.formatDateTime(updates.checkOutTime)}</span>
        `;
        const actions = card.querySelector('.reservation-card__actions');
        if (actions) {
          card.insertBefore(checkOutTime, actions);
        } else {
          card.appendChild(checkOutTime);
        }
      }
    }
  }
}

// Export class (not singleton, can create multiple instances)
export default ReservationCard;
