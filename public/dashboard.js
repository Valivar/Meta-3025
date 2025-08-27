document.addEventListener('DOMContentLoaded', function() {
    // Initialize dashboard when the dashboard section is clicked in the sidebar
    document.querySelector('a[href="#dashboard-section"]')?.addEventListener('click', function(e) {
        e.preventDefault(); 
        showSection('#dashboard-section'); 
        checkAccessAndInitializeDashboard();
    });
    
    // Back to overview button click handler
    document.getElementById('back-to-overview')?.addEventListener('click', function() {
        // Hide the detail view and show the overview components
        document.getElementById('detail-view').style.display = 'none';
        document.querySelector('.dashboard-overview').style.display = 'grid';
        document.querySelector('.dashboard-recent').style.display = 'block';
        document.querySelector('.dashboard-charts').style.display = 'grid';
    });
    
    // Refresh dashboard button click handler
    document.getElementById('refresh-dashboard')?.addEventListener('click', function() {
        // Get current status from the detail title and reload data
        const status = document.getElementById('detail-title').textContent.replace(' Invoices', '').toLowerCase();
        loadStatusDetails(status);
    });
    
    // Add click handlers to all overview cards
    document.querySelectorAll('.overview-card').forEach(card => {
        card.addEventListener('click', function() {
            // Extract status from card ID (e.g., "approved-card" -> "approved")
            const status = this.id.replace('-card', '');
            showStatusDetails(status); // Show details for this status
        });
    });
});

// Global variables for chart instances and DataTable
let statusChart, weeklyChart;
let dashboardTable = null;

// Check user access before initializing dashboard
async function checkAccessAndInitializeDashboard() {
    try {
        const response = await fetch('/api/validate-token', {
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
            }
        });
        
        if (!response.ok) {
            window.location.href = 'login.html';
            return;
        }
        
        const data = await response.json();
        
        // Admin has full access
        if (data.user.isAdmin) {
            initializeDashboard();
            return;
        }
        
        // Check if user has access to dashboard
        const accessResponse = await fetch(`/api/users/${data.user.id}/access`, {
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
            }
        });
        
        if (!accessResponse.ok) {
            throw new Error('Failed to check user access');
        }
        
        const accessData = await accessResponse.json();
        
        // Dashboard is always accessible, but we can check for specific features
        initializeDashboard();
        
    } catch (error) {
        console.error('Access check failed:', error);
        window.location.href = 'login.html';
    }
}

function initializeDashboard() {
    if ($.fn.DataTable.isDataTable('#dashboard-table')) {
        dashboardTable.destroy();
        $('#dashboard-table').empty();
    }

    // Initialize DataTable for the detailed invoice view
    dashboardTable = $('#dashboard-table').DataTable({
        ajax: {
            url: '/api/invoices', 
            headers: {
                'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
            },
            dataSrc: 'data',
            error: function(xhr, error, thrown) {
                if (xhr.status === 403) {
                    showStatus('Access denied: You do not have permission to view invoices', 'error');
                } else {
                    showStatus('Error loading invoice data', 'error');
                }
            }
        },
        columns: [
            { data: 'invoice_number' }, 
            { data: 'po_number' }, 
            { 
                data: 'invoice_date', 
                render: function(data) {
                    return data ? moment(data).format('MMM D, YYYY') : 'N/A';
                }
            },
            { 
                data: 'created_at',
                render: function(data) {
                    return data ? moment(data).format('MMM D, YYYY h:mm A') : 'N/A';
                }
            },
            { 
                data: 'vendor_info',
                render: function(data) {
                    return data ? data.split('\n')[0] : 'N/A';
                }
            },
            { data: 'document_type' }, 
            { 
                data: 'total_amount', 
                render: function(data) {
                    return data ? data : '$0.00';
                }
            },
            { 
                data: 'status',
                render: function(data, type, row) {
                    let statusClass = 'status-pending';
                    let statusText = 'Pending';
                    
                    if (data === 'approved') {
                        statusClass = 'status-approved';
                        statusText = 'Approved';
                    } else if (data === 'rejected') {
                        statusClass = 'status-rejected';
                        statusText = 'Rejected';
                    } else if (data === 'on_hold') {
                        statusClass = 'status-hold';
                        statusText = 'On Hold';
                    }
                    
                    return `<span class="status-badge ${statusClass}">${statusText}</span>`;
                }
            },
            {
                data: 'id',
                render: function(data, type, row) {
                    return `
                        <div class="action-buttons">
                            <button class="btn-action view-invoice" data-id="${data}">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                    `;
                },
                orderable: false
            }
        ],
        order: [[3, 'desc']],
        responsive: true
    });
    
    // Add click handler for view invoice buttons in the table
    document.getElementById('dashboard-table')?.addEventListener('click', function(e) {
        if (e.target.closest('.view-invoice')) {
            const invoiceId = e.target.closest('.view-invoice').getAttribute('data-id');
            viewInvoiceDetails(invoiceId);
        }
    });
    
    // Add input handler for search box
    document.getElementById('dashboard-search')?.addEventListener('input', function() {
        dashboardTable.search(this.value).draw(); 
    });
    
    // Load initial dashboard data and setup charts
    loadDashboardData();
    setupCharts();
}

