/**
 * Seat Grid Component
 * Renders a visual grid of library seats with status indicators
 */

class SeatGrid {
  constructor() {
    this.seats = [];
    this.container = null;
    this.onSeatClick = null;
  }

  /**
   * Render the seat grid
   * @param {Array} seats Array of seat objects
   * @param {HTMLElement} container Container element
   * @param {Function} onSeatClick Callback when seat is clicked
   */
  render(seats, container, onSeatClick = null) {
    this.seats = seats;
    this.container = container;
    this.onSeatClick = onSeatClick;

    // Clear container
    container.innerHTML = '';

    if (!seats || seats.length === 0) {
      container.innerHTML = '<p class="text-center text-muted">No seats available</p>';
      return;
    }

    // Group seats by zone
    const seatsByZone = this.groupByZone(seats);

    // Create seat map container
    const seatMap = document.createElement('div');
    seatMap.className = 'seat-map';

    // Create header with legend
    const header = document.createElement('div');
    header.className = 'seat-map__header';

    const title = document.createElement('h3');
    title.className = 'seat-map__title';
    title.textContent = 'Seat Map';
    header.appendChild(title);

    const legend = this.createLegend();
    header.appendChild(legend);

    seatMap.appendChild(header);

    // Render all seats in a single grid (no zone sections needed)
    const grid = this.createGrid(seats);
    seatMap.appendChild(grid);

    container.appendChild(seatMap);
  }

  /**
   * Group seats by zone
   * @param {Array} seats Array of seat objects
   * @returns {Object} Seats grouped by zone
   */
  groupByZone(seats) {
    return seats.reduce((groups, seat) => {
      const zone = seat.zone || 'Default';
      if (!groups[zone]) {
        groups[zone] = [];
      }
      groups[zone].push(seat);
      return groups;
    }, {});
  }

  /**
   * Create legend for seat statuses
   * @returns {HTMLElement} Legend element
   */
  createLegend() {
    const legend = document.createElement('div');
    legend.className = 'seat-map__legend';
    legend.setAttribute('role', 'list');
    legend.setAttribute('aria-label', 'Seat status legend');

    const statuses = [
      { status: 'available', label: 'Available' },
      { status: 'reserved', label: 'Reserved' },
      { status: 'occupied', label: 'Occupied' },
      { status: 'maintenance', label: 'Maintenance' }
    ];

    statuses.forEach(({ status, label }) => {
      const item = document.createElement('div');
      item.className = `legend-item legend-item--${status}`;
      item.setAttribute('role', 'listitem');

      const indicator = document.createElement('div');
      indicator.className = 'legend-item__indicator';
      indicator.setAttribute('aria-hidden', 'true');

      const text = document.createElement('span');
      text.textContent = label;

      item.appendChild(indicator);
      item.appendChild(text);
      legend.appendChild(item);
    });

    return legend;
  }

  /**
   * Create a zone section with seats
   * @param {string} zone Zone name
   * @param {Array} seats Seats in this zone
   * @returns {HTMLElement} Zone section element
   */
  createZoneSection(zone, seats) {
    const section = document.createElement('div');
    section.className = 'zone-section';

    const title = document.createElement('h4');
    title.className = 'zone-section__title';
    title.textContent = zone;
    section.appendChild(title);

    const grid = this.createGrid(seats);
    section.appendChild(grid);

    return section;
  }

  /**
   * Create the seat grid
   * @param {Array} seats Array of seat objects
   * @returns {HTMLElement} Grid element
   */
  createGrid(seats) {
    // Calculate grid dimensions
    const maxX = Math.max(...seats.map(s => s.x)) + 1;
    const maxY = Math.max(...seats.map(s => s.y)) + 1;

    const grid = document.createElement('div');
    grid.className = 'seat-grid';
    grid.style.gridTemplateColumns = `repeat(${maxX}, 60px)`;
    grid.style.gridTemplateRows = `repeat(${maxY}, 60px)`;

    // Create a 2D array to position seats
    const seatMatrix = Array(maxY).fill(null).map(() => Array(maxX).fill(null));

    // Place seats in matrix
    seats.forEach(seat => {
      seatMatrix[seat.y][seat.x] = seat;
    });

    // Render seats
    seatMatrix.forEach((row, y) => {
      row.forEach((seat, x) => {
        if (seat) {
          const seatElement = this.createSeatElement(seat);
          grid.appendChild(seatElement);
        } else {
          // Empty cell
          const empty = document.createElement('div');
          empty.style.gridColumn = x + 1;
          empty.style.gridRow = y + 1;
          grid.appendChild(empty);
        }
      });
    });

    return grid;
  }

