/**
 * Reservation Service
 * Handles reservation business logic including creation, check-in, check-out, and no-show detection
 */

import reservationRepository from '../repositories/reservation-repository.js';
import seatRepository from '../repositories/seat-repository.js';
import settingsRepository from '../repositories/settings-repository.js';

class ReservationService {
  /**
   * Create a new reservation
   * @param {string} userId User ID
   * @param {string} seatId Seat ID
   * @param {string} start Start time (ISO string)
   * @param {string} end End time (ISO string)
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async createReservation(userId, seatId, start, end) {
    try {
      // Validate inputs
      if (!userId || !seatId || !start || !end) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Missing required fields',
            details: 'User ID, seat ID, start time, and end time are required'
          }
        };
      }

      // Validate time range
      const startTime = new Date(start);
      const endTime = new Date(end);
      
      if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
        return {
          success: false,
          error: {
            code: 'VAL_002',
            message: 'Invalid date format',
            details: 'Start and end times must be valid ISO date strings'
          }
        };
      }

      if (endTime <= startTime) {
        return {
          success: false,
          error: {
            code: 'VAL_003',
            message: 'Invalid time range',
            details: 'End time must be after start time'
          }
        };
      }

      // Check if seat exists
      const seat = await seatRepository.findById(seatId);
      if (!seat) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Seat not found',
            details: `No seat found with ID ${seatId}`
          }
        };
      }

      // Check if seat is under maintenance
      if (seat.status === 'maintenance') {
        return {
          success: false,
          error: {
            code: 'RES_001',
            message: 'Seat not available',
            details: 'This seat is currently under maintenance'
          }
        };
      }

      // Check if user already has an active or pending reservation
      const userReservations = await reservationRepository.findByUserId(userId);
      const existingReservation = userReservations.find(
        res => res.status === 'active' || res.status === 'pending'
      );

      if (existingReservation) {
        return {
          success: false,
          error: {
            code: 'RES_003',
            message: 'Already have a reservation',
            details: 'You can only have one seat at a time. Please complete or cancel your existing reservation first.'
          }
        };
      }

      // Check for overlapping reservations
      const overlapping = await reservationRepository.findOverlapping(seatId, start, end);
      
      if (overlapping.length > 0) {
        const conflict = overlapping[0];
        return {
          success: false,
          error: {
            code: 'RES_002',
            message: 'Overlapping reservation',
            details: `This seat is already reserved from ${new Date(conflict.start).toLocaleString()} to ${new Date(conflict.end).toLocaleString()}`
          }
        };
      }

      // Create the reservation with pending status (awaiting admin approval)
      const reservationId = await reservationRepository.create({
        userId,
        seatId,
        start,
        end,
        status: 'pending',
        paymentVerified: false,
        approvedBy: null,
        approvedAt: null
      });

      // Note: Seat status is NOT updated until admin approves the reservation

      console.log('Reservation request created (pending approval):', reservationId);

      return {
        success: true,
        data: { 
          reservationId,
          message: 'Reservation request submitted. Awaiting admin approval and payment verification.'
        }
      };

    } catch (error) {
      console.error('Create reservation error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to create reservation',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Check in to a reservation
   * @param {string} reservationId Reservation ID
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async checkIn(reservationId) {
    try {
      // Get the reservation
      const reservation = await reservationRepository.findById(reservationId);
      
      if (!reservation) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Reservation not found',
            details: `No reservation found with ID ${reservationId}`
          }
        };
      }

      // Check if reservation is pending
      if (reservation.status !== 'pending') {
        return {
          success: false,
          error: {
            code: 'RES_005',
            message: 'Invalid reservation status',
            details: `Cannot check in to a reservation with status "${reservation.status}"`
          }
        };
      }

      // Check if within grace period
      const now = new Date();
      const startTime = new Date(reservation.start);
      const gracePeriod = await settingsRepository.get('gracePeriodMinutes') || 10;
      const graceEndTime = new Date(startTime.getTime() + gracePeriod * 60 * 1000);

      if (now > graceEndTime) {
        return {
          success: false,
          error: {
            code: 'RES_004',
            message: 'Outside grace period',
            details: `Check-in period has expired. You must check in within ${gracePeriod} minutes of your reservation start time.`
          }
        };
      }

      // Update reservation status to active
      await reservationRepository.update(reservationId, {
        status: 'active',
        checkInTime: now.toISOString()
      });

      // Update seat status to occupied
      await seatRepository.update(reservation.seatId, { status: 'occupied' });

      console.log('Checked in to reservation:', reservationId);

      return {
        success: true,
        data: { reservationId, checkInTime: now.toISOString() }
      };

    } catch (error) {
      console.error('Check-in error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to check in',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Check out from a reservation
   * @param {string} reservationId Reservation ID
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async checkOut(reservationId) {
    try {
      // Get the reservation
      const reservation = await reservationRepository.findById(reservationId);
      
      if (!reservation) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Reservation not found',
            details: `No reservation found with ID ${reservationId}`
          }
        };
      }

      // Check if reservation is active
      if (reservation.status !== 'active') {
        return {
          success: false,
          error: {
            code: 'RES_005',
            message: 'Invalid reservation status',
            details: `Cannot check out from a reservation with status "${reservation.status}"`
          }
        };
      }

      const now = new Date();

      // Update reservation status to completed
      await reservationRepository.update(reservationId, {
        status: 'completed',
        checkOutTime: now.toISOString()
      });

      // Update seat status to available
      await seatRepository.update(reservation.seatId, { status: 'available' });

      console.log('Checked out from reservation:', reservationId);

      return {
        success: true,
        data: { reservationId, checkOutTime: now.toISOString() }
      };

    } catch (error) {
      console.error('Check-out error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to check out',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Get all reservations for a user, sorted by start time descending
   * @param {string} userId User ID
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async getUserReservations(userId) {
    try {
      const reservations = await reservationRepository.findByUserId(userId);
      
      // Sort by start time descending (most recent first)
      reservations.sort((a, b) => {
        return new Date(b.start) - new Date(a.start);
      });

      // Fetch seat details for each reservation
      const reservationsWithSeats = await Promise.all(
        reservations.map(async (reservation) => {
          const seat = await seatRepository.findById(reservation.seatId);
          return {
            ...reservation,
            seat: seat || null
          };
        })
      );

      return {
        success: true,
        data: { reservations: reservationsWithSeats }
      };

    } catch (error) {
      console.error('Get user reservations error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to get reservations',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Check for no-shows and mark them
   * This should be called periodically (e.g., every 60 seconds)
   * @returns {Promise<Object>} Result object with count of marked no-shows
   */
  async checkForNoShows() {
    try {
      const pendingReservations = await reservationRepository.findPendingCheckIns();
      const gracePeriod = await settingsRepository.get('gracePeriodMinutes') || 10;
      const now = new Date();
      let noShowCount = 0;

      for (const reservation of pendingReservations) {
        const startTime = new Date(reservation.start);
        const cutoffTime = new Date(startTime.getTime() + gracePeriod * 60 * 1000);

        // If current time is past the cutoff, mark as no-show
        if (now > cutoffTime) {
          await reservationRepository.update(reservation.id, {
            status: 'no-show'
          });

          // Update seat status to available
          await seatRepository.update(reservation.seatId, { status: 'available' });

          noShowCount++;
          console.log('Marked reservation as no-show:', reservation.id);
        }
      }

      return {
        success: true,
        data: { noShowCount }
      };

    } catch (error) {
      console.error('Check no-shows error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to check for no-shows',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Cancel a reservation
   * @param {string} reservationId Reservation ID
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async cancelReservation(reservationId) {
    try {
      const reservation = await reservationRepository.findById(reservationId);
      
      if (!reservation) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Reservation not found',
            details: `No reservation found with ID ${reservationId}`
          }
        };
      }

      // Can only cancel pending reservations
      if (reservation.status !== 'pending') {
        return {
          success: false,
          error: {
            code: 'RES_005',
            message: 'Cannot cancel reservation',
            details: `Can only cancel pending reservations. Current status: ${reservation.status}`
          }
        };
      }

      // Update reservation status to cancelled
      await reservationRepository.update(reservationId, {
        status: 'cancelled'
      });

      // Update seat status to available
      await seatRepository.update(reservation.seatId, { status: 'available' });

      console.log('Reservation cancelled:', reservationId);

      return {
        success: true,
        data: { reservationId }
      };

    } catch (error) {
      console.error('Cancel reservation error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Failed to cancel reservation',
          details: error.details || error.message
        }
      };
     }
  }
}

// Export singleton instance
const reservationService = new ReservationService();
export default reservationService;
