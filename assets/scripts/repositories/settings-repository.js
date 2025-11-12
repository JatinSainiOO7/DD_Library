/**
 * Settings Repository
 * Handles CRUD operations for settings in localStorage
 */

import storageManager from '../storage-manager.js';

class SettingsRepository {
  /**
   * Get a single setting by key
   * @param {string} key Setting key
   * @returns {Promise<any>} Setting value or null if not found
   */
  async get(key) {
    try {
      return storageManager.getSetting(key);
    } catch (error) {
      console.error('Error getting setting:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to get setting',
        details: error.message
      };
    }
  }

  /**
   * Set a single setting
   * @param {string} key Setting key
   * @param {any} value Setting value
   * @returns {Promise<boolean>} True if successful
   */
  async set(key, value) {
    try {
      storageManager.setSetting(key, value);
      console.log('Setting updated:', key);
      return true;
    } catch (error) {
      console.error('Error setting value:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to set setting',
        details: error.message
      };
    }
  }

  /**
   * Get all settings as an object
   * @returns {Promise<Object>} Object with all settings
   */
  async getAll() {
    try {
      return storageManager.getAllSettings();
    } catch (error) {
      console.error('Error getting all settings:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to get settings',
        details: error.message
      };
    }
  }

  /**
   * Update multiple settings at once
   * @param {Object} settings Object with key-value pairs
   * @returns {Promise<boolean>} True if successful
   */
  async updateAll(settings) {
    try {
      storageManager.updateSettings(settings);
      console.log('All settings updated');
      return true;
    } catch (error) {
      console.error('Error updating settings:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to update settings',
        details: error.message
      };
    }
  }
}

// Export singleton instance
const settingsRepository = new SettingsRepository();
export default settingsRepository;
