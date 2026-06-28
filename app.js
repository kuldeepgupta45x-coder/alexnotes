/* ==========================================================================
   AETHERNOTES STATE & UI CONTROLLER
   ========================================================================== */

// Global Application State
let notes = [];
let tasks = [];
let settings = {
    theme: 'theme-glass-dark',
    geminiApiKey: '',
    geminiModel: 'gemini-2.5-flash',
    fallbackParser: true
};

// UI Elements
const els = {
    // Navigation
    menuItems: document.querySelectorAll('.menu-item'),
    panels: document.querySelectorAll('.view-panel'),
    pendingTasksBadge: document.getElementById('pending-tasks-badge'),
    aiStatusIndicator: document.getElementById('ai-status-indicator'),
    aiStatusText: document.getElementById('ai-status-text'),
    
    // Notes Panel
    notesSearch: document.getElementById('notes-search'),
    notesFilterTag: document.getElementById('notes-filter-tag'),
    notesGrid: document.getElementById('notes-grid'),
    btnNewNote: document.getElementById('btn-new-note'),
    btnEmptyNote: document.getElementById('btn-empty-note'),
    notesEmptyState: document.getElementById('notes-empty-state'),
    
    // Tasks Panel
    btnQuickTask: document.getElementById('btn-quick-task'),
    timeframeBtns: document.querySelectorAll('.timeframe-btn'),
    tasksTodo: document.getElementById('tasks-todo-list'),
    tasksProgress: document.getElementById('tasks-progress-list'),
    tasksCompleted: document.getElementById('tasks-completed-list'),
    countTodo: document.getElementById('count-todo'),
    countProgress: document.getElementById('count-progress'),
    countCompleted: document.getElementById('count-completed'),
    
    // Settings Panel
    themeSwatches: document.querySelectorAll('.theme-swatch'),
    geminiApiKeyInput: document.getElementById('gemini-api-key'),
    toggleKeyVisibilityBtn: document.getElementById('toggle-key-visibility'),
    geminiModelSelect: document.getElementById('gemini-model'),
    fallbackCheckbox: document.getElementById('fallback-parser-checkbox'),
    btnSaveAi: document.getElementById('btn-save-ai'),
    btnTestAi: document.getElementById('btn-test-ai'),
    aiTestResult: document.getElementById('ai-test-result'),
    btnExportData: document.getElementById('btn-export-data'),
    importDataFile: document.getElementById('import-data-file'),
    btnWipeData: document.getElementById('btn-wipe-data'),
    
    // Note Modal
    noteModal: document.getElementById('note-modal'),
    noteModalTitle: document.getElementById('note-modal-title'),
    noteTitleInput: document.getElementById('note-title-input'),
    noteContentInput: document.getElementById('note-content-input'),
    noteTagsInput: document.getElementById('note-tags-input'),
    colorBtns: document.querySelectorAll('.color-btn'),
    btnSaveNoteModal: document.getElementById('btn-save-note-modal'),
    btnCancelNoteModal: document.getElementById('btn-cancel-note-modal'),
    btnCloseNoteModal: document.getElementById('btn-close-note-modal'),
    
    // Task Modal
    taskModal: document.getElementById('task-modal'),
    taskModalTitle: document.getElementById('task-modal-title'),
    taskDescInput: document.getElementById('task-desc-input'),
    taskTimeframeInput: document.getElementById('task-timeframe-input'),
    taskPriorityInput: document.getElementById('task-priority-input'),
    taskDueInput: document.getElementById('task-due-input'),
    taskStatusInput: document.getElementById('task-status-input'),
    btnSaveTaskModal: document.getElementById('btn-save-task-modal'),
    btnCancelTaskModal: document.getElementById('btn-cancel-task-modal'),
    btnCloseTaskModal: document.getElementById('btn-close-task-modal'),
};

// Current active views/states
let currentView = 'notes-view';
let currentTaskTimeframe = 'day';
let editingNoteId = null;
let editingTaskId = null;
let selectedNoteColor = 'accent-default';

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initTheme();
    setupNavigation();
    setupNoteEvents();
    setupTaskEvents();
    setupSettingsEvents();
    setupModalEvents();
    
    renderNotes();
    renderTasks();
    updateTagFilterDropdown();
    updateSidebarBadges();
    updateAiConnectionStatus();
});

