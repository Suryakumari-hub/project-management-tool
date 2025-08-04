// Firebase Configuration - REPLACE WITH YOUR CONFIG!
const firebaseConfig = {
  //  PASTE YOUR FIREBASE CONFIG HERE
    apiKey: "AIzaSyADpcyGvr1hZCgbu1xm2n591C6au-h4hYE",
    authDomain: "project-management-tool-d43bc.firebaseapp.com",
    projectId: "project-management-tool-d43bc",
    storageBucket: "project-management-tool-d43bc.firebasestorage.app",
    messagingSenderId: "688700741962",
    appId: "1:688700741962:web:f8785d4f004e00609509b3"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Global variables
let currentUser = null;
let tasks = [];

// DOM elements
const loadingScreen = document.getElementById('loading-screen');
const loginScreen = document.getElementById('login-screen');
const mainApp = document.getElementById('main-app');
const googleSigninBtn = document.getElementById('google-signin-btn');
const signoutBtn = document.getElementById('signout-btn');
const userNameSpan = document.getElementById('user-name');
const userPhoto = document.getElementById('user-photo');
const addTaskBtn = document.getElementById('add-task-btn');
const taskModal = document.getElementById('task-modal');
const closeModal = document.querySelector('.close');
const taskForm = document.getElementById('task-form');

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    
    // Listen for authentication state changes
    auth.onAuthStateChanged(user => {
        hideLoading();
        
        if (user) {
            currentUser = user;
            showMainApp();
            loadUserTasks();
        } else {
            currentUser = null;
            showLoginScreen();
        }
    });
});

// Screen management
function showLoading() {
    loadingScreen.style.display = 'flex';
    loginScreen.style.display = 'none';
    mainApp.style.display = 'none';
}

function hideLoading() {
    loadingScreen.style.display = 'none';
}

function showLoginScreen() {
    loginScreen.style.display = 'flex';
    mainApp.style.display = 'none';
}

function showMainApp() {
    loginScreen.style.display = 'none';
    mainApp.style.display = 'block';
    
    // Update user info in navbar
    userNameSpan.textContent = currentUser.displayName;
    userPhoto.src = currentUser.photoURL;
}

// Event listeners
function setupEventListeners() {
    googleSigninBtn.addEventListener('click', signInWithGoogle);
    signoutBtn.addEventListener('click', signOut);
    addTaskBtn.addEventListener('click', openModal);
    closeModal.addEventListener('click', closeModalHandler);
    taskForm.addEventListener('submit', createTask);
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === taskModal) {
            closeModalHandler();
        }
    });
    
    // Setup drag and drop
    setupDragAndDrop();
}

// Authentication functions
async function signInWithGoogle() {
    try {
        showLoading();
        const provider = new firebase.auth.GoogleAuthProvider();
        await auth.signInWithPopup(provider);
        showNotification('Welcome! Signed in successfully.');
    } catch (error) {
        console.error('Sign in error:', error);
        showNotification('Sign in failed. Please try again.', 'error');
        hideLoading();
    }
}

async function signOut() {
    try {
        await auth.signOut();
        showNotification('Signed out successfully.');
    } catch (error) {
        console.error('Sign out error:', error);
        showNotification('Sign out failed.', 'error');
    }
}

// Firestore functions
async function loadUserTasks() {
    if (!currentUser) return;
    
    try {
        const tasksRef = db.collection('users').doc(currentUser.uid).collection('tasks');
        const snapshot = await tasksRef.orderBy('createdAt', 'desc').get();
        
        tasks = [];
        snapshot.forEach(doc => {
            tasks.push({ id: doc.id, ...doc.data() });
        });
        
        renderTasks();
    } catch (error) {
        console.error('Error loading tasks:', error);
        showNotification('Failed to load tasks.', 'error');
    }
}

async function saveTaskToFirestore(taskData) {
    if (!currentUser) return;
    
    try {
        const tasksRef = db.collection('users').doc(currentUser.uid).collection('tasks');
        const docRef = await tasksRef.add({
            ...taskData,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        return docRef.id;
    } catch (error) {
        console.error('Error saving task:', error);
        showNotification('Failed to save task.', 'error');
        return null;
    }
}

async function updateTaskInFirestore(taskId, updates) {
    if (!currentUser) return;
    
    try {
        const taskRef = db.collection('users').doc(currentUser.uid).collection('tasks').doc(taskId);
        await taskRef.update(updates);
    } catch (error) {
        console.error('Error updating task:', error);
        showNotification('Failed to update task.', 'error');
    }
}

async function deleteTaskFromFirestore(taskId) {
    if (!currentUser) return;
    
    try {
        const taskRef = db.collection('users').doc(currentUser.uid).collection('tasks').doc(taskId);
        await taskRef.delete();
    } catch (error) {
        console.error('Error deleting task:', error);
        showNotification('Failed to delete task.', 'error');
    }
}

// Task management functions
async function createTask(event) {
    event.preventDefault();
    
    const taskData = {
        title: document.getElementById('task-title').value,
        description: document.getElementById('task-description').value,
        deadline: document.getElementById('task-deadline').value,
        priority: document.getElementById('task-priority').value,
        status: 'todo'
    };
    
    // Save to Firestore
    const taskId = await saveTaskToFirestore(taskData);
    
    if (taskId) {
        // Add to local array with Firestore ID
        tasks.unshift({ id: taskId, ...taskData });
        renderTasks();
        closeModalHandler();
        showNotification('Task created successfully!');
    }
}

async function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        // Delete from Firestore
        await deleteTaskFromFirestore(taskId);
        
        // Remove from local array
        tasks = tasks.filter(task => task.id !== taskId);
        renderTasks();
        showNotification('Task deleted successfully!');
    }
}

