/**
 * Login Controller
 * Handles login and registration views and user interactions
 */

import authService from '../services/auth-service.js';
import { validateUsername, validatePassword, validateDisplayName } from '../utils/validation.js';
import { showToast, showError, clearErrors } from '../utils/dom-utils.js';

class LoginController {
  constructor() {
    this.container = null;
    this.currentView = 'login'; // 'login' or 'register'
  }

  /**
   * Initialize the login controller
   * @param {HTMLElement} container Container element
   */
  async init(container) {
    this.container = container;
    this.render();
  }

  /**
   * Render the login/registration view
   */
  render() {
    try {
      this.container.innerHTML = '';

      // Create main login container
      const loginContainer = document.createElement('div');
      loginContainer.className = 'login-container';

      // Create login card
      const card = document.createElement('div');
      card.className = 'login-card';

      // Add header
      const header = document.createElement('div');
      header.className = 'login-card__header';
      
      const title = document.createElement('h2');
      title.className = 'login-card__title';
      title.textContent = 'DD_Library';
      
      const subtitle = document.createElement('p');
      subtitle.className = 'login-card__subtitle';
      subtitle.textContent = this.currentView === 'login' ? 'Sign in to your account' : 'Create a new account';
      
      header.appendChild(title);
      header.appendChild(subtitle);
      card.appendChild(header);

      // Add form
      const form = this.currentView === 'login' ? this.createLoginForm() : this.createRegisterForm();
      card.appendChild(form);

      // Add toggle link
      const toggle = document.createElement('div');
      toggle.className = 'login-card__toggle';
      
      const toggleText = document.createElement('p');
      toggleText.textContent = this.currentView === 'login' 
        ? "Don't have an account? " 
        : "Already have an account? ";
      
      const toggleLink = document.createElement('a');
      toggleLink.href = '#';
      toggleLink.className = 'login-card__toggle-link';
      toggleLink.textContent = this.currentView === 'login' ? 'Register' : 'Sign in';
      toggleLink.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleView();
      });
      
      toggleText.appendChild(toggleLink);
      toggle.appendChild(toggleText);
      card.appendChild(toggle);