// Load everything from local storage
function loadData() {
    try {
        const storedNotes = localStorage.getItem('alex_notes');
        if (storedNotes) notes = JSON.parse(storedNotes);
        
        const storedTasks = localStorage.getItem('alex_tasks');
        if (storedTasks) tasks = JSON.parse(storedTasks);
        
        const storedSettings = localStorage.getItem('alex_settings');
        if (storedSettings) {
            settings = { ...settings, ...JSON.parse(storedSettings) };
        }
    } catch (e) {
        console.error("Failed to load local storage data:", e);
    }
}

// Initialize Visual Themes
function initTheme() {
    document.body.className = '';
    document.body.classList.add(settings.theme || 'theme-glass-dark');
    
    // Active theme swatch check
    els.themeSwatches.forEach(swatch => {
        if (swatch.dataset.theme === settings.theme) {
            swatch.classList.add('active');
        } else {
            swatch.classList.remove('active');
        }
    });
    
    // Set settings page field inputs
    els.geminiApiKeyInput.value = settings.geminiApiKey || '';
    els.geminiModelSelect.value = settings.geminiModel || 'gemini-2.5-flash';
    els.fallbackCheckbox.checked = settings.fallbackParser;
}

// View switcher navigation
function setupNavigation() {
    els.menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const target = item.dataset.target;
            if (!target) return;
            
            // Toggle active menu
            els.menuItems.forEach(el => el.classList.remove('active'));
            item.classList.add('active');
            
            // Toggle view panels
            els.panels.forEach(panel => {
                if (panel.id === target) {
                    panel.classList.add('active');
                } else {
                    panel.classList.remove('active');
                }
            });
            
            currentView = target;
        });
    });
}

/* ==========================================================================
   NOTES CONTROLLER
   ========================================================================== */
function setupNoteEvents() {
    els.btnNewNote.addEventListener('click', () => openNoteModal());
    els.btnEmptyNote.addEventListener('click', () => openNoteModal());
    
    // Search & Filter
    els.notesSearch.addEventListener('input', () => renderNotes());
    els.notesFilterTag.addEventListener('change', () => renderNotes());
    
    // Note Color Pickers
    els.colorBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            els.colorBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedNoteColor = btn.dataset.color;
        });
    });
}

function openNoteModal(noteId = null) {
    editingNoteId = noteId;
    if (noteId) {
        const note = notes.find(n => n.id === noteId);
        if (!note) return;
        
        els.noteModalTitle.textContent = 'Edit Note';
        els.noteTitleInput.value = note.title;
        els.noteContentInput.value = note.content;
        els.noteTagsInput.value = note.tags ? note.tags.join(', ') : '';
        selectedNoteColor = note.color || 'accent-default';
    } else {
        els.noteModalTitle.textContent = 'Create Note';
        els.noteTitleInput.value = '';
        els.noteContentInput.value = '';
        els.noteTagsInput.value = '';
        selectedNoteColor = 'accent-default';
    }
    
    // Color Swatch Selection reset
    els.colorBtns.forEach(btn => {
        if (btn.dataset.color === selectedNoteColor) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    els.noteModal.classList.add('active');
    els.noteTitleInput.focus();
}

function saveNoteFromModal() {
    const title = els.noteTitleInput.value.trim() || 'Untitled Note';
    const content = els.noteContentInput.value.trim();
    const tagsString = els.noteTagsInput.value.trim();
    
    // Parse tags array
    const tags = tagsString 
        ? tagsString.split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag.length > 0)
        : [];
        
    if (!content) {
        alert("Please add some content to your note!");
        return;
    }
    
    if (editingNoteId) {
        // Edit mode
        notes = notes.map(note => {
            if (note.id === editingNoteId) {
                return {
                    ...note,
                    title,
                    content,
                    tags,
                    color: selectedNoteColor,
                    date: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})
                };
            }
            return note;
        });
    } else {
        // Create mode
        const newNote = {
            id: Date.now().toString(),
            title,
            content,
            tags,
            color: selectedNoteColor,
            date: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})
        };
        notes.unshift(newNote);
    }
    
    localStorage.setItem('alex_notes', JSON.stringify(notes));
    renderNotes();
    updateTagFilterDropdown();
    closeAllModals();
}

