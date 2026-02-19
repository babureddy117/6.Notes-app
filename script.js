// State
let notes = [];
let editingNoteId = null;
let currentFilter = 'all';
let draggedElement = null;

// DOM Elements
const notesGrid = document.getElementById('notesGrid');
const emptyState = document.getElementById('emptyState');
const addNoteBtn = document.getElementById('addNoteBtn');
const emptyAddBtn = document.getElementById('emptyAddBtn');
const noteModal = document.getElementById('noteModal');
const confirmModal = document.getElementById('confirmModal');
const closeModal = document.getElementById('closeModal');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const noteTitle = document.getElementById('noteTitle');
const noteContent = document.getElementById('noteContent');
const noteCategory = document.getElementById('noteCategory');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const themeToggle = document.getElementById('themeToggle');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const fileInput = document.getElementById('fileInput');
const clearAllBtn = document.getElementById('clearAllBtn');
const cancelClear = document.getElementById('cancelClear');
const confirmClear = document.getElementById('confirmClear');
const noteCount = document.getElementById('noteCount');
const charCount = document.getElementById('charCount');
const wordCount = document.getElementById('wordCount');
const colorBtns = document.querySelectorAll('.color-btn');

let selectedColor = '#ffffff';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadNotes();
    loadTheme();
    renderNotes();
    updateStats();
    
    addNoteBtn.addEventListener('click', openNewNoteModal);
    emptyAddBtn.addEventListener('click', openNewNoteModal);
    closeModal.addEventListener('click', closeNoteModal);
    saveNoteBtn.addEventListener('click', saveNote);
    searchInput.addEventListener('input', handleSearch);
    categoryFilter.addEventListener('change', handleFilter);
    themeToggle.addEventListener('click', toggleTheme);
    exportBtn.addEventListener('click', exportNotes);
    importBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', importNotes);
    clearAllBtn.addEventListener('click', () => confirmModal.classList.remove('hidden'));
    cancelClear.addEventListener('click', () => confirmModal.classList.add('hidden'));
    confirmClear.addEventListener('click', clearAllNotes);
    noteContent.addEventListener('input', updateCounters);
    
    colorBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            colorBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedColor = btn.dataset.color;
        });
    });
    
    noteModal.addEventListener('click', (e) => {
        if (e.target === noteModal) closeNoteModal();
    });
});

// Load Notes from LocalStorage
const loadNotes = () => {
    const saved = localStorage.getItem('notes');
    notes = saved ? JSON.parse(saved) : [];
};

// Save Notes to LocalStorage
const saveNotes = () => {
    localStorage.setItem('notes', JSON.stringify(notes));
};

// Load Theme
const loadTheme = () => {
    const theme = localStorage.getItem('theme') || 'light';
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
};

// Toggle Theme
const toggleTheme = () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
};

// Open New Note Modal
const openNewNoteModal = () => {
    editingNoteId = null;
    noteTitle.value = '';
    noteContent.value = '';
    noteCategory.value = 'personal';
    selectedColor = '#ffffff';
    colorBtns.forEach(btn => btn.classList.remove('active'));
    colorBtns[0].classList.add('active');
    updateCounters();
    noteModal.classList.remove('hidden');
    noteTitle.focus();
};

// Close Note Modal
const closeNoteModal = () => {
    noteModal.classList.add('hidden');
    editingNoteId = null;
};

// Save Note
const saveNote = () => {
    const title = noteTitle.value.trim();
    const content = noteContent.value.trim();
    
    if (!title && !content) return;
    
    const now = new Date();
    
    if (editingNoteId) {
        const note = notes.find(n => n.id === editingNoteId);
        note.title = title || 'Untitled';
        note.content = content;
        note.category = noteCategory.value;
        note.color = selectedColor;
        note.updatedAt = now.toISOString();
    } else {
        const newNote = {
            id: Date.now(),
            title: title || 'Untitled',
            content: content,
            category: noteCategory.value,
            color: selectedColor,
            pinned: false,
            createdAt: now.toISOString(),
            updatedAt: now.toISOString()
        };
        notes.unshift(newNote);
    }
    
    saveNotes();
    renderNotes();
    updateStats();
    closeNoteModal();
};

