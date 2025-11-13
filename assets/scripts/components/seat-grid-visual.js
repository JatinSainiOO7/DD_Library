/**
 * Visual Seat Grid Component
 * Interactive grid visualization for seat selection and management
 */

class SeatGridVisual {
  constructor() {
    this.seats = [];
    this.selectedSeats = new Set();
    this.onSeatClick = null;
  }

  /**
   * Render the visual seat grid
   * @param {HTMLElement} container Container element
   * @param {Array} seats Array of seat objects
   * @param {Object} options Rendering options
   */
  render(container, seats, options = {}) {
    this.seats = seats;
    this.selectedSeats.clear();
    
    const {
      selectable = false,
      showLabels = true,
      showLegend = true,
      gridColumns = 10,
      onSeatClick = null
    } = options;
    
    this.onSeatClick = onSeatClick;
    
    container.innerHTML = '';
    container.className = 'seat-grid-visual';
    
    // Add legend
    if (showLegend) {
      const legend = this.createLegend();
      container.appendChild(legend);
    }
    
    // Group seats by row
    const seatsByRow = this.groupSeatsByRow(seats, gridColumns);
    
    // Create grid
    const grid = document.createElement('div');
    grid.className = 'seat-grid-visual__grid';
    grid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(${gridColumns}, 1fr);
      gap: 8px;
      padding: var(--spacing-lg);
      background: var(--color-background);
      border-radius: var(--border-radius-lg);
      max-width: 100%;
      overflow-x: auto;
    `;
    
    // Render seats
    const maxRow = Math.max(...seats.map(s => s.y));
    const maxCol = Math.max(...seats.map(s => s.x));
    
    for (let row = 0; row <= maxRow; row++) {
      for (let col = 0; col <= maxCol; col++) {
        const seat = seats.find(s => s.x === col && s.y === row);
        
        if (seat) {
          const seatEl = this.createSeatElement(seat, selectable, showLabels);
          grid.appendChild(seatEl);
        } else {
          // Empty space
          const empty = document.createElement('div');
          empty.className = 'seat-grid-visual__empty';
          empty.style.cssText = 'min-height: 60px;';
          grid.appendChild(empty);
        }
      }
    }
    
    container.appendChild(grid);
    
    // Add selection info if selectable
    if (selectable) {
      const selectionInfo = document.createElement('div');
      selectionInfo.id = 'selection-info';
      selectionInfo.style.cssText = 'margin-top: var(--spacing-md); padding: var(--spacing-md); background: var(--color-surface); border-radius: var(--border-radius-md); text-align: center;';
      selectionInfo.innerHTML = '<strong>Selected:</strong> <span id="selected-count">0</span> seat(s)';
      container.appendChild(selectionInfo);
    }
  }

  /**
   * Create seat element
   * @param {Object} seat Seat object
   * @param {boolean} selectable Whether seat is selectable
   * @param {boolean} showLabel Whether to show seat label
   * @returns {HTMLElement} Seat element
   */
  createSeatElement(seat, selectable, showLabel) {
    const seatEl = document.createElement('div');
    seatEl.className = `seat-grid-visual__seat seat-grid-visual__seat--${seat.status}`;
    seatEl.dataset.seatId = seat.id;
    seatEl.title = `${seat.label} - ${seat.status}`;
    
    // Base styles
    seatEl.style.cssText = `
      min-height: 60px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      cursor: ${selectable && seat.status === 'available' ? 'pointer' : 'default'};
      transition: all 0.2s ease;
      font-size: var(--font-size-sm);
      font-weight: 600;
      position: relative;
      border: 2px solid transparent;
    `;
    
    // Status-based styling
    switch(seat.status) {
      case 'available':
        seatEl.style.background = '#e8f5e9';
        seatEl.style.color = '#2e7d32';
        break;
      case 'reserved':
        seatEl.style.background = '#fff3e0';
        seatEl.style.color = '#f57c00';
        break;
      case 'occupied':
        seatEl.style.background = '#e3f2fd';
        seatEl.style.color = '#1976d2';
        break;
      case 'maintenance':
        seatEl.style.background = '#ffebee';
        seatEl.style.color = '#c62828';
        break;
    }
    
    // Icon
    const icon = document.createElement('div');
    icon.style.fontSize = '24px';
    icon.textContent = this.getSeatIcon(seat.status);
    seatEl.appendChild(icon);
    
    // Label
    if (showLabel) {
      const label = document.createElement('div');
      label.textContent = seat.label;
      label.style.marginTop = '4px';
      seatEl.appendChild(label);
    }
    
    // Custom name if occupied
    if (seat.customName && seat.status === 'occupied') {
      const customName = document.createElement('div');
      customName.textContent = `"${seat.customName}"`;
      customName.style.cssText = 'font-size: 0.7rem; font-style: italic; margin-top: 2px;';
      seatEl.appendChild(customName);
    }
    
    // Click handler
    if (selectable && seat.status === 'available') {
      seatEl.addEventListener('click', () => {
        this.toggleSeatSelection(seatEl, seat);
      });
      
      seatEl.addEventListener('mouseenter', () => {
        seatEl.style.transform = 'scale(1.05)';
        seatEl.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
      });
      
      seatEl.addEventListener('mouseleave', () => {
        if (!this.selectedSeats.has(seat.id)) {
          seatEl.style.transform = 'scale(1)';
          seatEl.style.boxShadow = 'none';
        }
      });
    }
    
    return seatEl;
  }

  /**
   * Get icon for seat status
   * @param {string} status Seat status
   * @returns {string} Icon emoji
   */
  getSeatIcon(status) {
    const icons = {
      available: '💺',
      reserved: '🔒',
      occupied: '👤',
      maintenance: '🔧'
    };
    return icons[status] || '💺';
  }

  /**
   * Toggle seat selection
   * @param {HTMLElement} seatEl Seat element
   * @param {Object} seat Seat object
   */
  toggleSeatSelection(seatEl, seat) {
    if (this.selectedSeats.has(seat.id)) {
      // Deselect
      this.selectedSeats.delete(seat.id);
      seatEl.style.borderColor = 'transparent';
      seatEl.style.transform = 'scale(1)';
      seatEl.style.boxShadow = 'none';
    } else {
      // Select
      this.selectedSeats.add(seat.id);
      seatEl.style.borderColor = '#2563eb';
      seatEl.style.transform = 'scale(1.05)';
      seatEl.style.boxShadow = '0 4px 12px rgba(37, 99, 235, 0.3)';
    }
    
    // Update selection count
    const countEl = document.getElementById('selected-count');
    if (countEl) {
      countEl.textContent = this.selectedSeats.size;
    }
    
    // Call callback
    if (this.onSeatClick) {
      this.onSeatClick(seat, this.selectedSeats.has(seat.id));
    }
  }

  /**
   * Create legend
   * @returns {HTMLElement} Legend element
   */
  createLegend() {
    const legend = document.createElement('div');
    legend.className = 'seat-grid-visual__legend';
    legend.style.cssText = `
      display: flex;
      gap: var(--spacing-lg);
      padding: var(--spacing-md);
      background: var(--color-surface);
      border-radius: var(--border-radius-md);
      margin-bottom: var(--spacing-lg);
      flex-wrap: wrap;
      justify-content: center;
    `;
    
    const statuses = [
      { status: 'available', label: 'Available', color: '#e8f5e9', textColor: '#2e7d32' },
      { status: 'reserved', label: 'Reserved', color: '#fff3e0', textColor: '#f57c00' },
      { status: 'occupied', label: 'Occupied', color: '#e3f2fd', textColor: '#1976d2' },
      { status: 'maintenance', label: 'Maintenance', color: '#ffebee', textColor: '#c62828' }
    ];
    
    statuses.forEach(({ status, label, color, textColor }) => {
      const item = document.createElement('div');
      item.style.cssText = 'display: flex; align-items: center; gap: 8px;';
      
      const box = document.createElement('div');
      box.style.cssText = `
        width: 24px;
        height: 24px;
        background: ${color};
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
      `;
      box.textContent = this.getSeatIcon(status);
      
      const text = document.createElement('span');
      text.textContent = label;
      text.style.cssText = `font-size: var(--font-size-sm); color: ${textColor}; font-weight: 600;`;
      
      item.appendChild(box);
      item.appendChild(text);
      legend.appendChild(item);
    });
    
    return legend;
  }

  /**
   * Group seats by row
   * @param {Array} seats Array of seats
   * @param {number} columns Number of columns
   * @returns {Object} Seats grouped by row
   */
  groupSeatsByRow(seats, columns) {
    const rows = {};
    seats.forEach(seat => {
      const row = Math.floor(seat.y);
      if (!rows[row]) {
        rows[row] = [];
      }
      rows[row].push(seat);
    });
    return rows;
  }

  /**
   * Get selected seat IDs
   * @returns {Array} Array of selected seat IDs
   */
  getSelectedSeats() {
    return Array.from(this.selectedSeats);
  }

  /**
   * Clear selection
   */
  clearSelection() {
    this.selectedSeats.clear();
    document.querySelectorAll('.seat-grid-visual__seat').forEach(el => {
      el.style.borderColor = 'transparent';
      el.style.transform = 'scale(1)';
      el.style.boxShadow = 'none';
    });
    
    const countEl = document.getElementById('selected-count');
    if (countEl) {
      countEl.textContent = '0';
    }
  }
}

export default SeatGridVisual;