function deleteNote(noteId) {
    if (confirm("Are you sure you want to delete this note?")) {
        notes = notes.filter(n => n.id !== noteId);
        localStorage.setItem('alex_notes', JSON.stringify(notes));
        renderNotes();
        updateTagFilterDropdown();
    }
}

function renderNotes() {
    const searchQuery = els.notesSearch.value.trim().toLowerCase();
    const filterTag = els.notesFilterTag.value;
    
    // Filter logic
    const filteredNotes = notes.filter(note => {
        const matchesSearch = note.title.toLowerCase().includes(searchQuery) || 
                              note.content.toLowerCase().includes(searchQuery) ||
                              (note.tags && note.tags.some(t => t.includes(searchQuery)));
                              
        const matchesTag = !filterTag || (note.tags && note.tags.includes(filterTag));
        
        return matchesSearch && matchesTag;
    });
    
    // UI Render
    els.notesGrid.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        els.notesGrid.appendChild(els.notesEmptyState);
        els.notesEmptyState.style.display = 'flex';
    } else {
        els.notesEmptyState.style.display = 'none';
        
        filteredNotes.forEach(note => {
            const card = document.createElement('div');
            card.className = `note-card ${note.color || 'accent-default'}`;
            
            // Format tags
            const tagsHTML = note.tags && note.tags.length > 0
                ? note.tags.map(t => `<span class="tag-badge">#${t}</span>`).join('')
                : '';
                
            card.innerHTML = `
                <div class="note-header">
                    <h3 class="note-title" title="${note.title}">${note.title}</h3>
                    <div class="note-actions">
                        <button class="note-card-btn edit" onclick="event.stopPropagation(); openNoteModal('${note.id}')" title="Edit Note">
                            <i data-lucide="edit-3"></i>
                        </button>
                        <button class="note-card-btn delete" onclick="event.stopPropagation(); deleteNote('${note.id}')" title="Delete Note">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
                <div class="note-body">${note.content}</div>
                <div class="note-footer">
                    <span class="note-date">${note.date}</span>
                    <div class="note-tags">${tagsHTML}</div>
                </div>
            `;
            
            card.addEventListener('click', () => openNoteModal(note.id));
            els.notesGrid.appendChild(card);
        });
        
        lucide.createIcons();
    }
}

function updateTagFilterDropdown() {
    const allTags = new Set();
    notes.forEach(note => {
        if (note.tags) note.tags.forEach(tag => allTags.add(tag));
    });
    
    const previousVal = els.notesFilterTag.value;
    els.notesFilterTag.innerHTML = '<option value="">All Tags</option>';
    
    Array.from(allTags).sort().forEach(tag => {
        const option = document.createElement('option');
        option.value = tag;
        option.textContent = `#${tag}`;
        if (tag === previousVal) option.selected = true;
        els.notesFilterTag.appendChild(option);
    });
}

// Global functions for inline actions in grid cards
window.openNoteModal = openNoteModal;
window.deleteNote = deleteNote;

/* ==========================================================================
   TASKS PLANNER CONTROLLER
   ========================================================================== */
function setupTaskEvents() {
    els.btnQuickTask.addEventListener('click', () => openTaskModal());
    
    // Timeframe selector tabs
    els.timeframeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            els.timeframeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentTaskTimeframe = btn.dataset.timeframe;
            renderTasks();
        });
    });
}

function openTaskModal(taskId = null) {
    editingTaskId = taskId;
    if (taskId) {
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;
        
        els.taskModalTitle.textContent = 'Edit Task';
        els.taskDescInput.value = task.description;
        els.taskTimeframeInput.value = task.timeframe;
        els.taskPriorityInput.value = task.priority;
        els.taskDueInput.value = task.due || '';
        els.taskStatusInput.value = task.status;
    } else {
        els.taskModalTitle.textContent = 'Add Task';
        els.taskDescInput.value = '';
        els.taskTimeframeInput.value = currentTaskTimeframe;
        els.taskPriorityInput.value = 'medium';
        els.taskDueInput.value = '';
        els.taskStatusInput.value = 'todo';
    }
    
    els.taskModal.classList.add('active');
    els.taskDescInput.focus();
}

