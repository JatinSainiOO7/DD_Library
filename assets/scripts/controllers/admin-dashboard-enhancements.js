/**
 * Admin Dashboard Enhancements
 * Additional methods for enhanced user management and seat grid visualization
 * To be integrated into AdminDashboardController
 */

/**
 * Enhanced User Management Rendering
 * Add this method to AdminDashboardController class
 */
export function renderUserManagementEnhanced(container) {
  container.innerHTML = '';

  const section = document.createElement('div');
  section.className = 'admin-section';

  const header = document.createElement('div');
  header.className = 'admin-section__header';
  
  const title = document.createElement('h2');
  title.textContent = 'User Management';
  header.appendChild(title);

  const headerActions = document.createElement('div');
  headerActions.style.display = 'flex';
  headerActions.style.gap = 'var(--spacing-sm)';
  
  const bulkButton = document.createElement('button');
  bulkButton.className = 'btn btn--secondary btn--small';
  bulkButton.innerHTML = '⚙️ Bulk Actions';
  bulkButton.addEventListener('click', () => this.handleBulkUserActions());
  headerActions.appendChild(bulkButton);
  
  const exportButton = document.createElement('button');
  exportButton.className = 'btn btn--secondary btn--small';
  exportButton.innerHTML = '📥 Export';
  exportButton.addEventListener('click', () => this.exportUsersToCSV());
  headerActions.appendChild(exportButton);
  
  header.appendChild(headerActions);
  section.appendChild(header);

  // Get users
  const result = await adminService.getAllUsers();
  
  if (!result.success) {
    showError(result.error.message);
    return;
  }

  const users = result.data.users;
  
  // Get all seats and reservations
  const seatsResult = await adminService.getAllSeats();
  const seats = seatsResult.success ? seatsResult.data.seats : [];
  const allReservations = storageManager.getCollection('reservations');

  // Add filter and search controls
  const controls = document.createElement('div');
  controls.style.cssText = 'display: flex; gap: var(--spacing-md); margin-bottom: var(--spacing-lg); flex-wrap: wrap; align-items: center;';
  
  controls.innerHTML = `
    <div style="flex: 1; min-width: 200px;">
      <input type="text" id="user-search" class="form__input" placeholder="🔍 Search by name, username, or ID..." style="margin: 0;">
    </div>
    <div>
      <select id="role-filter" class="form__input" style="margin: 0;">
        <option value="">All Roles</option>
        <option value="student">Student</option>
        <option value="admin">Admin</option>
        <option value="owner">Owner</option>
      </select>
    </div>
    <div>
      <select id="status-filter-user" class="form__input" style="margin: 0;">
        <option value="">All Status</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>
    </div>
    <div>
      <select id="payment-filter" class="form__input" style="margin: 0;">
        <option value="">All Payments</option>
        <option value="paid">Paid</option>
        <option value="pending">Pending</option>
        <option value="overdue">Overdue</option>
      </select>
    </div>
    <div>
      <select id="sort-users" class="form__input" style="margin: 0;">
        <option value="name-asc">Name (A-Z)</option>
        <option value="name-desc">Name (Z-A)</option>
        <option value="role-asc">Role</option>
        <option value="recent">Recently Added</option>
      </select>
    </div>
  `;
  
  section.appendChild(controls);

  // Stats
  const stats = document.createElement('div');
  stats.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: var(--spacing-md); margin-bottom: var(--spacing-lg);';
  
  const studentCount = users.filter(u => u.role === 'student').length;
  const adminCount = users.filter(u => u.role === 'admin' || u.role === 'owner').length;
  const activeCount = users.filter(u => u.active).length;
  const withSeatsCount = users.filter(u => {
    return allReservations.some(r => r.userId === u.id && r.status === 'active');
  }).length;
  
  stats.innerHTML = `
    <div style="padding: var(--spacing-md); background: #e3f2fd; border-radius: var(--border-radius-md); text-align: center;">
      <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #1976d2;">${studentCount}</div>
      <div style="font-size: var(--font-size-sm); color: #1976d2;">Students</div>
    </div>
    <div style="padding: var(--spacing-md); background: #fff3e0; border-radius: var(--border-radius-md); text-align: center;">
      <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #f57c00;">${adminCount}</div>
      <div style="font-size: var(--font-size-sm); color: #f57c00;">Admins</div>
    </div>
    <div style="padding: var(--spacing-md); background: #e8f5e9; border-radius: var(--border-radius-md); text-align: center;">
      <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #2e7d32;">${activeCount}</div>
      <div style="font-size: var(--font-size-sm); color: #2e7d32;">Active</div>
    </div>
    <div style="padding: var(--spacing-md); background: #f3e5f5; border-radius: var(--border-radius-md); text-align: center;">
      <div style="font-size: var(--font-size-2xl); font-weight: bold; color: #7b1fa2;">${withSeatsCount}</div>
      <div style="font-size: var(--font-size-sm); color: #7b1fa2;">With Seats</div>
    </div>
  `;
  section.appendChild(stats);

  // Create table
  const tableContainer = document.createElement('div');
  tableContainer.className = 'table-container';
  
  const table = document.createElement('table');
  table.className = 'table';
  table.id = 'users-table';
  
  // Table header
  const thead = document.createElement('thead');
  thead.innerHTML = `
    <tr>
      <th style="width: 40px;"><input type="checkbox" id="select-all-users" title="Select all"></th>
      <th>Name</th>
      <th>Username</th>
      <th>Role</th>
      <th>Student ID</th>
      <th>Seat</th>
      <th>Payment</th>
      <th>Status</th>
      <th>Actions</th>
    </tr>
  `;
  table.appendChild(thead);
  
  // Table body
  const tbody = document.createElement('tbody');
  tbody.id = 'users-tbody';
  
  this.allUsers = users;
  this.allSeats = seats;
  this.allReservations = allReservations;
  this.renderUserRows(tbody, users, seats, allReservations);
  
  table.appendChild(tbody);
  tableContainer.appendChild(table);
  section.appendChild(tableContainer);
  container.appendChild(section);
  
  // Setup filters
  this.setupUserFilters();
}

