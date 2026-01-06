// Application State
let currentUser = null;
let tasks = [];
let currentTaskId = null;
let isEditing = false;
let confirmCallback = null;

// DOM Elements
const loginPage = document.getElementById('loginPage');
const app = document.getElementById('app');
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const currentUsername = document.getElementById('currentUsername');
const userAvatar = document.getElementById('userAvatar');
const logoutBtn = document.getElementById('logoutBtn');
const hamburgerBtn = document.getElementById('hamburgerBtn');
const sidebar = document.querySelector('.sidebar');
const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');
const pageTitle = document.getElementById('pageTitle');
const modeToggle = document.getElementById('modeToggle');
const settingsModeToggle = document.getElementById('settingsModeToggle');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskModal = document.getElementById('taskModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelBtn = document.getElementById('cancelBtn');
const taskForm = document.getElementById('taskForm');
const confirmModal = document.getElementById('confirmModal');
const closeConfirmModalBtn = document.getElementById('closeConfirmModalBtn');
const confirmCancelBtn = document.getElementById('confirmCancelBtn');
const confirmActionBtn = document.getElementById('confirmActionBtn');

// Initialize the application
document.addEventListener('DOMContentLoaded', function () {
    // Check for saved user
    const savedUser = localStorage.getItem('currentUser');
    const savedTasks = localStorage.getItem('tasks');
    const savedMode = localStorage.getItem('darkMode');

    // Set dark mode if saved
    if (savedMode === 'true') {
        document.body.classList.add('dark-mode');
    }

    if (savedUser) {
        // User is logged in
        currentUser = JSON.parse(savedUser);
        showApp();
        if (savedTasks) {
            tasks = JSON.parse(savedTasks);
        }
        updateUI();
    } else {
        // Show login page
        showLogin();
    }

    // Event Listeners
    loginForm.addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    hamburgerBtn.addEventListener('click', toggleSidebar);

    // Navigation
    navItems.forEach(item => {
        item.addEventListener('click', function (e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');

            // Handle logout separately
            if (page === 'logout') return;

            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');

            // Show selected page
            showPage(page);

            // Close sidebar on mobile
            if (window.innerWidth <= 992) {
                sidebar.classList.remove('active');
            }
        });
    });

    // Dark mode toggle
    modeToggle.addEventListener('click', toggleDarkMode);
    settingsModeToggle.addEventListener('click', toggleDarkMode);

    // Task modal
    addTaskBtn.addEventListener('click', () => openTaskModal());
    closeModalBtn.addEventListener('click', () => closeTaskModal());
    cancelBtn.addEventListener('click', () => closeTaskModal());
    taskForm.addEventListener('submit', handleTaskSubmit);

    // Confirm modal
    closeConfirmModalBtn.addEventListener('click', closeConfirmModal);
    confirmCancelBtn.addEventListener('click', closeConfirmModal);
    confirmActionBtn.addEventListener('click', executeConfirmAction);

    // Search and filter
    document.getElementById('taskSearch').addEventListener('input', filterTasks);
    document.getElementById('statusFilter').addEventListener('change', filterTasks);
    document.getElementById('priorityFilter').addEventListener('change', filterTasks);

    // Settings page buttons
    document.getElementById('clearDataBtn').addEventListener('click', () => {
        showConfirmModal(
            'Clear All Data',
            'Are you sure you want to clear all tasks and users? This action cannot be undone.',
            clearAllData
        );
    });

    document.getElementById('exportDataBtn').addEventListener('click', exportData);
});

// Show login page
function showLogin() {
    loginPage.style.display = 'flex';
    app.style.display = 'none';
}

// Show main application
function showApp() {
    loginPage.style.display = 'none';
    app.style.display = 'flex';

    // Update user info
    currentUsername.textContent = currentUser.username;
    userAvatar.textContent = currentUser.username.charAt(0).toUpperCase();

    // Show dashboard by default
    showPage('dashboard');
}

// Show specific page
function showPage(pageName) {
    // Hide all pages
    pages.forEach(page => page.classList.remove('active'));

    // Show selected page
    document.getElementById(`${pageName}Page`).classList.add('active');

    // Update page title
    pageTitle.textContent = pageName.charAt(0).toUpperCase() + pageName.slice(1);

    // Load page-specific content
    if (pageName === 'dashboard') {
        updateDashboard();
    } else if (pageName === 'tasks') {
        renderTaskList();
    } else if (pageName === 'board') {
        renderKanbanBoard();
    }
}

// Toggle sidebar on mobile
function toggleSidebar() {
    sidebar.classList.toggle('active');
}

// Handle login
function handleLogin(e) {
    e.preventDefault();

    const username = usernameInput.value.trim();
    if (!username) {
        alert('Please enter a username');
        return;
    }

    // Get users from localStorage or create empty array
    let users = JSON.parse(localStorage.getItem('users')) || [];

    // Check if user exists
    let user = users.find(u => u.username === username);

    if (!user) {
        // Create new user
        user = {
            id: Date.now(),
            username,
            createdAt: new Date().toISOString()
        };
        users.push(user);
        localStorage.setItem('users', JSON.stringify(users));
    }

    // Set current user
    currentUser = user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));

    // Show app
    showApp();
}