function saveTaskFromModal() {
    const description = els.taskDescInput.value.trim();
    const timeframe = els.taskTimeframeInput.value;
    const priority = els.taskPriorityInput.value;
    const due = els.taskDueInput.value.trim();
    const status = els.taskStatusInput.value;
    
    if (!description) {
        alert("Please enter a task description!");
        return;
    }
    
    if (editingTaskId) {
        // Edit mode
        tasks = tasks.map(t => {
            if (t.id === editingTaskId) {
                return { ...t, description, timeframe, priority, due, status };
            }
            return t;
        });
    } else {
        // Create mode
        const newTask = {
            id: Date.now().toString(),
            description,
            timeframe,
            priority,
            due,
            status
        };
        tasks.push(newTask);
    }
    
    localStorage.setItem('alex_tasks', JSON.stringify(tasks));
    renderTasks();
    updateSidebarBadges();
    closeAllModals();
}

function deleteTask(taskId) {
    if (confirm("Are you sure you want to delete this task?")) {
        tasks = tasks.filter(t => t.id !== taskId);
        localStorage.setItem('alex_tasks', JSON.stringify(tasks));
        renderTasks();
        updateSidebarBadges();
    }
}

function toggleTaskComplete(taskId) {
    tasks = tasks.map(t => {
        if (t.id === taskId) {
            const nextStatus = t.status === 'completed' ? 'todo' : 'completed';
            return { ...t, status: nextStatus };
        }
        return t;
    });
    localStorage.setItem('alex_tasks', JSON.stringify(tasks));
    renderTasks();
    updateSidebarBadges();
}

function moveTaskStatus(taskId, targetStatus) {
    tasks = tasks.map(t => {
        if (t.id === taskId) {
            return { ...t, status: targetStatus };
        }
        return t;
    });
    localStorage.setItem('alex_tasks', JSON.stringify(tasks));
    renderTasks();
    updateSidebarBadges();
}

function renderTasks() {
    // Columns lists clear
    els.tasksTodo.innerHTML = '';
    els.tasksProgress.innerHTML = '';
    els.tasksCompleted.innerHTML = '';
    
    // Filter active timeframe
    const currentTasks = tasks.filter(t => t.timeframe === currentTaskTimeframe);
    
    let countTodo = 0;
    let countProgress = 0;
    let countCompleted = 0;
    
    currentTasks.forEach(task => {
        const isDone = task.status === 'completed';
        const card = document.createElement('div');
        card.className = `task-card ${isDone ? 'done' : ''}`;
        card.draggable = true;
        card.dataset.id = task.id;
        
        // Drag events
        card.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', task.id);
            card.style.opacity = '0.5';
        });
        card.addEventListener('dragend', () => {
            card.style.opacity = '1';
        });
        
        const dueHTML = task.due 
            ? `<div class="task-due"><i data-lucide="clock"></i><span>${task.due}</span></div>`
            : '<div></div>';
            
        const checkIcon = isDone ? 'check-circle' : 'circle';
        
        // Actions buttons depending on current status
        let movementButtons = '';
        if (task.status === 'todo') {
            movementButtons = `
                <button class="task-action-btn" onclick="moveTaskStatus('${task.id}', 'progress')" title="Start Task">
                    <i data-lucide="play" style="width:14px;height:14px;color:var(--neon-blue);"></i>
                </button>
            `;
        } else if (task.status === 'progress') {
            movementButtons = `
                <button class="task-action-btn" onclick="moveTaskStatus('${task.id}', 'todo')" title="Put on Hold">
                    <i data-lucide="pause" style="width:14px;height:14px;color:var(--neon-yellow);"></i>
                </button>
            `;
        }
        
        card.innerHTML = `
            <div class="task-desc">${task.description}</div>
            <div class="task-meta">
                <span class="task-priority-badge priority-${task.priority}">${task.priority}</span>
                ${dueHTML}
            </div>
            <div class="task-card-actions">
                ${movementButtons}
                <button class="task-action-btn edit" onclick="openTaskModal('${task.id}')" title="Edit Details">
                    <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
                </button>
                <button class="task-action-btn check" onclick="toggleTaskComplete('${task.id}')" title="${isDone ? 'Mark Incomplete' : 'Complete Task'}">
                    <i data-lucide="${checkIcon}" style="width:14px;height:14px;"></i>
                </button>
                <button class="task-action-btn delete" onclick="deleteTask('${task.id}')" title="Delete Task">
                    <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                </button>
            </div>
        `;
        
        // Append to appropriate list
        if (task.status === 'todo') {
            els.tasksTodo.appendChild(card);
            countTodo++;
        } else if (task.status === 'progress') {
            els.tasksProgress.appendChild(card);
            countProgress++;
        } else {
            els.tasksCompleted.appendChild(card);
            countCompleted++;
        }
    });
    
    // Update count labels
    els.countTodo.textContent = countTodo;
    els.countProgress.textContent = countProgress;
    els.countCompleted.textContent = countCompleted;
    
    // Register Drop zone listeners (HTML Drag & Drop APIs)
    setupDragAndDropZones();
    
    lucide.createIcons();
}