async function moveTask(taskId, newStatus) {
    // Update in Firestore
    await updateTaskInFirestore(taskId, { status: newStatus });
    
    // Update local array
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.status = newStatus;
        renderTasks();
        showNotification(`Task moved to ${formatStatus(newStatus)}!`);
    }
}

// Render functions
function renderTasks() {
    // Clear all containers
    document.getElementById('todo-tasks').innerHTML = '';
    document.getElementById('inprogress-tasks').innerHTML = '';
    document.getElementById('done-tasks').innerHTML = '';
    
    // Count tasks by status
    const counts = { todo: 0, inprogress: 0, done: 0 };
    
    // Render each task
    tasks.forEach(task => {
        const taskElement = createTaskElement(task);
        const container = document.getElementById(`${task.status}-tasks`);
        container.appendChild(taskElement);
        counts[task.status]++;
    });
    
    // Update counts
    document.getElementById('todo-count').textContent = counts.todo;
    document.getElementById('inprogress-count').textContent = counts.inprogress;
    document.getElementById('done-count').textContent = counts.done;
}

function createTaskElement(task) {
    const taskDiv = document.createElement('div');
    taskDiv.className = 'task';
    taskDiv.draggable = true;
    taskDiv.dataset.taskId = task.id;
    
    taskDiv.innerHTML = `
        <div class="task-header">
            <div class="task-title">${task.title}</div>
            <span class="task-priority priority-${task.priority}">${task.priority.toUpperCase()}</span>
        </div>
        <div class="task-description">${task.description}</div>
        ${task.deadline ? `<div class="task-deadline">Due: ${formatDate(task.deadline)}</div>` : ''}
        <div class="task-actions">
            <button class="delete-btn" onclick="deleteTask('${task.id}')">×</button>
        </div>
    `;
    
    // Add drag event listeners
    taskDiv.addEventListener('dragstart', handleDragStart);
    taskDiv.addEventListener('dragend', handleDragEnd);
    
    return taskDiv;
}

// Modal functions
function openModal() {
    taskModal.style.display = 'block';
}

function closeModalHandler() {
    taskModal.style.display = 'none';
    taskForm.reset();
}

// Drag and drop functions
function setupDragAndDrop() {
    const taskContainers = document.querySelectorAll('.tasks');
    
    taskContainers.forEach(container => {
        container.addEventListener('dragover', handleDragOver);
        container.addEventListener('drop', handleDrop);
        container.addEventListener('dragenter', handleDragEnter);
        container.addEventListener('dragleave', handleDragLeave);
    });
}

function handleDragStart(event) {
    event.dataTransfer.setData('text/plain', event.target.dataset.taskId);
    event.target.classList.add('dragging');
}

function handleDragEnd(event) {
    event.target.classList.remove('dragging');
}

function handleDragOver(event) {
    event.preventDefault();
}

function handleDragEnter(event) {
    event.preventDefault();
    if (event.target.classList.contains('tasks')) {
        event.target.classList.add('drag-over');
    }
}

function handleDragLeave(event) {
    if (event.target.classList.contains('tasks')) {
        event.target.classList.remove('drag-over');
    }
}

function handleDrop(event) {
    event.preventDefault();
    
    const taskId = event.dataTransfer.getData('text/plain');
    const newStatus = event.target.id.replace('-tasks', '');
    
    // Move task
    moveTask(taskId, newStatus);
    
    // Remove drag over effect
    event.target.classList.remove('drag-over');
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString();
}

function formatStatus(status) {
    const statusMap = {
        'todo': 'To Do',
        'inprogress': 'In Progress',
        'done': 'Done'
    };
    return statusMap[status] || status;
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    const bgColor = type === 'error' ? '#f44336' : '#4CAF50';
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        color: white;
        padding: 12px 24px;
        border-radius: 6px;
        z-index: 1001;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (document.body.contains(notification)) {
            document.body.removeChild(notification);
        }
    }, 3000);
}