/**
 * Storage Manager (localStorage-based)
 * Replaces IndexedDB with localStorage for simpler data persistence
 */

const STORAGE_KEY = 'LibrarySeatReservation';

class StorageManager {
  constructor() {
    this.data = null;
  }

  /**
   * Initialize the storage
   * @returns {Promise<boolean>} Success status
   */
  async initStorage() {
    try {
      console.log('Initializing localStorage...');
      
      // Try to load existing data
      const stored = localStorage.getItem(STORAGE_KEY);
      
      if (stored) {
        this.data = JSON.parse(stored);
        console.log('Loaded existing data from localStorage');
      } else {
        // Initialize empty structure
        this.data = {
          users: [],
          seats: [],
          reservations: [],
          settings: {},
          meta: {
            imported: false,
            importedAt: null
          }
        };
        this.save();
        console.log('Initialized empty data structure');
      }
      
      return true;
    } catch (error) {
      console.error('Storage initialization error:', error);
      throw {
        code: 'STORAGE_001',
        message: 'Storage initialization failed',
        details: error.message
      };
    }
  }

  /**
   * Check if this is the first run
   * @returns {Promise<boolean>} True if first run
   */
  async checkFirstRun() {
    try {
      if (!this.data) {
        await this.initStorage();
      }
      
      const isFirstRun = !this.data.meta.imported;
      console.log('First run check:', isFirstRun);
      return isFirstRun;
    } catch (error) {
      console.error('Error checking first run:', error);
      throw error;
    }
  }

  /**
   * Import initial data from database.json
   * @param {Object} jsonData The parsed JSON data
   * @returns {Promise<boolean>} True if import successful
   */
  async importInitialData(jsonData) {
    try {
      console.log('Starting data import...');

      // Validate JSON structure
      if (!jsonData.users || !jsonData.seats || !jsonData.reservations || !jsonData.settings) {
        throw new Error('Invalid JSON structure: missing required collections');
      }

      // Import data
      this.data = {
        users: jsonData.users || [],
        seats: jsonData.seats || [],
        reservations: jsonData.reservations || [],
        settings: jsonData.settings || {},
        meta: {
          imported: true,
          importedAt: new Date().toISOString()
        }
      };

      // Save to localStorage
      this.save();

      console.log('Data import completed successfully');
      console.log(`Imported ${this.data.users.length} users`);
      console.log(`Imported ${this.data.seats.length} seats`);
      console.log(`Imported ${this.data.reservations.length} reservations`);

      return true;
    } catch (error) {
      console.error('Import error:', error);
      throw {
        code: 'STORAGE_003',
        message: 'Import failed',
        details: error.message
      };
    }
  }

  /**
   * Save data to localStorage
   */
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (error) {
      console.error('Save error:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to save data',
        details: error.message
      };
    }
  }

  /**
   * Get all data from a collection
   * @param {string} collection Collection name
   * @returns {Array} Array of items
   */
  getCollection(collection) {
    if (!this.data || !this.data[collection]) {
      return [];
    }
    return [...this.data[collection]];
  }

  /**
   * Get a single item by ID
   * @param {string} collection Collection name
   * @param {string} id Item ID
   * @returns {Object|null} Item or null
   */
  getById(collection, id) {
    const items = this.getCollection(collection);
    return items.find(item => item.id === id) || null;
  }

  /**
   * Find items by field value
   * @param {string} collection Collection name
   * @param {string} field Field name
   * @param {any} value Field value
   * @returns {Array} Array of matching items
   */
  findBy(collection, field, value) {
    const items = this.getCollection(collection);
    return items.filter(item => item[field] === value);
  }

  /**
   * Add an item to a collection
   * @param {string} collection Collection name
   * @param {Object} item Item to add
   * @returns {string} Item ID
   */
  add(collection, item) {
    if (!this.data[collection]) {
      this.data[collection] = [];
    }
    
    this.data[collection].push(item);
    this.save();
    
    return item.id;
  }

  /**
   * Update an item in a collection
   * @param {string} collection Collection name
   * @param {string} id Item ID
   * @param {Object} updates Fields to update
   * @returns {boolean} Success status
   */
  update(collection, id, updates) {
    const items = this.data[collection];
    const index = items.findIndex(item => item.id === id);
    
    if (index === -1) {
      throw {
        code: 'STORAGE_004',
        message: 'Item not found',
        details: `No item with ID ${id} in ${collection}`
      };
    }
    
    // Merge updates
    items[index] = {
      ...items[index],
      ...updates,
      id: id // Ensure ID doesn't change
    };
    
    this.save();
    return true;
  }

  /**
   * Delete an item from a collection
   * @param {string} collection Collection name
   * @param {string} id Item ID
   * @returns {boolean} Success status
   */
  delete(collection, id) {
    const items = this.data[collection];
    const index = items.findIndex(item => item.id === id);
    
    if (index === -1) {
      throw {
        code: 'STORAGE_004',
        message: 'Item not found',
        details: `No item with ID ${id} in ${collection}`
      };
    }
    
    items.splice(index, 1);
    this.save();
    return true;
  }

  /**
   * Get a setting value
   * @param {string} key Setting key
   * @returns {any} Setting value
   */
  getSetting(key) {
    return this.data.settings[key] || null;
  }

  /**
   * Set a setting value
   * @param {string} key Setting key
   * @param {any} value Setting value
   */
  setSetting(key, value) {
    this.data.settings[key] = value;
    this.save();
  }

  /**
   * Get all settings
   * @returns {Object} All settings
   */
  getAllSettings() {
    return { ...this.data.settings };
  }

  /**
   * Update multiple settings
   * @param {Object} settings Settings object
   */
  updateSettings(settings) {
    this.data.settings = {
      ...this.data.settings,
      ...settings
    };
    this.save();
  }

  /**
   * Export all data
   * @returns {Object} All data
   */
  exportData() {
    return JSON.parse(JSON.stringify(this.data));
  }

  /**
   * Import data (replace all)
   * @param {Object} data Data to import
   */
  importData(data) {
    this.data = data;
    this.save();
  }

  /**
   * Clear all data
   */
  clear() {
    localStorage.removeItem(STORAGE_KEY);
    this.data = null;
  }

  /**
   * Reset to defaults
   */
  async reset() {
    this.clear();
    await this.initStorage();
  }
}

// Export singleton instance
const storageManager = new StorageManager();
export default storageManager;