function setupDragAndDropZones() {
    const columns = [
        { el: els.tasksTodo, status: 'todo' },
        { el: els.tasksProgress, status: 'progress' },
        { el: els.tasksCompleted, status: 'completed' }
    ];
    
    columns.forEach(col => {
        const zone = col.el.parentElement; // Column container
        
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            zone.style.background = 'rgba(255, 255, 255, 0.02)';
        });
        
        zone.addEventListener('dragleave', () => {
            zone.style.background = '';
        });
        
        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.style.background = '';
            const taskId = e.dataTransfer.getData('text/plain');
            if (taskId) {
                moveTaskStatus(taskId, col.status);
            }
        });
    });
}

function updateSidebarBadges() {
    const pendingCount = tasks.filter(t => t.status !== 'completed').length;
    els.pendingTasksBadge.textContent = pendingCount;
    if (pendingCount === 0) {
        els.pendingTasksBadge.style.display = 'none';
    } else {
        els.pendingTasksBadge.style.display = 'inline-block';
    }
}

// Window references for inline execution
window.openTaskModal = openTaskModal;
window.deleteTask = deleteTask;
window.toggleTaskComplete = toggleTaskComplete;
window.moveTaskStatus = moveTaskStatus;

/* ==========================================================================
   SETTINGS & API CONNECTIONS
   ========================================================================== */
