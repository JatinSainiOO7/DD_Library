/**
 * Admin Service
 * Handles admin operations including user management, seat management, settings, and data import/export
 */

import userRepository from '../repositories/user-repository.js';
import seatRepository from '../repositories/seat-repository.js';
import reservationRepository from '../repositories/reservation-repository.js';
import settingsRepository from '../repositories/settings-repository.js';
import storageManager from '../storage-manager.js';
import authService from './auth-service.js';

class AdminService {
  /**
   * Check if current user has admin permissions
   * @returns {boolean} True if user is admin
   */
  checkAdminPermission() {
    return authService.isAdmin();
  }

  /**
   * Get all users
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async getAllUsers() {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      const users = await userRepository.findAll();

      return {
        success: true,
        data: { users }
      };

    } catch (error) {
      console.error('Get all users error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to get users',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Update a user
   * @param {string} userId User ID
   * @param {Object} updates Fields to update
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async updateUser(userId, updates) {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Validate role if being updated
      if (updates.role && !['student', 'admin', 'owner'].includes(updates.role)) {
        return {
          success: false,
          error: {
            code: 'VAL_002',
            message: 'Invalid role',
            details: 'Role must be one of: student, admin, owner'
          }
        };
      }

      await userRepository.update(userId, updates);

      return {
        success: true,
        data: { userId }
      };

    } catch (error) {
      console.error('Update user error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to update user',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Get all seats
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async getAllSeats() {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      const seats = await seatRepository.findAll();

      return {
        success: true,
        data: { seats }
      };

    } catch (error) {
      console.error('Get all seats error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to get seats',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Create a new seat
   * @param {Object} seatData Seat data
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async createSeat(seatData) {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Validate required fields
      if (!seatData.label || !seatData.zone || seatData.x === undefined || seatData.y === undefined) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Missing required fields',
            details: 'Label, zone, x, and y coordinates are required'
          }
        };
      }

      const seatId = await seatRepository.create(seatData);

      return {
        success: true,
        data: { seatId }
      };

    } catch (error) {
      console.error('Create seat error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to create seat',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Update a seat
   * @param {string} seatId Seat ID
   * @param {Object} updates Fields to update
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async updateSeat(seatId, updates) {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Validate status if being updated
      if (updates.status && !['available', 'reserved', 'occupied', 'maintenance'].includes(updates.status)) {
        return {
          success: false,
          error: {
            code: 'VAL_002',
            message: 'Invalid status',
            details: 'Status must be one of: available, reserved, occupied, maintenance'
          }
        };
      }

      await seatRepository.update(seatId, updates);

      return {
        success: true,
        data: { seatId }
      };

    } catch (error) {
      console.error('Update seat error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to update seat',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Get all settings
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async getSettings() {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      const settings = await settingsRepository.getAll();

      return {
        success: true,
        data: { settings }
      };

    } catch (error) {
      console.error('Get settings error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to get settings',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Update settings
   * @param {Object} settingsData Settings to update
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async updateSettings(settingsData) {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Validate numeric values
      if (settingsData.gracePeriodMinutes !== undefined) {
        const value = Number(settingsData.gracePeriodMinutes);
        if (isNaN(value) || value <= 0) {
          return {
            success: false,
            error: {
              code: 'VAL_003',
              message: 'Invalid grace period',
              details: 'Grace period must be a positive number'
            }
          };
        }
      }

      if (settingsData.noShowTimeoutMinutes !== undefined) {
        const value = Number(settingsData.noShowTimeoutMinutes);
        if (isNaN(value) || value <= 0) {
          return {
            success: false,
            error: {
              code: 'VAL_003',
              message: 'Invalid no-show timeout',
              details: 'No-show timeout must be a positive number'
            }
          };
        }
      }

      if (settingsData.maxReservationHours !== undefined) {
        const value = Number(settingsData.maxReservationHours);
        if (isNaN(value) || value <= 0) {
          return {
            success: false,
            error: {
              code: 'VAL_003',
              message: 'Invalid max reservation hours',
              details: 'Max reservation hours must be a positive number'
            }
          };
        }
      }

      await settingsRepository.updateAll(settingsData);

      return {
        success: true,
        data: { settings: settingsData }
      };

    } catch (error) {
      console.error('Update settings error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to update settings',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Export database as JSON
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async exportDatabase() {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Get all data from storageManager
      const exportData = storageManager.exportData();

      // Create filename with current date
      const date = new Date().toISOString().split('T')[0];
      const filename = `library-db-${date}.json`;

      // Create blob and trigger download
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      console.log('Database exported:', filename);

      return {
        success: true,
        data: { filename }
      };

    } catch (error) {
      console.error('Export database error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to export database',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Import database from JSON file
   * @param {File} file JSON file
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async importDatabase(file) {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Read file
      const text = await file.text();
      const jsonData = JSON.parse(text);

      // Validate structure
      if (!jsonData.users || !jsonData.seats || !jsonData.reservations || !jsonData.settings) {
        return {
          success: false,
          error: {
            code: 'VAL_002',
            message: 'Invalid JSON structure',
            details: 'JSON file must contain users, seats, reservations, and settings'
          }
        };
      }

      // Import data using storageManager
      storageManager.importData(jsonData);

      console.log('Database imported successfully');

      return {
        success: true,
        data: { message: 'Database imported successfully' }
      };

    } catch (error) {
      console.error('Import database error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_003',
          message: error.message || 'Failed to import database',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Reset database to default values
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async resetDatabase() {
    try {
      if (!this.checkAdminPermission()) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Reset storage
      await storageManager.reset();

      // Load default data
      const response = await fetch('assets/data/database.json');
      const jsonData = await response.json();

      await storageManager.importInitialData(jsonData);

      console.log('Database reset to defaults');

      return {
        success: true,
        data: { message: 'Database reset successfully' }
      };

    } catch (error) {
      console.error('Reset database error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to reset database',
          details: error.details || error.message
        }
      };
    }
  }
}

// Export singleton instance
const adminService = new AdminService();
export default adminService;