function loadDashboardData() {
    showLoading(true);
    
    // Load status counts
    fetch('/api/invoices/status-counts', {
        headers: {
            'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(response.status === 403 ? 
                'Access denied to status counts' : 'Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            updateCounts(data.data); 
        } else {
            throw new Error(data.error || 'Failed to load status counts');
        }
    })
    .catch(error => {
        console.error('Error loading status counts:', error);
        showStatus(error.message, 'error');
    });
    
    // Load recent activity
    fetch('/api/approval-logs?limit=5', {
        headers: {
            'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(response.status === 403 ? 
                'Access denied to recent activity' : 'Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            updateRecentActivity(data.data); 
        } else {
            throw new Error(data.error || 'Failed to load recent activity');
        }
    })
    .catch(error => {
        console.error('Error loading recent activity:', error);
        showStatus(error.message, 'error');
    });
    
    // Load weekly stats for chart
    fetch('/api/invoices/weekly-stats', {
        headers: {
            'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(response.status === 403 ? 
                'Access denied to weekly stats' : 'Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            updateWeeklyChart(data.data); 
        } else {
            throw new Error(data.error || 'Failed to load weekly stats');
        }
    })
    .catch(error => {
        console.error('Error loading weekly stats:', error);
        showStatus(error.message, 'error');
    })
    .finally(() => {
        showLoading(false); 
    });
}