function setupSettingsEvents() {
    // Theme switching Swatches
    els.themeSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            els.themeSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            
            const selectedTheme = swatch.dataset.theme;
            settings.theme = selectedTheme;
            
            document.body.className = '';
            document.body.classList.add(selectedTheme);
            
            localStorage.setItem('alex_settings', JSON.stringify(settings));
            alexShowNotification("Theme changed successfully!", "success");
        });
    });
    
    // Toggle Password/API key visibility
    els.toggleKeyVisibilityBtn.addEventListener('click', () => {
        const type = els.geminiApiKeyInput.type === 'password' ? 'text' : 'password';
        els.geminiApiKeyInput.type = type;
        
        const eyeIcon = els.toggleKeyVisibilityBtn.querySelector('i');
        if (type === 'text') {
            eyeIcon.setAttribute('data-lucide', 'eye-off');
        } else {
            eyeIcon.setAttribute('data-lucide', 'eye');
        }
        lucide.createIcons();
    });
    
    // Save AI configs
    els.btnSaveAi.addEventListener('click', () => {
        settings.geminiApiKey = els.geminiApiKeyInput.value.trim();
        settings.geminiModel = els.geminiModelSelect.value;
        settings.fallbackParser = els.fallbackCheckbox.checked;
        
        localStorage.setItem('alex_settings', JSON.stringify(settings));
        alexShowNotification("AI Config saved!", "success");
        updateAiConnectionStatus();
    });
    
    // Test AI connection button
    els.btnTestAi.addEventListener('click', async () => {
        const key = els.geminiApiKeyInput.value.trim();
        const model = els.geminiModelSelect.value;
        
        if (!key) {
            showAiTestResult("Please input an API Key before testing.", "error");
            return;
        }
        
        els.btnTestAi.textContent = "Testing...";
        els.btnTestAi.disabled = true;
        
        try {
            const hasAccess = await window.testGeminiConnection(key, model);
            if (hasAccess) {
                showAiTestResult("Connection Successful! AI chatbot is ready.", "success");
            } else {
                showAiTestResult("API Error. Key might be invalid or model restricted.", "error");
            }
        } catch (err) {
            console.error(err);
            showAiTestResult("Network Error. Check your internet or console.", "error");
        } finally {
            els.btnTestAi.textContent = "Test Connection";
            els.btnTestAi.disabled = false;
        }
    });
    
    // Backup Export Workspace
    els.btnExportData.addEventListener('click', () => {
        const payload = {
            notes,
            tasks,
            settings: { ...settings, geminiApiKey: '' } // Keep key private in exports
        };
        
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `alexnotes_backup_${Date.now()}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        alexShowNotification("Workspace data exported successfully!", "success");
    });
    
    // Backup Import Workspace
    els.importDataFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const parsed = JSON.parse(event.target.result);
                if (parsed.notes) notes = parsed.notes;
                if (parsed.tasks) tasks = parsed.tasks;
                if (parsed.settings) {
                    // Do not overwrite Gemini key if import doesn't contain one
                    const originalKey = settings.geminiApiKey;
                    settings = { ...settings, ...parsed.settings };
                    if (!settings.geminiApiKey && originalKey) {
                        settings.geminiApiKey = originalKey;
                    }
                }
                
                localStorage.setItem('alex_notes', JSON.stringify(notes));
                localStorage.setItem('alex_tasks', JSON.stringify(tasks));
                localStorage.setItem('alex_settings', JSON.stringify(settings));
                
                // Re-render everything
                initTheme();
                renderNotes();
                renderTasks();
                updateTagFilterDropdown();
                updateSidebarBadges();
                updateAiConnectionStatus();
                
                alexShowNotification("Workspace data imported successfully!", "success");
            } catch (err) {
                alert("Invalid backup file structure. Import aborted.");
            }
        };
        reader.readAsText(file);
    });
    
    // Wipe Data
    els.btnWipeData.addEventListener('click', () => {
        if (confirm("WARNING: This will permanently wipe all notes, tasks, and configuration keys. Are you sure?")) {
            localStorage.clear();
            notes = [];
            tasks = [];
            settings = {
                theme: 'theme-glass-dark',
                geminiApiKey: '',
                geminiModel: 'gemini-2.5-flash',
                fallbackParser: true
            };
            
            initTheme();
            renderNotes();
            renderTasks();
            updateTagFilterDropdown();
            updateSidebarBadges();
            updateAiConnectionStatus();
            
            alexShowNotification("All workspace data has been cleared.", "info");
        }
    });
}

function showAiTestResult(message, type) {
    els.aiTestResult.textContent = message;
    els.aiTestResult.className = `test-result-indicator ${type}`;
    setTimeout(() => {
        els.aiTestResult.style.display = 'none';
    }, 6000);
}

function updateAiConnectionStatus() {
    if (settings.geminiApiKey) {
        els.aiStatusIndicator.className = 'status-indicator gemini';
        els.aiStatusText.textContent = 'Gemini Active';
    } else {
        els.aiStatusIndicator.className = 'status-indicator online';
        els.aiStatusText.textContent = 'AI Offline Parser';
    }
}

/* ==========================================================================
   MODAL WINDOW CORE HANDLERS
   ========================================================================== */
function setupModalEvents() {
    // Note Modal
    els.btnSaveNoteModal.addEventListener('click', saveNoteFromModal);
    els.btnCancelNoteModal.addEventListener('click', closeAllModals);
    els.btnCloseNoteModal.addEventListener('click', closeAllModals);
    
    // Task Modal
    els.btnSaveTaskModal.addEventListener('click', saveTaskFromModal);
    els.btnCancelTaskModal.addEventListener('click', closeAllModals);
    els.btnCloseTaskModal.addEventListener('click', closeAllModals);
    
    // Close on overlay clicking
    const modalOverlays = document.querySelectorAll('.modal-overlay');
    modalOverlays.forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeAllModals();
        });
    });
}

function closeAllModals() {
    els.noteModal.classList.remove('active');
    els.taskModal.classList.remove('active');
    editingNoteId = null;
    editingTaskId = null;
}

/* ==========================================================================
   EXTERNAL GLOBAL API HOOKS FOR AI CHATBOT
   ========================================================================== */
function alexAddTask(description, timeframe = 'day', priority = 'medium', due = '') {
    const validTimeframes = ['day', 'week', 'month'];
    const validPriorities = ['low', 'medium', 'high'];
    
    const taskTimeframe = validTimeframes.includes(timeframe.toLowerCase()) ? timeframe.toLowerCase() : 'day';
    const taskPriority = validPriorities.includes(priority.toLowerCase()) ? priority.toLowerCase() : 'medium';
    
    const newTask = {
        id: Date.now().toString(),
        description,
        timeframe: taskTimeframe,
        priority: taskPriority,
        due,
        status: 'todo'
    };
    
    tasks.push(newTask);
    localStorage.setItem('alex_tasks', JSON.stringify(tasks));
    
    // Render and flash if tasks tab is open
    renderTasks();
    updateSidebarBadges();
    
    alexShowNotification(`Task Scheduled: "${description.substring(0,25)}..." -> ${taskTimeframe.toUpperCase()}`, "success");
    return newTask;
}

function alexCreateNote(title, content, tags = [], color = 'accent-default') {
    const newNote = {
        id: Date.now().toString(),
        title: title || 'AI Brainstorm Note',
        content,
        tags: Array.isArray(tags) ? tags : [],
        color: color || 'accent-default',
        date: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})
    };
    
    notes.unshift(newNote);
    localStorage.setItem('alex_notes', JSON.stringify(notes));
    
    renderNotes();
    updateTagFilterDropdown();
    
    alexShowNotification(`Note Saved: "${newNote.title}"`, "success");
    return newNote;
}

function alexShowNotification(text, type = 'info') {
    // Beautiful floating toast notification
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.bottom = '24px';
    toast.style.left = '24px';
    toast.style.padding = '12px 20px';
    toast.style.borderRadius = 'var(--border-radius-md)';
    toast.style.color = '#ffffff';
    toast.style.fontSize = '14px';
    toast.style.fontWeight = '500';
    toast.style.zIndex = '999999';
    toast.style.backdropFilter = 'var(--backdrop-blur)';
    toast.style.boxShadow = 'var(--shadow-main)';
    toast.style.transition = 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    toast.style.transform = 'translateY(100px)';
    toast.style.opacity = '0';
    
    if (type === 'success') {
        toast.style.background = 'rgba(57, 255, 20, 0.15)';
        toast.style.border = '1px solid var(--neon-green)';
        toast.innerHTML = `<span style="color:var(--neon-green); margin-right:8px;">✔</span> ${text}`;
    } else if (type === 'error') {
        toast.style.background = 'rgba(255, 0, 127, 0.15)';
        toast.style.border = '1px solid var(--neon-pink)';
        toast.innerHTML = `<span style="color:var(--neon-pink); margin-right:8px;">✘</span> ${text}`;
    } else {
        toast.style.background = 'rgba(255, 255, 255, 0.1)';
        toast.style.border = '1px solid var(--border-color)';
        toast.innerHTML = `<span style="color:var(--accent-primary); margin-right:8px;">ℹ</span> ${text}`;
    }
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    }, 50);
    
    // Animate out
    setTimeout(() => {
        toast.style.transform = 'translateY(20px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Expose hooks on window scope for AI module
window.alexAddTask = alexAddTask;
window.alexCreateNote = alexCreateNote;
window.alexShowNotification = alexShowNotification;
window.alexNotesState = {
    getNotes: () => notes,
    getTasks: () => tasks,
    getSettings: () => settings
};