/**
 * Render user table rows
 */
export function renderUserRows(tbody, users, seats, allReservations) {
  tbody.innerHTML = '';
  
  users.forEach(user => {
    const activeReservation = allReservations.find(
      res => res.userId === user.id && res.status === 'active'
    );
    
    const occupiedSeat = activeReservation 
      ? seats.find(s => s.id === activeReservation.seatId)
      : null;
    
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="checkbox" class="user-checkbox" data-user-id="${user.id}"></td>
      <td><strong>${user.displayName}</strong></td>
      <td>${user.username}</td>
      <td><span class="badge badge--${user.role}">${user.role}</span></td>
      <td>${user.studentId || '-'}</td>
      <td>${occupiedSeat ? `<strong class="seat-label">${occupiedSeat.label}</strong>` : '<span class="text-muted">-</span>'}</td>
      <td>${user.paymentStatus ? `<span class="badge badge--payment-${user.paymentStatus}">${user.paymentStatus}</span>` : '-'}</td>
      <td><span class="badge badge--${user.active ? 'active' : 'inactive'}">${user.active ? 'Active' : 'Inactive'}</span></td>
      <td class="table__actions">
        <button class="btn btn--small btn--icon" data-action="edit" title="Edit user">✏️</button>
        <button class="btn btn--small btn--icon" data-action="view" title="View details">👁️</button>
        ${authService.hasRole('owner') && user.role !== 'owner' ? 
          `<button class="btn btn--small btn--icon btn--delete" data-action="delete" title="Delete user">🗑️</button>` 
          : ''}
      </td>
    `;
    
    const editBtn = row.querySelector('[data-action="edit"]');
    editBtn.addEventListener('click', () => this.handleEditUser(user));
    
    const viewBtn = row.querySelector('[data-action="view"]');
    viewBtn.addEventListener('click', () => this.handleViewUser(user, occupiedSeat, activeReservation));
    
    const deleteBtn = row.querySelector('[data-action="delete"]');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => this.handleDeleteUser(user));
    }
    
    tbody.appendChild(row);
  });
}

/**
 * Setup user filters
 */
export function setupUserFilters() {
  const searchInput = document.getElementById('user-search');
  const roleFilter = document.getElementById('role-filter');
  const statusFilter = document.getElementById('status-filter-user');
  const paymentFilter = document.getElementById('payment-filter');
  const sortSelect = document.getElementById('sort-users');
  const selectAllCheckbox = document.getElementById('select-all-users');
  
  const applyFilters = () => {
    let filtered = [...this.allUsers];
    
    // Search
    const searchTerm = searchInput.value.toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(user => 
        user.displayName.toLowerCase().includes(searchTerm) ||
        user.username.toLowerCase().includes(searchTerm) ||
        user.studentId?.toLowerCase().includes(searchTerm)
      );
    }
    
    // Role filter
    if (roleFilter.value) {
      filtered = filtered.filter(user => user.role === roleFilter.value);
    }
    
    // Status filter
    if (statusFilter.value) {
      const isActive = statusFilter.value === 'active';
      filtered = filtered.filter(user => user.active === isActive);
    }
    
    // Payment filter
    if (paymentFilter.value) {
      filtered = filtered.filter(user => user.paymentStatus === paymentFilter.value);
    }
    
    // Sort
    switch(sortSelect.value) {
      case 'name-asc':
        filtered.sort((a, b) => a.displayName.localeCompare(b.displayName));
        break;
      case 'name-desc':
        filtered.sort((a, b) => b.displayName.localeCompare(a.displayName));
        break;
      case 'role-asc':
        filtered.sort((a, b) => a.role.localeCompare(b.role));
        break;
      case 'recent':
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
    }
    
    const tbody = document.getElementById('users-tbody');
    this.renderUserRows(tbody, filtered, this.allSeats, this.allReservations);
  };
  
  searchInput.addEventListener('input', applyFilters);
  roleFilter.addEventListener('change', applyFilters);
  statusFilter.addEventListener('change', applyFilters);
  paymentFilter.addEventListener('change', applyFilters);
  sortSelect.addEventListener('change', applyFilters);
  
  if (selectAllCheckbox) {
    selectAllCheckbox.addEventListener('change', (e) => {
      const checkboxes = document.querySelectorAll('.user-checkbox');
      checkboxes.forEach(cb => cb.checked = e.target.checked);
    });
  }
}

// Additional helper methods would go here...