function setupCharts() {
    const statusCtx = document.getElementById('status-chart')?.getContext('2d');
    const weeklyCtx = document.getElementById('weekly-chart')?.getContext('2d');
    
    if (!statusCtx || !weeklyCtx) return;
    
    // Status Distribution Pie Chart
    statusChart = new Chart(statusCtx, {
        type: 'pie',
        data: {
            labels: ['Approved', 'Pending', 'Rejected', 'On Hold'],
            datasets: [{
                data: [0, 0, 0, 0],
                backgroundColor: [
                    'rgba(40, 167, 69, 0.8)',
                    'rgba(23, 162, 184, 0.8)',
                    'rgba(220, 53, 69, 0.8)',
                    'rgba(255, 193, 7, 0.8)'
                ],
                borderColor: [
                    'rgba(40, 167, 69, 1)',
                    'rgba(23, 162, 184, 1)',
                    'rgba(220, 53, 69, 1)',
                    'rgba(255, 193, 7, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
    
    // Weekly Processing Line Chart
    weeklyChart = new Chart(weeklyCtx, {
        type: 'line',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [
                {
                    label: 'Approved',
                    data: [0, 0, 0, 0],
                    backgroundColor: 'rgba(40, 167, 69, 0.2)',
                    borderColor: 'rgba(40, 167, 69, 1)',
                    borderWidth: 2,
                    tension: 0.1,
                    fill: true
                },
                {
                    label: 'Rejected',
                    data: [0, 0, 0, 0],
                    backgroundColor: 'rgba(220, 53, 69, 0.2)',
                    borderColor: 'rgba(220, 53, 69, 1)',
                    borderWidth: 2,
                    tension: 0.1,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

function updateCounts(counts) {
    if (!counts) return;
    
    document.getElementById('total-count').textContent = counts.total || 0;
    document.getElementById('approved-count').textContent = counts.approved || 0;
    document.getElementById('pending-count').textContent = counts.pending || 0;
    document.getElementById('rejected-count').textContent = counts.rejected || 0;
    document.getElementById('hold-count').textContent = counts.on_hold || 0;
    
    if (statusChart) {
        statusChart.data.datasets[0].data = [
            counts.approved || 0,
            counts.pending || 0,
            counts.rejected || 0,
            counts.on_hold || 0
        ];
        statusChart.update();
    }
}

function updateRecentActivity(activities) {
    const container = document.getElementById('recent-activity');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!activities || activities.length === 0) {
        container.innerHTML = '<div class="no-activity">No recent activity found</div>';
        return;
    }
    
    activities.forEach(activity => {
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        
        let icon = 'fa-clock';
        let color = 'var(--primary-color)';
        
        if (activity.action.includes('approved')) {
            icon = 'fa-check-circle';
            color = 'var(--success-color)';
        } else if (activity.action.includes('rejected')) {
            icon = 'fa-times-circle';
            color = 'var(--danger-color)';
        } else if (activity.action.includes('hold')) {
            icon = 'fa-pause-circle';
            color = 'var(--warning-color)';
        }
        
        activityItem.innerHTML = `
            <div class="activity-icon" style="color: ${color}">
                <i class="fas ${icon}"></i>
            </div>
            <div class="activity-content">
                <div class="activity-header">
                    <span class="activity-action">${formatAction(activity.action)}</span>
                    <span class="activity-time">${moment(activity.created_at).fromNow()}</span>
                </div>
                <div class="activity-details">
                    <span class="activity-invoice">Invoice #${activity.invoice_number}</span>
                    <span class="activity-by">by ${activity.action_by}</span>
                </div>
                ${activity.notes ? `<div class="activity-notes">${activity.notes}</div>` : ''}
            </div>
        `;
        
        container.appendChild(activityItem);
    });
}

function formatAction(action) {
    if (!action) return '';
    
    if (action.includes('approved')) {
        return 'Approved';
    } else if (action.includes('rejected')) {
        return 'Rejected';
    } else if (action.includes('hold')) {
        return 'Put On Hold';
    }
    return action.replace(/_/g, ' ').replace('level', 'Level ');
}

function updateWeeklyChart(data) {
    if (weeklyChart && data) {
        weeklyChart.data.labels = data.labels || weeklyChart.data.labels;
        
        if (data.datasets) {
            weeklyChart.data.datasets[0].data = data.datasets.approved || weeklyChart.data.datasets[0].data;
            weeklyChart.data.datasets[1].data = data.datasets.rejected || weeklyChart.data.datasets[1].data;
        }
        
        weeklyChart.update();
    }
}

function showStatusDetails(status) {
    if (!status) return;
    
    document.querySelector('.dashboard-overview').style.display = 'none';
    document.querySelector('.dashboard-recent').style.display = 'none';
    document.querySelector('.dashboard-charts').style.display = 'none';
    
    document.getElementById('detail-view').style.display = 'block';
    
    const titleMap = {
        'total': 'All Invoices',
        'approved': 'Approved Invoices',
        'pending': 'Pending Invoices',
        'rejected': 'Rejected Invoices',
        'hold': 'On Hold Invoices'
    };
    
    document.getElementById('detail-title').textContent = titleMap[status] || 'Invoices';
    
    loadStatusDetails(status);
}

function loadStatusDetails(status) {
    showLoading(true);
    
    fetch(`/api/invoices/by-status?status=${status}`, {
        headers: {
            'Authorization': 'Bearer ' + sessionStorage.getItem('authToken')
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(response.status === 403 ? 
                'Access denied to invoice details' : 'Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            dashboardTable.clear();
            if (data.data && data.data.length > 0) {
                dashboardTable.rows.add(data.data).draw();
            } else {
                dashboardTable.clear().draw();
            }
        } else {
            throw new Error(data.error || 'Failed to load invoices');
        }
    })
    .catch(error => {
        console.error('Error loading invoices:', error);
        showStatus(error.message, 'error');
    })
    .finally(() => {
        showLoading(false);
    });
}

function showLoading(show) {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
        spinner.style.display = show ? 'flex' : 'none';
    }
}

function showStatus(message, type, element = null) {
    const statusElement = element || document.getElementById('form-status');
    if (!statusElement) return;
    
    statusElement.textContent = message;
    statusElement.className = 'status-message ' + type;
    
    if (type === 'success') {
        setTimeout(() => {
            statusElement.textContent = '';
            statusElement.className = 'status-message';
        }, 5000);
    }
}

function viewInvoiceDetails(invoiceId) {
    // Implement your existing invoice detail modal logic here
    console.log('View invoice:', invoiceId);
    // Example:
    // const modal = document.getElementById('invoice-detail-modal');
    // modal.style.display = 'flex';
    // populateInvoiceDetails(invoiceId);
}

function showSection(sectionId) {
    // Implement your existing section navigation logic here
    console.log('Show section:', sectionId);
}