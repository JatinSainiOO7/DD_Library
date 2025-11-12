/**
 * Database Manager
 * Handles IndexedDB initialization, schema creation, and first-run import
 */

const DB_NAME = 'LibrarySeatReservation';
const DB_VERSION = 1;

class DatabaseManager {
  constructor() {
    this.db = null;
  }

  /**
   * Initialize the IndexedDB database
   * Creates object stores and indexes on first run or version upgrade
   * @returns {Promise<IDBDatabase>} The database instance
   */
  async initDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Database failed to open:', request.error);
        reject({
          code: 'DB_001',
          message: 'Database connection failed',
          details: request.error
        });
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('Database opened successfully');
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        console.log('Database upgrade needed, creating object stores...');

        // Create users store
        if (!db.objectStoreNames.contains('users')) {
          const userStore = db.createObjectStore('users', { keyPath: 'id' });
          userStore.createIndex('username', 'username', { unique: true });
          userStore.createIndex('role', 'role', { unique: false });
          userStore.createIndex('active', 'active', { unique: false });
          console.log('Created users store with indexes');
        }

        // Create seats store
        if (!db.objectStoreNames.contains('seats')) {
          const seatStore = db.createObjectStore('seats', { keyPath: 'id' });
          seatStore.createIndex('status', 'status', { unique: false });
          seatStore.createIndex('zone', 'zone', { unique: false });
          console.log('Created seats store with indexes');
        }

        // Create reservations store
        if (!db.objectStoreNames.contains('reservations')) {
          const reservationStore = db.createObjectStore('reservations', { keyPath: 'id' });
          reservationStore.createIndex('userId', 'userId', { unique: false });
          reservationStore.createIndex('seatId', 'seatId', { unique: false });
          reservationStore.createIndex('status', 'status', { unique: false });
          reservationStore.createIndex('start', 'start', { unique: false });
          reservationStore.createIndex('end', 'end', { unique: false });
          // Compound indexes for efficient queries
          reservationStore.createIndex('seatId_start', ['seatId', 'start'], { unique: false });
          reservationStore.createIndex('userId_status', ['userId', 'status'], { unique: false });
          console.log('Created reservations store with indexes');
        }

        // Create settings store
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
          console.log('Created settings store');
        }

        // Create meta store
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
          console.log('Created meta store');
        }
      };
    });
  }

  /**
   * Check if this is the first run (data not yet imported)
   * @returns {Promise<boolean>} True if first run, false otherwise
   */
  async checkFirstRun() {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject({
          code: 'DB_001',
          message: 'Database not initialized',
          details: 'Call initDatabase() first'
        });
        return;
      }

      const transaction = this.db.transaction(['meta'], 'readonly');
      const store = transaction.objectStore('meta');
      const request = store.get('imported');

      request.onsuccess = () => {
        const result = request.result;
        const isFirstRun = !result || !result.value;
        console.log('First run check:', isFirstRun);
        resolve(isFirstRun);
      };

      request.onerror = () => {
        console.error('Error checking first run:', request.error);
        reject({
          code: 'DB_002',
          message: 'Transaction failed',
          details: request.error
        });
      };
    });
  }

  /**
   * Import initial data from database.json
   * @param {Object} jsonData The parsed JSON data
   * @returns {Promise<boolean>} True if import successful
   */
  async importInitialData(jsonData) {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject({
          code: 'DB_001',
          message: 'Database not initialized',
          details: 'Call initDatabase() first'
        });
        return;
      }

      console.log('Starting data import...');

      try {
        // Validate JSON structure
        if (!jsonData.users || !jsonData.seats || !jsonData.reservations || !jsonData.settings || !jsonData.meta) {
          throw new Error('Invalid JSON structure: missing required collections');
        }

        const transaction = this.db.transaction(
          ['users', 'seats', 'reservations', 'settings', 'meta'],
          'readwrite'
        );

        transaction.onerror = () => {
          console.error('Import transaction failed:', transaction.error);
          reject({
            code: 'DB_003',
            message: 'Import failed',
            details: transaction.error
          });
        };

        transaction.oncomplete = () => {
          console.log('Data import completed successfully');
          resolve(true);
        };

        // Import users
        const userStore = transaction.objectStore('users');
        jsonData.users.forEach(user => {
          userStore.add(user);
        });
        console.log(`Imported ${jsonData.users.length} users`);

        // Import seats
        const seatStore = transaction.objectStore('seats');
        jsonData.seats.forEach(seat => {
          seatStore.add(seat);
        });
        console.log(`Imported ${jsonData.seats.length} seats`);

        // Import reservations
        const reservationStore = transaction.objectStore('reservations');
        jsonData.reservations.forEach(reservation => {
          reservationStore.add(reservation);
        });
        console.log(`Imported ${jsonData.reservations.length} reservations`);

        // Import settings
        const settingsStore = transaction.objectStore('settings');
        Object.entries(jsonData.settings).forEach(([key, value]) => {
          settingsStore.add({ key, value });
        });
        console.log('Imported settings');

        // Set imported flag
        const metaStore = transaction.objectStore('meta');
        metaStore.add({
          key: 'imported',
          value: true,
          timestamp: new Date().toISOString()
        });
        console.log('Set imported flag');

      } catch (error) {
        console.error('Error during import:', error);
        reject({
          code: 'DB_003',
          message: 'Import failed',
          details: error.message
        });
      }
    });
  }

  /**
   * Get a transaction for one or more stores
   * @param {string|string[]} storeNames Store name(s)
   * @param {string} mode Transaction mode ('readonly' or 'readwrite')
   * @returns {IDBTransaction} The transaction
   */
  getTransaction(storeNames, mode = 'readonly') {
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    return this.db.transaction(storeNames, mode);
  }

  /**
   * Close the database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
      console.log('Database connection closed');
    }
  }

  /**
   * Delete the entire database (for reset functionality)
   * @returns {Promise<boolean>} True if deletion successful
   */
  static async deleteDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(DB_NAME);

      request.onsuccess = () => {
        console.log('Database deleted successfully');
        resolve(true);
      };

      request.onerror = () => {
        console.error('Failed to delete database:', request.error);
        reject({
          code: 'DB_002',
          message: 'Failed to delete database',
          details: request.error
        });
      };

      request.onblocked = () => {
        console.warn('Database deletion blocked - close all connections');
        reject({
          code: 'DB_002',
          message: 'Database deletion blocked',
          details: 'Close all database connections first'
        });
      };
    });
  }
}

// Export singleton instance
const dbManager = new DatabaseManager();
export default dbManager;
