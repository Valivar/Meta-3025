document.addEventListener('DOMContentLoaded', function() {
    // Initialize DataTable with proper configuration
    const usersTable = $('#users-table').DataTable({
        processing: true,
        serverSide: false,
        ajax: {
            url: '/api/users',
            type: 'GET',
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
            },
            dataSrc: function(json) {
                if (json.data) {
                    return json.data;
                } else if (Array.isArray(json)) {
                    return json;
                }
                return [];
            },
            error: function(xhr, error, thrown) {
                console.error('DataTables AJAX error:', xhr, error, thrown);
                let errorMessage = 'Failed to load user data';
                if (xhr.responseJSON && xhr.responseJSON.error) {
                    errorMessage = xhr.responseJSON.error;
                }
                $('#users-table_processing').html(
                    `<div class="alert alert-danger">${errorMessage}</div>`
                );
            }
        },
        columns: [
            { 
                data: 'name',
                defaultContent: ''
            },
            { 
                data: 'email',
                defaultContent: '' 
            },
            { 
                data: 'department',
                defaultContent: '',
                render: function(data, type, row) {
                    return data || 'N/A';
                }
            },
            { 
                data: 'manager',
                defaultContent: '',
                render: function(data, type, row) {
                    if (type === 'display') {
                        return data ? data.name : 'N/A';
                    }
                    return data ? data.name : '';
                }
            },
            { 
                data: 'is_active',
                render: function(data, type, row) {
                    if (type === 'display') {
                        const statusText = data ? 'Active' : 'Inactive';
                        const statusClass = data ? 'text-success' : 'text-danger';
                        return `<div class="d-flex align-items-center">
                            <label class="switch me-2">
                                <input type="checkbox" class="user-status" data-id="${row.id}" ${data ? 'checked' : ''}>
                                <span class="slider round"></span>
                            </label>
                            <span class="${statusClass}">${statusText}</span>
                        </div>`;
                    }
                    return data;
                }
            },
            { 
                data: null,
                render: function(data, type, row) {
                    if (type === 'display') {
                        return `<div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary reset-password-btn" data-id="${row.id}">
                                <i class="fas fa-key"></i> Reset
                            </button>
                            <button class="btn btn-sm btn-outline-secondary edit-user-btn" data-id="${row.id}">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-sm btn-outline-info access-control-btn" data-id="${row.id}">
                                <i class="fas fa-user-shield"></i> Access
                            </button>
                        </div>`;
                    }
                    return null;
                },
                orderable: false
            }
        ],
        language: {
            processing: '<div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div>',
            zeroRecords: 'No users found',
            emptyTable: 'No users available in the system',
            info: 'Showing _START_ to _END_ of _TOTAL_ users',
            infoEmpty: 'No users to show',
            infoFiltered: '(filtered from _MAX_ total users)'
        }
    });

    // Department Management Tab
    const departmentTable = $('#departments-table').DataTable({
        processing: true,
        serverSide: false,
        ajax: {
            url: '/api/departments',
            type: 'GET',
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
            },
            dataSrc: function(json) {
                if (json.data) return json.data;
                return [];
            }
        },
        columns: [
            { data: 'name' },
            { data: 'description' },
            {
                data: null,
                render: function(data, type, row) {
                    if (type === 'display') {
                        return `<div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary edit-dept-btn" data-id="${row.id}">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-sm btn-outline-danger delete-dept-btn" data-id="${row.id}">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>`;
                    }
                    return null;
                },
                orderable: false
            }
        ]
    });

    // Manager Management Tab
    const managersTable = $('#managers-table').DataTable({
        processing: true,
        serverSide: false,
        ajax: {
            url: '/api/managers',
            type: 'GET',
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
            },
            dataSrc: function(json) {
                if (json.data) return json.data;
                return [];
            }
        },
        columns: [
            { data: 'name' },
            { data: 'email' },
            { data: 'phone' },
            { 
                data: 'department_name',
                defaultContent: '',
                render: function(data, type, row) {
                    return data || 'N/A';
                }
            },
            { 
                data: 'is_active',
                render: function(data, type, row) {
                    if (type === 'display') {
                        const statusText = data ? 'Active' : 'Inactive';
                        const statusClass = data ? 'text-success' : 'text-danger';
                        return `<div class="d-flex align-items-center">
                            <label class="switch me-2">
                                <input type="checkbox" class="manager-status" data-id="${row.id}" ${data ? 'checked' : ''}>
                                <span class="slider round"></span>
                            </label>
                            <span class="${statusClass}">${statusText}</span>
                        </div>`;
                    }
                    return data;
                }
            },
            {
                data: null,
                render: function(data, type, row) {
                    if (type === 'display') {
                        return `<div class="btn-group">
                            <button class="btn btn-sm btn-outline-danger delete-manager-btn" data-id="${row.id}">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>`;
                    }
                    return null;
                },
                orderable: false
            }
        ]
    });

    // Access Control Modal
    const accessModalHtml = `
    <div id="access-modal" class="modal">
        <div class="modal-content" style="max-width: 800px;">
            <div class="modal-header">
                <h3 id="access-modal-title">Manage Access Control</h3>
                <span class="close-modal">&times;</span>
            </div>
            <div class="modal-body">
                <div class="access-control-container">
                    <table class="access-control-table">
                        <thead>
                            <tr>
                                <th>Section</th>
                                <th class="text-center">View</th>
                                <th class="text-center">Edit</th>
                            </tr>
                        </thead>
                        <tbody id="access-control-body">
                            <!-- Sections will be loaded here -->
                        </tbody>
                    </table>
                </div>
                <div id="access-status" class="status-message"></div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-outline close-modal">Cancel</button>
                <button class="btn btn-primary" id="save-access-btn">Save Access</button>
            </div>
        </div>
    </div>
    `;
    $(accessModalHtml).appendTo('body');

    // Tab switching
    $('.user-management-tab').on('click', function() {
        $('.user-management-tab').removeClass('active');
        $(this).addClass('active');
        $('.user-management-content').hide();
        $($(this).data('target')).show();
        
        if ($(this).data('target') === '#departments-tab') {
            departmentTable.ajax.reload();
        } else if ($(this).data('target') === '#managers-tab') {
            managersTable.ajax.reload();
        } else {
            usersTable.ajax.reload();
        }
    });

    // Modal close handlers
    $('.close-modal').on('click', function() {
        $(this).closest('.modal').hide();
    });

    // Close modal when clicking outside
    $(window).on('click', function(event) {
        if ($(event.target).hasClass('modal')) {
            $(event.target).hide();
        }
    });

    // Add Department Modal
    $('#add-department-btn').on('click', function() {
        $('#department-modal').show();
        $('#department-form')[0].reset();
        $('#department-id').val('');
        $('#department-status').empty();
    });

    // Save Department
    $('#save-department-btn').on('click', async function() {
        const id = $('#department-id').val();
        const name = $('#department-name').val().trim();
        const description = $('#department-description').val().trim();

        if (!name) {
            showStatus('Department name is required', 'error', $('#department-status'));
            return;
        }

        try {
            const url = id ? `/api/departments/${id}` : '/api/departments';
            const method = id ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                },
                body: JSON.stringify({ name, description })
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            showStatus('Department saved successfully', 'success', $('#department-status'));
            departmentTable.ajax.reload();
            setTimeout(() => $('#department-modal').hide(), 1500);
        } catch (error) {
            showStatus(error.message, 'error', $('#department-status'));
            console.error('Error:', error);
        }
    });

    // Edit Department
    $('#departments-table').on('click', '.edit-dept-btn', async function() {
        const deptId = $(this).data('id');
        try {
            const response = await fetch(`/api/departments/${deptId}`, {
                headers: {
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch department');
            }
            
            const dept = await response.json();
            $('#department-id').val(dept.id);
            $('#department-name').val(dept.name);
            $('#department-description').val(dept.description);
            $('#department-modal').show();
            $('#department-status').empty();
        } catch (error) {
            showStatus(error.message, 'error', $('#departments-status'));
        }
    });

    // Delete Department
    $('#departments-table').on('click', '.delete-dept-btn', async function() {
        const deptId = $(this).data('id');
        if (confirm('Are you sure you want to delete this department?')) {
            try {
                const response = await fetch(`/api/departments/${deptId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                    }
                });
                
                if (!response.ok) {
                    throw new Error('Failed to delete department');
                }
                
                showStatus('Department deleted successfully', 'success', $('#departments-status'));
                departmentTable.ajax.reload();
            } catch (error) {
                showStatus(error.message, 'error', $('#departments-status'));
            }
        }
    });

    // Add Manager Modal
    $('#add-manager-btn').on('click', function() {
        $('#manager-modal').show();
        $('#manager-modal-title').text('Add New Manager');
        $('#manager-form')[0].reset();
        $('#manager-id').val('');
        $('#manager-status').empty();
        loadDepartmentsForManager();
    });

    // Save Manager
    $('#save-manager-btn').on('click', async function() {
        const id = $('#manager-id').val();
        const name = $('#manager-name').val().trim();
        const email = $('#manager-email').val().trim();
        const phone = $('#manager-phone').val().trim();
        const department_id = $('#manager-department').val();
        const password = $('#manager-password').val();
        const confirmPassword = $('#manager-confirm-password').val();

        // Validation
        if (!name || !email || !department_id || !password) {
            showStatus('Name, email, department and password are required', 'error', $('#manager-status'));
            return;
        }

        if (password !== confirmPassword) {
            showStatus('Passwords do not match', 'error', $('#manager-status'));
            return;
        }

        if (password.length < 8) {
            showStatus('Password must be at least 8 characters', 'error', $('#manager-status'));
            return;
        }

        // Basic email validation
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showStatus('Please enter a valid email address', 'error', $('#manager-status'));
            return;
        }

        try {
            const managerData = {
                name,
                email,
                phone,
                department_id,
                password
            };

            const response = await fetch('/api/managers', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                },
                body: JSON.stringify(managerData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save manager');
            }

            showStatus('Manager created successfully', 'success', $('#manager-status'));
            managersTable.ajax.reload();
            setTimeout(() => $('#manager-modal').hide(), 1500);
        } catch (error) {
            showStatus(error.message, 'error', $('#manager-status'));
            console.error('Error:', error);
        }
    });

    // Delete Manager
    $('#managers-table').on('click', '.delete-manager-btn', async function() {
        const managerId = $(this).data('id');
        if (confirm('Are you sure you want to delete this manager?')) {
            try {
                const response = await fetch(`/api/managers/${managerId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                    }
                });
                
                if (!response.ok) {
                    throw new Error('Failed to delete manager');
                }
                
                showStatus('Manager deleted successfully', 'success', $('#user-management-status'));
                managersTable.ajax.reload();
            } catch (error) {
                showStatus(error.message, 'error', $('#user-management-status'));
            }
        }
    });

    // Manager status toggle handler
    $('#managers-table').on('change', '.manager-status', async function() {
        const managerId = $(this).data('id');
        const isActive = $(this).is(':checked');
        const $row = $(this).closest('tr');
        const $statusText = $row.find('.text-success, .text-danger');

        // Update UI immediately for better responsiveness
        if (isActive) {
            $statusText.removeClass('text-danger').addClass('text-success').text('Active');
        } else {
            $statusText.removeClass('text-success').addClass('text-danger').text('Inactive');
        }

        try {
            const response = await fetch(`/api/managers/${managerId}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                },
                body: JSON.stringify({ is_active: isActive })
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            showStatus('Manager status updated successfully', 'success', $('#user-management-status'));
        } catch (error) {
            console.error('Error updating manager status:', error);
            // Revert UI changes if API call fails
            $(this).prop('checked', !isActive);
            if (isActive) {
                $statusText.removeClass('text-success').addClass('text-danger').text('Inactive');
            } else {
                $statusText.removeClass('text-danger').addClass('text-success').text('Active');
            }
            showStatus('Failed to update manager status', 'error', $('#user-management-status'));
        }
    });

    // Add User Modal
    $('#add-user-btn').on('click', function() {
        $('#user-modal').show();
        $('#user-modal-title').text('Add New User');
        $('#user-form')[0].reset();
        $('#user-id').val('');
        $('#user-status').empty();
        loadDepartmentsForUser();
    });

    // Edit User
    $('#users-table').on('click', '.edit-user-btn', async function() {
        const userId = $(this).data('id');
        try {
            const response = await fetch(`/api/users/${userId}`, {
                headers: {
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch user');
            }
            
            const user = await response.json();
            $('#user-modal-title').text('Edit User');
            $('#user-id').val(user.id);
            $('#user-name').val(user.name);
            $('#user-email').val(user.email);
            $('#user-department').val(user.department);
            
            // Load manager for this user
            const managerResponse = await fetch(`/api/users/${userId}/manager`, {
                headers: {
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                }
            });
            
            if (managerResponse.ok) {
                const managerData = await managerResponse.json();
                if (managerData.data) {
                    $('#user-manager').val(managerData.data.id);
                }
            }
            
            // Load departments and managers
            await loadDepartmentsForUser();
            await loadManagersForDepartment(user.department);
            
            // Show/hide manager field based on department
            toggleManagerField(user.department);
            
            $('#user-modal').show();
            $('#user-status').empty();
        } catch (error) {
            showStatus(error.message, 'error', $('#user-management-status'));
        }
    });

    // Department change handler to load managers
    $('#user-department').on('change', function() {
        const department = $(this).val();
        toggleManagerField(department);
        if (department && department !== 'CFO' && department !== 'Admin') {
            loadManagersForDepartment(department);
        }
    });

    function toggleManagerField(department) {
        if (department === 'CFO' || department === 'Admin') {
            $('#manager-field-container').hide();
        } else {
            $('#manager-field-container').show();
        }
    }

    // Access Control Button
    $('#users-table').on('click', '.access-control-btn', async function() {
        const userId = $(this).data('id');
        const userName = $(this).closest('tr').find('td:first').text();
        
        $('#access-modal-title').text(`Access Control for ${userName}`);
        $('#access-status').empty();
        
        try {
            // Load sections and user's current access
            const [sections, userAccess] = await Promise.all([
                fetch('/api/sections', {
                    headers: {
                        'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                    }
                }).then(res => res.json()),
                fetch(`/api/users/${userId}/access`, {
                    headers: {
                        'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                    }
                }).then(res => res.json())
            ]);
            
            if (!sections.success || !userAccess.success) {
                throw new Error('Failed to load access data');
            }
            
            // Build the access control table
            const $tbody = $('#access-control-body').empty();
            
            sections.data.forEach(section => {
                const access = userAccess.data.find(a => a.section_id === section.id) || {};
                
                const row = `
                    <tr data-section-id="${section.id}">
                        <td>
                            <strong>${section.name}</strong>
                            <div class="text-muted small">${section.description}</div>
                        </td>
                        <td class="text-center">
                            <label class="switch">
                                <input type="checkbox" class="view-access" ${access.can_view ? 'checked' : ''}>
                                <span class="slider round ${access.can_view ? 'bg-success' : ''}"></span>
                            </label>
                        </td>
                        <td class="text-center">
                            <label class="switch">
                                <input type="checkbox" class="edit-access" ${access.can_edit ? 'checked' : ''} 
                                    ${!access.can_view ? 'disabled' : ''}>
                                <span class="slider round ${access.can_edit ? 'bg-success' : ''}"></span>
                            </label>
                        </td>
                    </tr>
                `;
                
                $tbody.append(row);
            });
            
            // Enable/disable edit based on view permission
            $tbody.on('change', '.view-access', function() {
                const $row = $(this).closest('tr');
                const $editCheckbox = $row.find('.edit-access');
                const $editSlider = $row.find('.slider.edit-access');
                
                if ($(this).is(':checked')) {
                    $editCheckbox.prop('disabled', false);
                } else {
                    $editCheckbox.prop('checked', false).prop('disabled', true);
                    $editSlider.removeClass('bg-success');
                }
            });
            
            $('#access-modal').show();
            $('#access-modal').data('user-id', userId);
        } catch (error) {
            showStatus('Failed to load access control data: ' + error.message, 'error', $('#access-status'));
        }
    });

    // Save Access Permissions
    $('#save-access-btn').on('click', async function() {
        const userId = $('#access-modal').data('user-id');
        const permissions = [];
        
        $('#access-control-body tr').each(function() {
            const sectionId = $(this).data('section-id');
            const canView = $(this).find('.view-access').is(':checked');
            const canEdit = $(this).find('.edit-access').is(':checked');
            
            permissions.push({
                section_id: sectionId,
                can_view: canView,
                can_edit: canEdit
            });
        });
        
        try {
            const response = await fetch(`/api/users/${userId}/access`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                },
                body: JSON.stringify({ permissions })
            });
            
            if (!response.ok) {
                throw new Error(await response.text());
            }
            
            showStatus('Access permissions saved successfully', 'success', $('#access-status'));
            setTimeout(() => $('#access-modal').hide(), 1500);
        } catch (error) {
            showStatus('Failed to save permissions: ' + error.message, 'error', $('#access-status'));
        }
    });

    // Load departments for user form
    async function loadDepartmentsForUser() {
        try {
            const response = await fetch('/api/departments', {
                headers: {
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                }
            });
            
            if (!response.ok) throw new Error('Failed to load departments');
            const departments = await response.json();
            
            // Populate departments dropdown
            const $deptSelect = $('#user-department');
            $deptSelect.empty();
            
            // Add CFO and Admin options first
            $deptSelect.append('<option value="CFO">CFO</option>');
            $deptSelect.append('<option value="Admin">Administrator</option>');
            
            // Add other departments
            departments.data.forEach(dept => {
                $deptSelect.append(
                    `<option value="${dept.name}">${dept.name}</option>`
                );
            });
            
        } catch (error) {
            console.error('Error loading departments:', error);
            showStatus('Failed to load departments', 'error', $('#user-status'));
        }
    }

    // Load departments for manager form
    async function loadDepartmentsForManager() {
        try {
            const response = await fetch('/api/departments', {
                headers: {
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                }
            });
            
            if (!response.ok) throw new Error('Failed to load departments');
            const departments = await response.json();
            
            // Populate departments dropdown
            const $deptSelect = $('#manager-department');
            $deptSelect.empty();
            $deptSelect.append('<option value="">Select Department</option>');
            
            // Add all departments
            departments.data.forEach(dept => {
                $deptSelect.append(
                    `<option value="${dept.id}">${dept.name}</option>`
                );
            });
            
        } catch (error) {
            console.error('Error loading departments:', error);
            showStatus('Failed to load departments', 'error', $('#manager-status'));
        }
    }

    // Load managers for a specific department
    async function loadManagersForDepartment(department) {
        try {
            // For CFO and Admin, we don't need to load managers
            if (department === 'CFO' || department === 'Admin') {
                $('#user-manager').empty().append('<option value="">No manager needed</option>');
                return;
            }
            
            // First, get the department ID from the name
            const deptResponse = await fetch('/api/departments', {
                headers: {
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                }
            });
            
            if (!deptResponse.ok) throw new Error('Failed to load departments');
            const departments = await deptResponse.json();
            
            const departmentObj = departments.data.find(dept => dept.name === department);
            if (!departmentObj) {
                $('#user-manager').empty().append('<option value="">No managers found</option>');
                return;
            }
            
            // Now load managers for this department
            const response = await fetch(`/api/managers/${departmentObj.id}`, {
                headers: {
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                }
            });
            
            if (!response.ok) throw new Error('Failed to load managers');
            const managers = await response.json();
            
            // Populate managers dropdown
            const $managerSelect = $('#user-manager');
            $managerSelect.empty();
            $managerSelect.append('<option value="">Select Manager</option>');
            
            // Add all managers for this department
            managers.data.forEach(manager => {
                $managerSelect.append(
                    `<option value="${manager.id}">${manager.name}</option>`
                );
            });
            
        } catch (error) {
            console.error('Error loading managers:', error);
            showStatus('Failed to load managers', 'error', $('#user-status'));
        }
    }

    // Save User
    $('#save-user-btn').on('click', async function() {
        const id = $('#user-id').val();
        const name = $('#user-name').val().trim();
        const email = $('#user-email').val().trim();
        const department = $('#user-department').val();
        const manager_id = $('#user-manager').val();
        const password = $('#user-password').val();
        const confirmPassword = $('#user-confirm-password').val();

        // Validation
        if (!name || !email || !department) {
            showStatus('Name, email and department are required', 'error', $('#user-status'));
            return;
        }

        if (!id && (!password || !confirmPassword)) {
            showStatus('Password is required for new users', 'error', $('#user-status'));
            return;
        }

        if (password && password !== confirmPassword) {
            showStatus('Passwords do not match', 'error', $('#user-status'));
            return;
        }

        if (password && password.length < 8) {
            showStatus('Password must be at least 8 characters', 'error', $('#user-status'));
            return;
        }

        // Basic email validation
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showStatus('Please enter a valid email address', 'error', $('#user-status'));
            return;
        }

        // CFO and Admin shouldn't have a manager
        if ((department === 'CFO' || department === 'Admin') && manager_id) {
            showStatus('CFO and Admin cannot have a manager', 'error', $('#user-status'));
            return;
        }

        try {
            const userData = {
                name,
                email,
                department,
                manager_id: (department === 'CFO' || department === 'Admin') ? null : manager_id
            };

            if (password) {
                userData.password = password;
            }

            const url = id ? `/api/users/${id}` : '/api/users';
            const method = id ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                },
                body: JSON.stringify(userData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save user');
            }

            showStatus('User saved successfully', 'success', $('#user-status'));
            usersTable.ajax.reload();
            setTimeout(() => $('#user-modal').hide(), 1500);
        } catch (error) {
            showStatus(error.message, 'error', $('#user-status'));
            console.error('Error:', error);
        }
    });

    // Status toggle handler
    $('#users-table').on('change', '.user-status', async function() {
        const userId = $(this).data('id');
        const isActive = $(this).is(':checked');
        const $row = $(this).closest('tr');
        const $statusText = $row.find('.text-success, .text-danger');

        // Update UI immediately for better responsiveness
        if (isActive) {
            $statusText.removeClass('text-danger').addClass('text-success').text('Active');
        } else {
            $statusText.removeClass('text-success').addClass('text-danger').text('Inactive');
        }

        try {
            const response = await fetch(`/api/users/${userId}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                },
                body: JSON.stringify({ is_active: isActive })
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            showStatus('User status updated successfully', 'success', $('#user-management-status'));
        } catch (error) {
            console.error('Error updating user status:', error);
            // Revert UI changes if API call fails
            $(this).prop('checked', !isActive);
            if (isActive) {
                $statusText.removeClass('text-success').addClass('text-danger').text('Inactive');
            } else {
                $statusText.removeClass('text-danger').addClass('text-success').text('Active');
            }
            showStatus('Failed to update user status', 'error', $('#user-management-status'));
        }
    });

    // Password reset handler
    $('#users-table').on('click', '.reset-password-btn', async function() {
        const userId = $(this).data('id');
        const userRow = $(this).closest('tr');
        const userName = userRow.find('td:first').text();
        
        const dialogHtml = `
            <div class="password-reset-dialog">
                <h4>Reset Password for ${userName}</h4>
                <div class="form-group">
                    <label for="new-password">New Password</label>
                    <input type="password" id="new-password" class="form-control" placeholder="Enter new password" minlength="8" required>
                </div>
                <div class="form-group">
                    <label for="confirm-password">Confirm Password</label>
                    <input type="password" id="confirm-password" class="form-control" placeholder="Confirm new password" minlength="8" required>
                </div>
                <div id="password-reset-status" class="status-message"></div>
                <div class="dialog-buttons">
                    <button type="button" class="btn btn-outline cancel-reset">Cancel</button>
                    <button type="button" class="btn btn-primary confirm-reset">Reset Password</button>
                </div>
            </div>
        `;
        
        const $dialog = $(dialogHtml).appendTo('body');
        $dialog.show();
        
        $dialog.on('click', '.cancel-reset', function() {
            $dialog.remove();
        });
        
        $dialog.on('click', '.confirm-reset', async function() {
            const newPassword = $('#new-password').val();
            const confirmPassword = $('#confirm-password').val();
            
            if (!newPassword || !confirmPassword) {
                showStatus('Both fields are required', 'error', $('#password-reset-status'));
                return;
            }
            
            if (newPassword.length < 8) {
                showStatus('Password must be at least 8 characters', 'error', $('#password-reset-status'));
                return;
            }
            
            if (newPassword !== confirmPassword) {
                showStatus('Passwords do not match', 'error', $('#password-reset-status'));
                return;
            }

            try {
                const response = await fetch(`/api/users/${userId}/password`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
                    },
                    body: JSON.stringify({ password: newPassword })
                });

                if (!response.ok) {
                    throw new Error(await response.text());
                }

                showStatus('Password reset successfully', 'success', $('#password-reset-status'));
                setTimeout(() => $dialog.remove(), 2000);
            } catch (error) {
                console.error('Error resetting password:', error);
                showStatus('Failed to reset password: ' + error.message, 'error', $('#password-reset-status'));
            }
        });
    });

    // Status message helper function
    function showStatus(message, type, element) {
        const statusDiv = $(`<div class="status-message ${type}">${message}</div>`);
        element.find('.status-message').remove();
        element.append(statusDiv);
        
        if (type === 'success') {
            setTimeout(() => statusDiv.fadeOut(500, () => statusDiv.remove()), 5000);
        }
    }

    // Add CSS for styling
    $('<style>')
        .prop('type', 'text/css')
        .html(`
            /* Department dropdown styling */
            #user-department, #manager-department {
                width: 100%;
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                background-color: white;
            }
            
            #user-manager {
                width: 100%;
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                background-color: white;
            }
            
            /* Modal styling */
            .modal {
                display: none;
                position: fixed;
                z-index: 1001;
                left: 0;
                top: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0,0,0,0.4);
                align-items: center;
                justify-content: center;
            }
            
            .modal-content {
                background-color: #fefefe;
                margin: auto;
                padding: 20px;
                border: 1px solid #888;
                width: 80%;
                max-width: 600px;
                border-radius: 5px;
            }
            
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
            }
            
            .close-modal {
                color: #aaa;
                font-size: 28px;
                font-weight: bold;
                cursor: pointer;
            }
            
            .close-modal:hover {
                color: black;
            }
            
            .modal-footer {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 20px;
            }
            
            /* Tab styling */
            .user-management-tabs {
                display: flex;
                border-bottom: 1px solid #ddd;
                margin-bottom: 20px;
            }
            
            .user-management-tab {
                padding: 10px 20px;
                cursor: pointer;
                border: 1px solid transparent;
                border-bottom: none;
                border-radius: 4px 4px 0 0;
                margin-right: 5px;
            }
            
            .user-management-tab.active {
                border-color: #ddd;
                border-bottom-color: white;
                background: white;
                font-weight: bold;
            }
            
            .user-management-content {
                display: none;
            }
            
            /* Access Control Styles */
            .access-control-container {
                max-height: 500px;
                overflow-y: auto;
                margin-bottom: 20px;
            }
            
            .access-control-table {
                width: 100%;
                border-collapse: collapse;
            }
            
            .access-control-table th, 
            .access-control-table td {
                padding: 12px 15px;
                border: 1px solid #dee2e6;
            }
            
            .access-control-table th {
                background-color: #f8f9fa;
                font-weight: 600;
                text-align: left;
            }
            
            .access-control-table td {
                vertical-align: middle;
            }
            
            .switch {
                position: relative;
                display: inline-block;
                width: 50px;
                height: 24px;
            }
            
            .switch input {
                opacity: 0;
                width: 0;
                height: 0;
            }
            
            .slider {
                position: absolute;
                cursor: pointer;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background-color: #ccc;
                transition: .4s;
                border-radius: 24px;
            }
            
            .slider:before {
                position: absolute;
                content: "";
                height: 16px;
                width: 16px;
                left: 4px;
                bottom: 4px;
                background-color: white;
                transition: .4s;
                border-radius: 50%;
            }
            
            input:checked + .slider {
                background-color: #28a745;
            }
            
            input:checked + .slider.bg-success {
                background-color: #28a745;
            }
            
            input:focus + .slider {
                box-shadow: 0 0 1px #28a745;
            }
            
            input:checked + .slider:before {
                transform: translateX(26px);
            }
            
            /* Make the edit slider slightly different when disabled */
            input:disabled + .slider {
                background-color: #e9ecef;
                cursor: not-allowed;
            }
            
            input:disabled + .slider:before {
                background-color: #f8f9fa;
            }
            
            /* Password reset dialog */
            .password-reset-dialog {
                background: white;
                padding: 20px;
                border-radius: 5px;
                width: 400px;
                max-width: 90%;
            }
            
            .password-reset-dialog h4 {
                margin-top: 0;
                color: #333;
            }
            
            .dialog-buttons {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 20px;
            }
            
            /* Status messages */
            .status-message {
                padding: 10px;
                margin: 10px 0;
                border-radius: 4px;
            }
            
            .status-message.success {
                background-color: #d4edda;
                color: #155724;
                border: 1px solid #c3e6cb;
            }
            
            .status-message.error {
                background-color: #f8d7da;
                color: #721c24;
                border: 1px solid #f5c6cb;
            }
            
            .status-message.info {
                background-color: #d1ecf1;
                color: #0c5460;
                border: 1px solid #bee5eb;
            }
        `)
        .appendTo('head');
});