// Handle logout
function handleLogout() {
    showConfirmModal(
        'Logout',
        'Are you sure you want to logout?',
        () => {
            localStorage.removeItem('currentUser');
            currentUser = null;
            showLogin();
        }
    );
}

// Toggle dark mode
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
}

// Open task modal
function openTaskModal(taskId = null) {
    isEditing = taskId !== null;

    // Set modal title
    document.getElementById('modalTitle').textContent = isEditing ? 'Edit Task' : 'Add New Task';

    // Reset form
    taskForm.reset();
    document.getElementById('taskId').value = '';

    // Set current date as default for created date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('createdDate').value = today;

    // Set tomorrow as default for due date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('dueDate').value = tomorrow.toISOString().split('T')[0];

    if (isEditing) {
        // Load task data
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            document.getElementById('taskId').value = task.id;
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description;
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskStatus').value = task.status;
            document.getElementById('dueDate').value = task.dueDate;
            document.getElementById('createdDate').value = task.createdDate;
        }
    }

    // Show modal
    taskModal.classList.add('active');
}

// Close task modal
function closeTaskModal() {
    taskModal.classList.remove('active');
}

// Handle task form submission
function handleTaskSubmit(e) {
    e.preventDefault();

    const taskId = document.getElementById('taskId').value;
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const priority = document.getElementById('taskPriority').value;
    const status = document.getElementById('taskStatus').value;
    const dueDate = document.getElementById('dueDate').value;
    const createdDate = document.getElementById('createdDate').value;

    if (!title) {
        alert('Task title is required');
        return;
    }

    let task;

    if (isEditing) {
        // Update existing task
        task = tasks.find(t => t.id === taskId);
        if (task) {
            task.title = title;
            task.description = description;
            task.priority = priority;
            task.status = status;
            task.dueDate = dueDate;
            task.createdDate = createdDate;
            task.updatedAt = new Date().toISOString();
        }
    } else {
        // Create new task
        task = {
            id: Date.now().toString(),
            title,
            description,
            priority,
            status,
            dueDate,
            createdDate,
            userId: currentUser.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        tasks.push(task);
    }

    // Save to localStorage
    saveTasks();

    // Update UI
    updateUI();

    // Close modal
    closeTaskModal();
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Update all UI components
function updateUI() {
    renderTaskList();
    updateDashboard();
    renderKanbanBoard();
}

// Render task list
function renderTaskList() {
    const taskList = document.getElementById('taskList');
    const filteredTasks = getFilteredTasks();

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
                    <div class="empty-state" style="grid-column: 1 / -1;">
                        <i class="fas fa-clipboard-list"></i>
                        <h3>No tasks found</h3>
                        <p>${tasks.length === 0 ? 'Get started by creating your first task!' : 'Try adjusting your filters'}</p>
                    </div>
                `;
        return;
    }

    taskList.innerHTML = filteredTasks.map(task => `
                <div class="task-card priority-${task.priority}">
                    <div class="task-header">
                        <div>
                            <h3 class="task-title">${escapeHtml(task.title)}</h3>
                            <div class="task-meta">
                                <span><i class="far fa-calendar"></i> Due: ${formatDate(task.dueDate)}</span>
                                <span><i class="far fa-clock"></i> Created: ${formatDate(task.createdDate)}</span>
                            </div>
                        </div>
                        <div class="priority-badge priority-${task.priority}">
                            ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                        </div>
                    </div>
                    <p class="task-description">${escapeHtml(task.description || 'No description')}</p>
                    <div class="task-footer">
                        <div class="status-badge status-${task.status}">
                            ${getStatusText(task.status)}
                        </div>
                        <div class="task-actions-btns">
                            <button class="btn btn-success" onclick="toggleTaskStatus('${task.id}')" title="Mark as ${task.status === 'completed' ? 'In Progress' : 'Completed'}">
                                <i class="fas fa-${task.status === 'completed' ? 'redo' : 'check'}"></i>
                            </button>
                            <button class="btn btn-primary" onclick="openTaskModal('${task.id}')" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-danger" onclick="deleteTask('${task.id}')" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
}

// Update dashboard
function updateDashboard() {
    const totalTasks = tasks.filter(task => task.userId === currentUser.id).length;
    const completedTasks = tasks.filter(task => task.userId === currentUser.id && task.status === 'completed').length;
    const pendingTasks = totalTasks - completedTasks;

    document.getElementById('totalTasks').textContent = totalTasks;
    document.getElementById('completedTasks').textContent = completedTasks;
    document.getElementById('pendingTasks').textContent = pendingTasks;

    // Show recent tasks
    const recentTasksList = document.getElementById('recentTasksList');
    const userTasks = tasks.filter(task => task.userId === currentUser.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    if (userTasks.length === 0) {
        recentTasksList.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-clipboard-list"></i>
                        <p>No tasks yet. Create your first task!</p>
                    </div>
                `;
        return;
    }

    recentTasksList.innerHTML = userTasks.map(task => `
                <div class="kanban-task" style="margin-bottom: 10px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong>${escapeHtml(task.title)}</strong>
                            <div style="display: flex; gap: 10px; margin-top: 5px;">
                                <span class="priority-badge priority-${task.priority}" style="font-size: 0.7rem;">
                                    ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                                </span>
                                <span class="status-badge status-${task.status}" style="font-size: 0.7rem;">
                                    ${getStatusText(task.status)}
                                </span>
                            </div>
                        </div>
                        <span style="color: var(--gray-color); font-size: 0.8rem;">
                            ${formatDate(task.dueDate)}
                        </span>
                    </div>
                </div>
            `).join('');
}

// Render kanban board
function renderKanbanBoard() {
    const kanbanContainer = document.getElementById('kanbanContainer');
    const userTasks = tasks.filter(task => task.userId === currentUser.id);

    const columns = [
        { id: 'todo', title: 'To Do', icon: 'fas fa-list', tasks: userTasks.filter(task => task.status === 'todo') },
        { id: 'inprogress', title: 'In Progress', icon: 'fas fa-spinner', tasks: userTasks.filter(task => task.status === 'inprogress') },
        { id: 'completed', title: 'Completed', icon: 'fas fa-check-circle', tasks: userTasks.filter(task => task.status === 'completed') }
    ];

    kanbanContainer.innerHTML = columns.map(column => `
                <div class="kanban-column" data-status="${column.id}">
                    <div class="column-header">
                        <div class="column-title">
                            <i class="${column.icon}"></i>
                            ${column.title}
                        </div>
                        <div class="column-count">${column.tasks.length}</div>
                    </div>
                    <div class="kanban-tasks" id="kanban-${column.id}">
                        ${column.tasks.map(task => `
                            <div class="kanban-task priority-${task.priority}" draggable="true" data-task-id="${task.id}">
                                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                                    <strong>${escapeHtml(task.title)}</strong>
                                    <span class="priority-badge priority-${task.priority}" style="font-size: 0.7rem;">
                                        ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                                    </span>
                                </div>
                                <p style="margin: 10px 0; font-size: 0.9rem; color: var(--gray-color);">
                                    ${escapeHtml(task.description || 'No description')}
                                </p>
                                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem;">
                                    <span><i class="far fa-calendar"></i> ${formatDate(task.dueDate)}</span>
                                    <div>
                                        <button class="btn btn-primary" style="padding: 3px 8px; font-size: 0.8rem;" onclick="openTaskModal('${task.id}')" title="Edit">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button class="btn btn-danger" style="padding: 3px 8px; font-size: 0.8rem;" onclick="deleteTask('${task.id}')" title="Delete">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                        ${column.tasks.length === 0 ? `
                            <div class="empty-state" style="padding: 20px 0;">
                                <i class="fas fa-clipboard-list"></i>
                                <p>No tasks</p>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `).join('');

    // Initialize drag and drop
    initDragAndDrop();
}

// Initialize drag and drop
function initDragAndDrop() {
    const tasks = document.querySelectorAll('.kanban-task');
    const columns = document.querySelectorAll('.kanban-tasks');

    tasks.forEach(task => {
        task.addEventListener('dragstart', handleDragStart);
        task.addEventListener('dragend', handleDragEnd);
    });

    columns.forEach(column => {
        column.addEventListener('dragover', handleDragOver);
        column.addEventListener('drop', handleDrop);
    });
}

// Drag and drop handlers
function handleDragStart(e) {
    e.dataTransfer.setData('text/plain', e.target.dataset.taskId);
    e.target.classList.add('dragging');
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDrop(e) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    const taskElement = document.querySelector(`[data-task-id="${taskId}"]`);
    const newStatus = e.target.closest('.kanban-column').dataset.status ||
        e.target.closest('.kanban-tasks').parentElement.dataset.status;

    // Update task status
    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
        task.status = newStatus;
        task.updatedAt = new Date().toISOString();
        saveTasks();
        updateUI();
    }
}

// Filter tasks
function filterTasks() {
    renderTaskList();
}

// Get filtered tasks based on search and filter criteria
function getFilteredTasks() {
    const searchTerm = document.getElementById('taskSearch').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    const priorityFilter = document.getElementById('priorityFilter').value;

    return tasks.filter(task => {
        // Filter by user
        if (task.userId !== currentUser.id) return false;

        // Filter by search term
        if (searchTerm && !task.title.toLowerCase().includes(searchTerm) &&
            !task.description.toLowerCase().includes(searchTerm)) {
            return false;
        }

        // Filter by status
        if (statusFilter !== 'all' && task.status !== statusFilter) {
            return false;
        }

        // Filter by priority
        if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
            return false;
        }

        return true;
    });
}

// Toggle task status
function toggleTaskStatus(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.status = task.status === 'completed' ? 'inprogress' : 'completed';
        task.updatedAt = new Date().toISOString();
        saveTasks();
        updateUI();
    }
}

// Delete task
function deleteTask(taskId) {
    showConfirmModal(
        'Delete Task',
        'Are you sure you want to delete this task? This action cannot be undone.',
        () => {
            tasks = tasks.filter(task => task.id !== taskId);
            saveTasks();
            updateUI();
        }
    );
}

// Show confirmation modal
function showConfirmModal(title, message, callback) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    confirmCallback = callback;
    confirmModal.classList.add('active');
}

// Close confirmation modal
function closeConfirmModal() {
    confirmModal.classList.remove('active');
    confirmCallback = null;
}

// Execute confirm action
function executeConfirmAction() {
    if (confirmCallback) {
        confirmCallback();
    }
    closeConfirmModal();
}

// Clear all data
function clearAllData() {
    localStorage.clear();
    tasks = [];
    currentUser = null;
    showLogin();
}

// Export data
function exportData() {
    const data = {
        users: JSON.parse(localStorage.getItem('users')) || [],
        tasks: tasks,
        currentUser: currentUser,
        darkMode: localStorage.getItem('darkMode') === 'true'
    };

    const dataStr = JSON.stringify(data, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = 'taskflow-data.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

// Helper functions
function formatDate(dateString) {
    if (!dateString) return 'No date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getStatusText(status) {
    const statusMap = {
        'todo': 'To Do',
        'inprogress': 'In Progress',
        'completed': 'Completed'
    };
    return statusMap[status] || status;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