      loginContainer.appendChild(card);
      this.container.appendChild(loginContainer);
    } catch (error) {
      console.error('Error rendering login view:', error);
      this.container.innerHTML = '<div class="error-container"><p class="error">Failed to load login form. Please refresh the page.</p></div>';
    }
  }

  /**
   * Create login form
   * @returns {HTMLElement} Login form element
   */
  createLoginForm() {
    const form = document.createElement('form');
    form.className = 'login-form';
    form.setAttribute('aria-label', 'Login form');

    // Username field
    const usernameGroup = this.createFormGroup(
      'username',
      'Username',
      'text',
      'Enter your username',
      true
    );
    form.appendChild(usernameGroup);

    // Password field
    const passwordGroup = this.createFormGroup(
      'password',
      'Password',
      'password',
      'Enter your password',
      true
    );
    form.appendChild(passwordGroup);

    // Error container
    const errorContainer = document.createElement('div');
    errorContainer.className = 'form__errors';
    errorContainer.setAttribute('role', 'alert');
    errorContainer.setAttribute('aria-live', 'assertive');
    form.appendChild(errorContainer);

    // Submit button
    const submitButton = document.createElement('button');
    submitButton.type = 'submit';
    submitButton.className = 'btn btn--primary btn--block';
    submitButton.textContent = 'Sign In';
    form.appendChild(submitButton);

    // Demo credentials hint
    const hint = document.createElement('div');
    hint.className = 'login-form__hint';
    hint.innerHTML = `
      <p><strong>Demo Credentials:</strong></p>
      <p>Admin: <code>admin</code> / <code>admin123</code></p>
      <p>Student: <code>student1</code> / <code>pass123</code></p>
    `;
    form.appendChild(hint);

    // Add submit handler
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin(form);
    });

    return form;
  }

  /**
   * Create registration form
   * @returns {HTMLElement} Registration form element
   */
  createRegisterForm() {
    const form = document.createElement('form');
    form.className = 'login-form';
    form.setAttribute('aria-label', 'Registration form');

    // Username field
    const usernameGroup = this.createFormGroup(
      'username',
      'Username',
      'text',
      'Choose a username (min 3 characters)',
      true
    );
    form.appendChild(usernameGroup);

    // Display name field
    const displayNameGroup = this.createFormGroup(
      'displayName',
      'Display Name',
      'text',
      'Enter your full name',
      true
    );
    form.appendChild(displayNameGroup);

    // Password field
    const passwordGroup = this.createFormGroup(
      'password',
      'Password',
      'password',
      'Choose a password (min 6 characters)',
      true
    );
    
    // Add security warning to password field
    const passwordWarning = document.createElement('small');
    passwordWarning.className = 'form__warning';
    passwordWarning.innerHTML = '⚠️ <strong>Demo Only:</strong> Do not use a real password. Passwords are stored in plaintext.';
    passwordGroup.appendChild(passwordWarning);
    
    form.appendChild(passwordGroup);

    // Student ID field (optional)
    const studentIdGroup = this.createFormGroup(
      'studentId',
      'Student ID (Optional)',
      'text',
      'Enter your student ID',
      false
    );
    form.appendChild(studentIdGroup);

    // Department field (optional)
    const departmentGroup = this.createFormGroup(
      'department',
      'Department (Optional)',
      'text',
      'Enter your department',
      false
    );
    form.appendChild(departmentGroup);

    // Error container
    const errorContainer = document.createElement('div');
    errorContainer.className = 'form__errors';
    errorContainer.setAttribute('role', 'alert');
    errorContainer.setAttribute('aria-live', 'assertive');
    form.appendChild(errorContainer);

    // Submit button
    const submitButton = document.createElement('button');
    submitButton.type = 'submit';
    submitButton.className = 'btn btn--primary btn--block';
    submitButton.textContent = 'Create Account';
    form.appendChild(submitButton);

    // Add submit handler
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleRegister(form);
    });

    return form;
  }

  /**
   * Create a form group with label and input
   * @param {string} id Input ID
   * @param {string} label Label text
   * @param {string} type Input type
   * @param {string} placeholder Placeholder text
   * @param {boolean} required Whether field is required
   * @returns {HTMLElement} Form group element
   */
  createFormGroup(id, label, type, placeholder, required) {
    const group = document.createElement('div');
    group.className = 'form__group';

    const labelEl = document.createElement('label');
    labelEl.htmlFor = id;
    labelEl.className = 'form__label';
    labelEl.textContent = label;
    if (required) {
      const requiredSpan = document.createElement('span');
      requiredSpan.className = 'form__required';
      requiredSpan.textContent = ' *';
      requiredSpan.setAttribute('aria-label', 'required');
      labelEl.appendChild(requiredSpan);
    }

    const input = document.createElement('input');
    input.type = type;
    input.id = id;
    input.name = id;
    input.className = 'form__input';
    input.placeholder = placeholder;
    if (required) {
      input.required = true;
      input.setAttribute('aria-required', 'true');
    }

    group.appendChild(labelEl);
    group.appendChild(input);

    return group;
  }

  /**
   * Handle login form submission
   * @param {HTMLFormElement} form Login form
   */
  async handleLogin(form) {
    // Clear previous errors
    const errorContainer = form.querySelector('.form__errors');
    clearErrors(errorContainer);

    // Get form data
    const formData = new FormData(form);
    const username = formData.get('username');
    const password = formData.get('password');

    // Validate inputs
    if (!username || !password) {
      showError('Please enter both username and password', errorContainer);
      return;
    }

    // Disable submit button
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Signing in...';

    try {
      // Call auth service
      const result = await authService.login(username, password);

      if (result.success) {
        showToast('Login successful! Welcome back.', 'success');
        
        // Redirect based on role
        setTimeout(() => {
          this.redirectAfterLogin();
        }, 500);
      } else {
        showError(result.error.message, errorContainer);
        submitButton.disabled = false;
        submitButton.textContent = 'Sign In';
      }
    } catch (error) {
      console.error('Login error:', error);
      showError('An unexpected error occurred. Please try again.', errorContainer);
      submitButton.disabled = false;
      submitButton.textContent = 'Sign In';
    }
  }

  /**
   * Handle registration form submission
   * @param {HTMLFormElement} form Registration form
   */
  async handleRegister(form) {
    // Clear previous errors
    const errorContainer = form.querySelector('.form__errors');
    clearErrors(errorContainer);

    // Get form data
    const formData = new FormData(form);
    const username = formData.get('username');
    const displayName = formData.get('displayName');
    const password = formData.get('password');
    const studentId = formData.get('studentId') || null;
    const department = formData.get('department') || null;

    // Validate inputs
    const usernameValidation = validateUsername(username);
    if (!usernameValidation.valid) {
      showError(usernameValidation.error, errorContainer);
      return;
    }

    const displayNameValidation = validateDisplayName(displayName);
    if (!displayNameValidation.valid) {
      showError(displayNameValidation.error, errorContainer);
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      showError(passwordValidation.error, errorContainer);
      return;
    }

    // Disable submit button
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Creating account...';

    try {
      // Call auth service to register
      const registerResult = await authService.register(
        username,
        password,
        displayName,
        studentId,
        department
      );

      if (registerResult.success) {
        showToast('Account created successfully!', 'success');
        
        // Auto-login after registration
        const loginResult = await authService.login(username, password);
        
        if (loginResult.success) {
          showToast('Welcome! Redirecting to your dashboard...', 'success');
          setTimeout(() => {
            this.redirectAfterLogin();
          }, 1000);
        } else {
          // Registration succeeded but auto-login failed, switch to login view
          showToast('Please sign in with your new account', 'info');
          this.currentView = 'login';
          this.render();
        }
      } else {
        showError(registerResult.error.message, errorContainer);
        submitButton.disabled = false;
        submitButton.textContent = 'Create Account';
      }
    } catch (error) {
      console.error('Registration error:', error);
      showError('An unexpected error occurred. Please try again.', errorContainer);
      submitButton.disabled = false;
      submitButton.textContent = 'Create Account';
    }
  }

  /**
   * Toggle between login and registration views
   */
  toggleView() {
    this.currentView = this.currentView === 'login' ? 'register' : 'login';
    this.render();
  }

  /**
   * Redirect user after successful login based on role
   */
  redirectAfterLogin() {
    const user = authService.getCurrentUser();
    
    if (!user) {
      console.error('No user found after login');
      return;
    }

    // Dispatch custom event to notify app of login
    const event = new CustomEvent('userLoggedIn', { 
      detail: { user } 
    });
    window.dispatchEvent(event);
  }

  /**
   * Destroy the controller and clean up
   */
  destroy() {
    if (this.container) {
      this.container.innerHTML = '';
    }
  }
}

export default LoginController;
