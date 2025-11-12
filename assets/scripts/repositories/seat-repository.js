/**
 * Seat Repository
 * Handles CRUD operations for seats in localStorage
 */

import storageManager from '../storage-manager.js';

class SeatRepository {
  /**
   * Generate a unique ID for a new seat
   * @returns {string} UUID-like string
   */
  generateId() {
    return 'seat-' + Date.now() + '-' + Math.random().toString(36).substring(2, 11);
  }

  /**
   * Create a new seat
   * @param {Object} seatData Seat data
   * @returns {Promise<string>} The new seat ID
   */
  async create(seatData) {
    try {
      const seat = {
        id: this.generateId(),
        label: seatData.label,
        zone: seatData.zone,
        x: seatData.x,
        y: seatData.y,
        status: seatData.status || 'available'
      };

      storageManager.add('seats', seat);
      console.log('Seat created:', seat.id);
      
      return seat.id;
    } catch (error) {
      console.error('Error creating seat:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to create seat',
        details: error.message
      };
    }
  }

  /**
   * Find a seat by ID
   * @param {string} seatId Seat ID
   * @returns {Promise<Object|null>} Seat object or null if not found
   */
  async findById(seatId) {
    try {
      return storageManager.getById('seats', seatId);
    } catch (error) {
      console.error('Error finding seat by ID:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find seat',
        details: error.message
      };
    }
  }

  /**
   * Find all seats
   * @returns {Promise<Array>} Array of seat objects
   */
  async findAll() {
    try {
      return storageManager.getCollection('seats');
    } catch (error) {
      console.error('Error finding all seats:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to retrieve seats',
        details: error.message
      };
    }
  }

  /**
   * Find seats by zone
   * @param {string} zone Zone name
   * @returns {Promise<Array>} Array of seat objects
   */
  async findByZone(zone) {
    try {
      return storageManager.findBy('seats', 'zone', zone);
    } catch (error) {
      console.error('Error finding seats by zone:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find seats by zone',
        details: error.message
      };
    }
  }

  /**
   * Update a seat
   * @param {string} seatId Seat ID
   * @param {Object} updates Fields to update
   * @returns {Promise<boolean>} True if successful
   */
  async update(seatId, updates) {
    try {
      const existingSeat = await this.findById(seatId);
      if (!existingSeat) {
        throw {
          code: 'VAL_001',
          message: 'Seat not found',
          details: `No seat with ID ${seatId}`
        };
      }

      storageManager.update('seats', seatId, updates);
      console.log('Seat updated:', seatId);
      
      return true;
    } catch (error) {
      console.error('Error updating seat:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to update seat',
        details: error.message
      };
    }
  }

  /**
   * Delete a seat
   * @param {string} seatId Seat ID
   * @returns {Promise<boolean>} True if successful
   */
  async delete(seatId) {
    try {
      storageManager.delete('seats', seatId);
      console.log('Seat deleted:', seatId);
      return true;
    } catch (error) {
      console.error('Error deleting seat:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to delete seat',
        details: error.message
      };
    }
  }
}

// Export singleton instance
const seatRepository = new SeatRepository();
export default seatRepository;