// Render Notes
const renderNotes = () => {
    const filteredNotes = getFilteredNotes();
    
    if (filteredNotes.length === 0) {
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    const pinnedNotes = filteredNotes.filter(n => n.pinned);
    const unpinnedNotes = filteredNotes.filter(n => !n.pinned);
    const sortedNotes = [...pinnedNotes, ...unpinnedNotes];
    
    notesGrid.innerHTML = sortedNotes.map(note => createNoteCard(note)).join('');
    
    attachNoteEvents();
};

// Create Note Card HTML
const createNoteCard = (note) => {
    const date = new Date(note.updatedAt);
    const formattedDate = date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    return `
        <div class="note-card ${note.pinned ? 'pinned' : ''}" 
             data-id="${note.id}" 
             draggable="true"
             style="background-color: ${note.color}">
            <div class="note-header">
                <h3 class="note-title">${note.title}</h3>
                <div class="note-actions">
                    <button class="note-btn pin-btn" title="${note.pinned ? 'Unpin' : 'Pin'}">${note.pinned ? '📌' : '📍'}</button>
                    <button class="note-btn edit-btn" title="Edit">✏️</button>
                    <button class="note-btn delete-btn" title="Delete">🗑️</button>
                </div>
            </div>
            <p class="note-content">${note.content}</p>
            <div class="note-footer">
                <span class="note-category">${note.category}</span>
                <span class="note-date">${formattedDate}</span>
            </div>
        </div>
    `;
};

// Attach Note Events
const attachNoteEvents = () => {
    document.querySelectorAll('.note-card').forEach(card => {
        const id = parseInt(card.dataset.id);
        
        card.querySelector('.edit-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            editNote(id);
        });
        
        card.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteNote(id);
        });
        
        card.querySelector('.pin-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            togglePin(id);
        });
        
        // Drag and Drop
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
        card.addEventListener('dragover', handleDragOver);
        card.addEventListener('drop', handleDrop);
    });
};

// Edit Note
const editNote = (id) => {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    
    editingNoteId = id;
    noteTitle.value = note.title;
    noteContent.value = note.content;
    noteCategory.value = note.category;
    selectedColor = note.color;
    
    colorBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.color === note.color) {
            btn.classList.add('active');
        }
    });
    
    updateCounters();
    noteModal.classList.remove('hidden');
    noteTitle.focus();
};

// Delete Note
const deleteNote = (id) => {
    notes = notes.filter(n => n.id !== id);
    saveNotes();
    renderNotes();
    updateStats();
};

// Toggle Pin
const togglePin = (id) => {
    const note = notes.find(n => n.id === id);
    if (note) {
        note.pinned = !note.pinned;
        saveNotes();
        renderNotes();
    }
};

// Handle Search
const handleSearch = (e) => {
    renderNotes();
};

// Handle Filter
const handleFilter = (e) => {
    currentFilter = e.target.value;
    renderNotes();
};

// Get Filtered Notes
const getFilteredNotes = () => {
    let filtered = notes;
    
    // Category filter
    if (currentFilter !== 'all') {
        filtered = filtered.filter(n => n.category === currentFilter);
    }
    
    // Search filter
    const searchTerm = searchInput.value.toLowerCase();
    if (searchTerm) {
        filtered = filtered.filter(n => 
            n.title.toLowerCase().includes(searchTerm) || 
            n.content.toLowerCase().includes(searchTerm)
        );
    }
    
    return filtered;
};

// Update Stats
const updateStats = () => {
    const count = notes.length;
    noteCount.textContent = `${count} ${count === 1 ? 'note' : 'notes'}`;
};

// Update Counters
const updateCounters = () => {
    const text = noteContent.value;
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    
    charCount.textContent = `${chars} character${chars !== 1 ? 's' : ''}`;
    wordCount.textContent = `${words} word${words !== 1 ? 's' : ''}`;
};

// Export Notes
const exportNotes = () => {
    const dataStr = JSON.stringify(notes, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `notes-backup-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
};

// Import Notes
const importNotes = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const importedNotes = JSON.parse(event.target.result);
            notes = [...notes, ...importedNotes];
            saveNotes();
            renderNotes();
            updateStats();
        } catch (error) {
            alert('Invalid file format');
        }
    };
    reader.readAsText(file);
    fileInput.value = '';
};

// Clear All Notes
const clearAllNotes = () => {
    notes = [];
    saveNotes();
    renderNotes();
    updateStats();
    confirmModal.classList.add('hidden');
};

// Drag and Drop Handlers
const handleDragStart = (e) => {
    draggedElement = e.target;
    e.target.classList.add('dragging');
};

const handleDragEnd = (e) => {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.note-card').forEach(card => {
        card.classList.remove('drag-over');
    });
};

const handleDragOver = (e) => {
    e.preventDefault();
    const afterElement = getDragAfterElement(notesGrid, e.clientY);
    const dragging = document.querySelector('.dragging');
    
    if (afterElement == null) {
        notesGrid.appendChild(dragging);
    } else {
        notesGrid.insertBefore(dragging, afterElement);
    }
};

const handleDrop = (e) => {
    e.preventDefault();
    
    const cards = [...document.querySelectorAll('.note-card')];
    const newOrder = cards.map(card => parseInt(card.dataset.id));
    
    notes.sort((a, b) => {
        return newOrder.indexOf(a.id) - newOrder.indexOf(b.id);
    });
    
    saveNotes();
};

const getDragAfterElement = (container, y) => {
    const draggableElements = [...container.querySelectorAll('.note-card:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
};