  /**
   * Create a seat element
   * @param {Object} seat Seat object
   * @returns {HTMLElement} Seat element
   */
  createSeatElement(seat) {
    const seatEl = document.createElement('button');
    seatEl.className = `seat seat--${seat.status}`;
    seatEl.setAttribute('data-seat-id', seat.id);
    
    // Show custom name in aria-label if available
    const displayName = seat.customName ? `${seat.customName} (${seat.label})` : `Seat ${seat.label}`;
    seatEl.setAttribute('aria-label', `${displayName}, ${seat.status}`);
    seatEl.style.gridColumn = seat.x + 1;
    seatEl.style.gridRow = seat.y + 1;

    // Disable if not available
    if (seat.status !== 'available') {
      seatEl.disabled = true;
      seatEl.setAttribute('aria-disabled', 'true');
    }

    const label = document.createElement('span');
    label.className = 'seat__label';
    label.textContent = seat.label;
    seatEl.appendChild(label);

    // Show custom name if available
    if (seat.customName && seat.status === 'occupied') {
      const customName = document.createElement('span');
      customName.className = 'seat__custom-name';
      customName.textContent = seat.customName;
      customName.title = seat.customName; // Tooltip for long names
      seatEl.appendChild(customName);
    }

    const status = document.createElement('span');
    status.className = 'seat__status';
    status.textContent = seat.status;
    seatEl.appendChild(status);

    // Add click handler
    if (this.onSeatClick && seat.status === 'available') {
      seatEl.addEventListener('click', () => {
        this.onSeatClick(seat);
      });
    }

    return seatEl;
  }

  /**
   * Update a specific seat's status
   * @param {string} seatId Seat ID
   * @param {string} newStatus New status
   */
  updateSeat(seatId, newStatus) {
    if (!this.container) return;

    const seatElement = this.container.querySelector(`[data-seat-id="${seatId}"]`);
    if (!seatElement) return;

    // Remove old status class
    seatElement.className = seatElement.className.replace(/seat--\w+/, '');

    // Add new status class
    seatElement.classList.add(`seat--${newStatus}`);

    // Update aria-label
    const label = seatElement.querySelector('.seat__label').textContent;
    seatElement.setAttribute('aria-label', `Seat ${label}, ${newStatus}`);

    // Update status text
    const statusEl = seatElement.querySelector('.seat__status');
    if (statusEl) {
      statusEl.textContent = newStatus;
    }

    // Update disabled state
    if (newStatus === 'available') {
      seatElement.disabled = false;
      seatElement.removeAttribute('aria-disabled');
    } else {
      seatElement.disabled = true;
      seatElement.setAttribute('aria-disabled', 'true');
    }

    // Update seat in internal array
    const seat = this.seats.find(s => s.id === seatId);
    if (seat) {
      seat.status = newStatus;
    }
  }

  /**
   * Highlight seats in a specific zone
   * @param {string} zone Zone name
   */
  highlightZone(zone) {
    if (!this.container) return;

    // Remove existing highlights
    this.container.querySelectorAll('.seat--highlighted').forEach(el => {
      el.classList.remove('seat--highlighted');
    });

    // Add highlight to zone seats
    this.seats
      .filter(seat => seat.zone === zone)
      .forEach(seat => {
        const seatElement = this.container.querySelector(`[data-seat-id="${seat.id}"]`);
        if (seatElement) {
          seatElement.classList.add('seat--highlighted');
        }
      });
  }

  /**
   * Clear all highlights
   */
  clearHighlights() {
    if (!this.container) return;

    this.container.querySelectorAll('.seat--highlighted').forEach(el => {
      el.classList.remove('seat--highlighted');
    });
  }

  /**
   * Get seat by ID
   * @param {string} seatId Seat ID
   * @returns {Object|null} Seat object or null
   */
  getSeatById(seatId) {
    return this.seats.find(s => s.id === seatId) || null;
  }
}

// Export class (not singleton, can create multiple instances)
export default SeatGrid;
