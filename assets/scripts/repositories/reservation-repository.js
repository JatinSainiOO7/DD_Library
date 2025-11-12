/**
 * Reservation Repository
 * Handles CRUD operations for reservations in localStorage
 */

import storageManager from '../storage-manager.js';

class ReservationRepository {
  /**
   * Generate a unique ID for a new reservation
   * @returns {string} UUID-like string
   */
  generateId() {
    return 'res-' + Date.now() + '-' + Math.random().toString(36).substring(2, 11);
  }

  /**
   * Create a new reservation
   * @param {Object} reservationData Reservation data
   * @returns {Promise<string>} The new reservation ID
   */
  async create(reservationData) {
    try {
      const reservation = {
        id: this.generateId(),
        userId: reservationData.userId,
        seatId: reservationData.seatId,
        start: reservationData.start,
        end: reservationData.end,
        status: reservationData.status || 'pending',
        createdAt: new Date().toISOString(),
        checkInTime: reservationData.checkInTime || null,
        checkOutTime: reservationData.checkOutTime || null
      };

      storageManager.add('reservations', reservation);
      console.log('Reservation created:', reservation.id);
      
      return reservation.id;
    } catch (error) {
      console.error('Error creating reservation:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to create reservation',
        details: error.message
      };
    }
  }

  /**
   * Find a reservation by ID
   * @param {string} reservationId Reservation ID
   * @returns {Promise<Object|null>} Reservation object or null if not found
   */
  async findById(reservationId) {
    try {
      return storageManager.getById('reservations', reservationId);
    } catch (error) {
      console.error('Error finding reservation by ID:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find reservation',
        details: error.message
      };
    }
  }

  /**
   * Find reservations by user ID
   * @param {string} userId User ID
   * @returns {Promise<Array>} Array of reservation objects
   */
  async findByUserId(userId) {
    try {
      return storageManager.findBy('reservations', 'userId', userId);
    } catch (error) {
      console.error('Error finding reservations by user ID:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find reservations',
        details: error.message
      };
    }
  }

  /**
   * Find reservations by seat ID
   * @param {string} seatId Seat ID
   * @returns {Promise<Array>} Array of reservation objects
   */
  async findBySeatId(seatId) {
    try {
      return storageManager.findBy('reservations', 'seatId', seatId);
    } catch (error) {
      console.error('Error finding reservations by seat ID:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find reservations',
        details: error.message
      };
    }
  }

  /**
   * Find overlapping reservations for a seat and time range
   * @param {string} seatId Seat ID
   * @param {string} start Start time (ISO string)
   * @param {string} end End time (ISO string)
   * @returns {Promise<Array>} Array of overlapping reservation objects
   */
  async findOverlapping(seatId, start, end) {
    try {
      // Get all reservations for this seat
      const allReservations = await this.findBySeatId(seatId);
      
      // Filter for overlapping reservations
      // Overlap occurs when: start < existing.end AND end > existing.start
      // Only check active and pending reservations
      const overlapping = allReservations.filter(reservation => {
        if (reservation.status === 'completed' || 
            reservation.status === 'cancelled' || 
            reservation.status === 'no-show') {
          return false;
        }
        
        const startTime = new Date(start).getTime();
        const endTime = new Date(end).getTime();
        const resStart = new Date(reservation.start).getTime();
        const resEnd = new Date(reservation.end).getTime();
        
        return startTime < resEnd && endTime > resStart;
      });

      return overlapping;
    } catch (error) {
      console.error('Error finding overlapping reservations:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find overlapping reservations',
        details: error.message
      };
    }
  }

  /**
   * Find all pending reservations (for check-in eligibility)
   * @returns {Promise<Array>} Array of pending reservation objects
   */
  async findPendingCheckIns() {
    try {
      return storageManager.findBy('reservations', 'status', 'pending');
    } catch (error) {
      console.error('Error finding pending reservations:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find pending reservations',
        details: error.message
      };
    }
  }

  /**
   * Update a reservation
   * @param {string} reservationId Reservation ID
   * @param {Object} updates Fields to update
   * @returns {Promise<boolean>} True if successful
   */
  async update(reservationId, updates) {
    try {
      const existingReservation = await this.findById(reservationId);
      if (!existingReservation) {
        throw {
          code: 'VAL_001',
          message: 'Reservation not found',
          details: `No reservation with ID ${reservationId}`
        };
      }

      // Preserve creation date
      const updatesToApply = {
        ...updates,
        createdAt: existingReservation.createdAt
      };

      storageManager.update('reservations', reservationId, updatesToApply);
      console.log('Reservation updated:', reservationId);
      
      return true;
    } catch (error) {
      console.error('Error updating reservation:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to update reservation',
        details: error.message
      };
    }
  }

  /**
   * Delete a reservation
   * @param {string} reservationId Reservation ID
   * @returns {Promise<boolean>} True if successful
   */
  async delete(reservationId) {
    try {
      storageManager.delete('reservations', reservationId);
      console.log('Reservation deleted:', reservationId);
      return true;
    } catch (error) {
      console.error('Error deleting reservation:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to delete reservation',
        details: error.message
      };
    }
  }
}

// Export singleton instance
const reservationRepository = new ReservationRepository();
export default reservationRepository;
