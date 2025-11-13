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

  /**
   * Update seat custom name (for students to personalize their occupied seat)
   * @param {string} seatId Seat ID
   * @param {string} customName Custom name for the seat
   * @param {string} userId User ID (to verify ownership)
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async updateSeatCustomName(seatId, customName, userId) {
    try {
      // Get the seat
      const seat = await seatRepository.findById(seatId);
      
      if (!seat) {
        return {
          success: false,
          error: {
            code: 'SEAT_001',
            message: 'Seat not found',
            details: 'The specified seat does not exist'
          }
        };
      }

      // Check if user has an active reservation for this seat
      const reservations = await storageManager.findBy('reservations', 'userId', userId);
      const activeReservation = reservations.find(
        res => res.seatId === seatId && res.status === 'active'
      );

      if (!activeReservation) {
        return {
          success: false,
          error: {
            code: 'AUTH_004',
            message: 'Unauthorized',
            details: 'You can only set a custom name for your currently occupied seat'
          }
        };
      }

      // Validate custom name length
      if (customName && customName.length > 50) {
        return {
          success: false,
          error: {
            code: 'VAL_003',
            message: 'Custom name too long',
            details: 'Custom name must be 50 characters or less'
          }
        };
      }

      // Update seat with custom name and occupiedBy
      await seatRepository.update(seatId, {
        customName: customName || null,
        occupiedBy: userId
      });

      return {
        success: true,
        data: { seatId, customName }
      };

    } catch (error) {
      console.error('Update seat custom name error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to update seat custom name',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Get all approved (assigned) reservations awaiting check-in
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async getAssignedReservations() {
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

      // Get all approved reservations awaiting check-in
      const allReservations = storageManager.getCollection('reservations');
      const assignedReservations = allReservations.filter(
        res => res.status === 'pending' && res.approvedBy && res.paymentVerified
      );

      // Enrich with user and seat data
      const enrichedReservations = await Promise.all(
        assignedReservations.map(async (reservation) => {
          const user = storageManager.getById('users', reservation.userId);
          const seat = await seatRepository.findById(reservation.seatId);
          
          return {
            ...reservation,
            user,
            seat
          };
        })
      );

      return {
        success: true,
        data: { reservations: enrichedReservations }
      };

    } catch (error) {
      console.error('Get assigned reservations error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to get assigned reservations',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Get all reservations (for admin dashboard)
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async getPendingReservations() {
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

      // Get ALL reservations (pending, active, completed, etc.)
      const allReservations = storageManager.getCollection('reservations');
      const pendingReservations = allReservations; // Show all reservations

      // Enrich with user and seat data
      const enrichedReservations = await Promise.all(
        pendingReservations.map(async (reservation) => {
          const user = storageManager.getById('users', reservation.userId);
          const seat = await seatRepository.findById(reservation.seatId);
          
          return {
            ...reservation,
            user,
            seat
          };
        })
      );

      return {
        success: true,
        data: { reservations: enrichedReservations }
      };

    } catch (error) {
      console.error('Get pending reservations error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to get pending reservations',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Approve a pending reservation (verify payment and assign seat)
   * @param {string} reservationId Reservation ID
   * @param {boolean} paymentVerified Whether payment is verified
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async approveReservation(reservationId, paymentVerified = true) {
    try {
      console.log('approveReservation called with:', { reservationId, paymentVerified });
      
      if (!this.checkAdminPermission()) {
        console.log('Admin permission check failed');
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Unauthorized access',
            details: 'Admin permissions required'
          }
        };
      }

      // Get the reservation
      const reservation = storageManager.getById('reservations', reservationId);
      console.log('Found reservation:', reservation);
      
      if (!reservation) {
        console.log('Reservation not found');
        return {
          success: false,
          error: {
            code: 'RES_001',
            message: 'Reservation not found',
            details: 'The specified reservation does not exist'
          }
        };
      }

      if (reservation.status !== 'pending') {
        console.log('Invalid status:', reservation.status);
        return {
          success: false,
          error: {
            code: 'RES_004',
            message: 'Invalid reservation status',
            details: `Only pending reservations can be approved. Current status: ${reservation.status}`
          }
        };
      }
      
      // Check if already approved
      if (reservation.approvedBy) {
        console.log('Reservation already approved by:', reservation.approvedBy);
        return {
          success: false,
          error: {
            code: 'RES_005',
            message: 'Reservation already approved',
            details: 'This reservation has already been approved'
          }
        };
      }

      // Get current admin user
      const currentUser = authService.getCurrentUser();
      console.log('Current admin user:', currentUser);

      // Update reservation status
      console.log('Updating reservation...');
      storageManager.update('reservations', reservationId, {
        status: 'pending', // Still pending until student checks in
        paymentVerified: paymentVerified,
        approvedBy: currentUser.id,
        approvedAt: new Date().toISOString()
      });

      // Update seat status to reserved
      console.log('Updating seat status...');
      await seatRepository.update(reservation.seatId, { 
        status: 'reserved',
        occupiedBy: reservation.userId
      });

      // Update user payment status
      console.log('Updating user payment status...');
      storageManager.update('users', reservation.userId, {
        paymentStatus: paymentVerified ? 'paid' : 'pending',
        lastPaymentDate: paymentVerified ? new Date().toISOString() : null
      });

      console.log('Reservation approved successfully:', reservationId);

      return {
        success: true,
        data: { 
          reservationId,
          message: 'Reservation approved and seat assigned'
        }
      };

    } catch (error) {
      console.error('Approve reservation error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to approve reservation',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Reject a pending reservation
   * @param {string} reservationId Reservation ID
   * @param {string} reason Rejection reason
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async rejectReservation(reservationId, reason = '') {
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

      // Get the reservation
      const reservation = storageManager.getById('reservations', reservationId);
      
      if (!reservation) {
        return {
          success: false,
          error: {
            code: 'RES_001',
            message: 'Reservation not found',
            details: 'The specified reservation does not exist'
          }
        };
      }

      if (reservation.status !== 'pending') {
        return {
          success: false,
          error: {
            code: 'RES_004',
            message: 'Invalid reservation status',
            details: 'Only pending reservations can be rejected'
          }
        };
      }

      // Update reservation status to cancelled
      storageManager.update('reservations', reservationId, {
        status: 'cancelled',
        rejectionReason: reason,
        rejectedAt: new Date().toISOString()
      });

      console.log('Reservation rejected:', reservationId);

      return {
        success: true,
        data: { 
          reservationId,
          message: 'Reservation rejected'
        }
      };

    } catch (error) {
      console.error('Reject reservation error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to reject reservation',
          details: error.details || error.message
        }
      };
    }
  }
}

// Export singleton instance
const adminService = new AdminService();
export default adminService;
