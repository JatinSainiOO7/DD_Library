/**
 * Authentication Service
 * Handles user registration, login, logout, and session management
 */

import userRepository from '../repositories/user-repository.js';

class AuthService {
  constructor() {
    this.currentUser = null;
    this.loadSession();
  }

  /**
   * Load session from sessionStorage
   */
  loadSession() {
    const sessionData = sessionStorage.getItem('currentUser');
    if (sessionData) {
      try {
        this.currentUser = JSON.parse(sessionData);
      } catch (error) {
        console.error('Error loading session:', error);
        sessionStorage.removeItem('currentUser');
      }
    }
  }

  /**
   * Save session to sessionStorage
   */
  saveSession() {
    if (this.currentUser) {
      sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
    } else {
      sessionStorage.removeItem('currentUser');
    }
  }

  /**
   * Register a new user
   * @param {string} username Username
   * @param {string} password Password (plaintext for demo)
   * @param {string} displayName Display name
   * @param {string} studentId Student ID (optional)
   * @param {string} department Department (optional)
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async register(username, password, displayName, studentId = null, department = null) {
    try {
      // Validate inputs
      if (!username || username.trim().length < 3) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Username must be at least 3 characters',
            details: 'Username is required and must be at least 3 characters long'
          }
        };
      }

      if (!password || password.length < 6) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Password must be at least 6 characters',
            details: 'Password is required and must be at least 6 characters long'
          }
        };
      }

      if (!displayName || displayName.trim().length === 0) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Display name is required',
            details: 'Please provide a display name'
          }
        };
      }

      // Check if username already exists
      const existingUser = await userRepository.findByUsername(username.trim());
      if (existingUser) {
        return {
          success: false,
          error: {
            code: 'AUTH_002',
            message: 'Username already exists',
            details: `The username "${username}" is already taken. Please choose a different username.`
          }
        };
      }

      // Create new user
      const userId = await userRepository.create({
        username: username.trim(),
        password: password, // Plaintext for demo - NOT SECURE!
        displayName: displayName.trim(),
        role: 'student',
        studentId: studentId ? studentId.trim() : null,
        department: department ? department.trim() : null,
        active: true
      });

      console.log('User registered successfully:', userId);

      return {
        success: true,
        data: { userId }
      };

    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Registration failed',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Login a user
   * @param {string} username Username
   * @param {string} password Password
   * @returns {Promise<Object>} Result object with success status and data/error
   */
  async login(username, password) {
    try {
      // Validate inputs
      if (!username || !password) {
        return {
          success: false,
          error: {
            code: 'VAL_001',
            message: 'Username and password are required',
            details: 'Please provide both username and password'
          }
        };
      }

      // Find user by username
      const user = await userRepository.findByUsername(username.trim());
      
      if (!user) {
        return {
          success: false,
          error: {
            code: 'AUTH_001',
            message: 'Invalid credentials',
            details: 'Username or password is incorrect'
          }
        };
      }

      // Check if user is active
      if (!user.active) {
        return {
          success: false,
          error: {
            code: 'AUTH_003',
            message: 'Account is inactive',
            details: 'Your account has been deactivated. Please contact an administrator.'
          }
        };
      }

      // Verify password (plaintext comparison for demo)
      if (user.password !== password) {
        return {
          success: false,
          error: {
            code: 'AUTH_001',
            message: 'Invalid credentials',
            details: 'Username or password is incorrect'
          }
        };
      }

      // Create session (exclude password from session)
      this.currentUser = {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        studentId: user.studentId,
        department: user.department
      };

      this.saveSession();

      console.log('User logged in:', this.currentUser.username);

      return {
        success: true,
        data: { user: this.currentUser }
      };

    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: {
          code: error.code || 'DB_001',
          message: error.message || 'Login failed',
          details: error.details || error.message
        }
      };
    }
  }

  /**
   * Logout the current user
   */
  logout() {
    console.log('User logged out:', this.currentUser?.username);
    this.currentUser = null;
    this.saveSession();
  }

  /**
   * Get the current logged-in user
   * @returns {Object|null} Current user or null if not logged in
   */
  getCurrentUser() {
    return this.currentUser;
  }

  /**
   * Check if a user is authenticated
   * @returns {boolean} True if user is logged in
   */
  isAuthenticated() {
    return this.currentUser !== null;
  }

  /**
   * Check if the current user has a specific role
   * @param {string} role Role to check (e.g., 'admin', 'owner', 'student')
   * @returns {boolean} True if user has the role
   */
  hasRole(role) {
    if (!this.currentUser) {
      return false;
    }
    return this.currentUser.role === role;
  }

  /**
   * Check if the current user is an admin (owner or admin role)
   * @returns {boolean} True if user is admin or owner
   */
  isAdmin() {
    if (!this.currentUser) {
      return false;
    }
    return this.currentUser.role === 'admin' || this.currentUser.role === 'owner';
  }

  /**
   * Update current user data in session
   * @param {Object} updates Fields to update
   */
  updateCurrentUser(updates) {
    if (this.currentUser) {
      this.currentUser = {
        ...this.currentUser,
        ...updates
      };
      this.saveSession();
    }
  }
}

// Export singleton instance
const authService = new AuthService();
export default authService;
