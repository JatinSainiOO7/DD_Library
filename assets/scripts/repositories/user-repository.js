/**
 * User Repository
 * Handles CRUD operations for users in localStorage
 */

import storageManager from '../storage-manager.js';

class UserRepository {
  /**
   * Generate a unique ID for a new user
   * @returns {string} UUID-like string
   */
  generateId() {
    return 'user-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Create a new user
   * @param {Object} userData User data
   * @returns {Promise<string>} The new user ID
   */
  async create(userData) {
    try {
      const user = {
        id: this.generateId(),
        username: userData.username,
        displayName: userData.displayName,
        password: userData.password,
        role: userData.role || 'student',
        studentId: userData.studentId || null,
        department: userData.department || null,
        createdAt: new Date().toISOString(),
        active: userData.active !== undefined ? userData.active : true
      };

      storageManager.add('users', user);
      console.log('User created:', user.id);
      
      return user.id;
    } catch (error) {
      console.error('Error creating user:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to create user',
        details: error.message
      };
    }
  }

  /**
   * Find a user by ID
   * @param {string} userId User ID
   * @returns {Promise<Object|null>} User object or null if not found
   */
  async findById(userId) {
    try {
      return storageManager.getById('users', userId);
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find user',
        details: error.message
      };
    }
  }

  /**
   * Find a user by username
   * @param {string} username Username
   * @returns {Promise<Object|null>} User object or null if not found
   */
  async findByUsername(username) {
    try {
      const users = storageManager.findBy('users', 'username', username);
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      console.error('Error finding user by username:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to find user',
        details: error.message
      };
    }
  }

  /**
   * Find all users
   * @returns {Promise<Array>} Array of user objects
   */
  async findAll() {
    try {
      return storageManager.getCollection('users');
    } catch (error) {
      console.error('Error finding all users:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to retrieve users',
        details: error.message
      };
    }
  }

  /**
   * Update a user
   * @param {string} userId User ID
   * @param {Object} updates Fields to update
   * @returns {Promise<boolean>} True if successful
   */
  async update(userId, updates) {
    try {
      // First get the existing user
      const existingUser = await this.findById(userId);
      if (!existingUser) {
        throw {
          code: 'VAL_001',
          message: 'User not found',
          details: `No user with ID ${userId}`
        };
      }

      // Merge updates preserving creation date
      const updatesToApply = {
        ...updates,
        createdAt: existingUser.createdAt
      };

      storageManager.update('users', userId, updatesToApply);
      console.log('User updated:', userId);
      
      return true;
    } catch (error) {
      console.error('Error updating user:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to update user',
        details: error.message
      };
    }
  }

  /**
   * Delete a user
   * @param {string} userId User ID
   * @returns {Promise<boolean>} True if successful
   */
  async delete(userId) {
    try {
      storageManager.delete('users', userId);
      console.log('User deleted:', userId);
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw {
        code: 'STORAGE_002',
        message: 'Failed to delete user',
        details: error.message
      };
    }
  }
}

// Export singleton instance
const userRepository = new UserRepository();
export default userRepository;
