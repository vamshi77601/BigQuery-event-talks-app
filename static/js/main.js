// App State
let appState = {
    notes: [],
    filteredNotes: [],
    selectedType: 'all',
    searchQuery: '',
    lastUpdated: null,
    activeTweetNote: null
};

// DOM Elements
const elements = {
    releaseList: document.getElementById('release-notes-list'),
    loadingSkeleton: document.getElementById('loading-skeleton'),
    errorMessage: document.getElementById('error-message'),
    errorText: document.getElementById('error-text'),
    emptyState: document.getElementById('empty-state'),
    
    // Inputs & Filters
    searchInput: document.getElementById('search-input'),
    clearSearch: document.getElementById('clear-search'),
    chips: document.querySelectorAll('.chip'),
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    retryBtn: document.getElementById('retry-btn'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    
    // Stats
    totalCount: document.getElementById('total-count'),
    filteredCount: document.getElementById('filtered-count'),
    
    // Mobile Layout
    sidebar: document.querySelector('.sidebar'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    
    // Tweet Modal
    tweetModal: document.getElementById('tweet-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
    postTweetBtn: document.getElementById('post-tweet-btn'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCounter: document.getElementById('char-counter'),
    charWarning: document.getElementById('char-warning'),
    modalNoteBadge: document.getElementById('modal-note-badge'),
    modalNoteDate: document.getElementById('modal-note-date'),
    modalNoteText: document.getElementById('modal-note-text')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Setup Event Handlers
function setupEventListeners() {
    // Refresh feed
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    elements.retryBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search
    elements.searchInput.addEventListener('input', (e) => {
        appState.searchQuery = e.target.value.toLowerCase().trim();
        elements.clearSearch.style.display = appState.searchQuery ? 'flex' : 'none';
        applyFilters();
    });
    
    elements.clearSearch.addEventListener('click', () => {
        elements.searchInput.value = '';
        appState.searchQuery = '';
        elements.clearSearch.style.display = 'none';
        applyFilters();
        elements.searchInput.focus();
    });
    
    // Category Chips
    elements.chips.forEach(chip => {
        chip.addEventListener('click', () => {
            elements.chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            appState.selectedType = chip.getAttribute('data-type');
            applyFilters();
            
            // Close mobile menu sidebar on chip select
            if (window.innerWidth <= 900) {
                elements.sidebar.classList.remove('open');
                elements.mobileMenuBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
            }
        });
    });
    
    elements.resetFiltersBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        appState.searchQuery = '';
        elements.clearSearch.style.display = 'none';
        
        elements.chips.forEach(c => c.classList.remove('active'));
        document.querySelector('.chip[data-type="all"]').classList.add('active');
        appState.selectedType = 'all';
        
        applyFilters();
    });
    
    // Mobile Navigation Toggle
    elements.mobileMenuBtn.addEventListener('click', () => {
        const isOpen = elements.sidebar.classList.toggle('open');
        elements.mobileMenuBtn.innerHTML = isOpen 
            ? '<i class="fa-solid fa-xmark"></i>' 
            : '<i class="fa-solid fa-bars"></i>';
    });
    
    // Tweet Modal actions
    elements.closeModalBtn.addEventListener('click', hideTweetModal);
    elements.cancelTweetBtn.addEventListener('click', hideTweetModal);
    elements.tweetTextarea.addEventListener('input', updateCharCount);
    elements.postTweetBtn.addEventListener('click', executeTweet);
    
    // Close modal on escape key or clicking outside
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.tweetModal.style.display === 'flex') {
            hideTweetModal();
        }
    });
    
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            hideTweetModal();
        }
    });
}

// Fetch releases from the local backend API
async function fetchReleases(forceRefresh = false) {
    showLoading(true);
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Server returned status code ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.status === 'error') {
            throw new Error(result.message);
        }
        
        appState.notes = result.data || [];
        appState.lastUpdated = new Date(result.last_updated * 1000);
        
        // Update updated text indicator
        updateLastUpdatedTime();
        
        // Apply filters & render
        applyFilters();
        
    } catch (error) {
        console.error('Fetch error:', error);
        showError(error.message);
    } finally {
        showLoading(false);
    }
}

function updateLastUpdatedTime() {
    if (!appState.lastUpdated) return;
    
    const timeOptions = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
    const dateOptions = { month: 'short', day: 'numeric' };
    
    const timeStr = appState.lastUpdated.toLocaleTimeString(undefined, timeOptions);
    const dateStr = appState.lastUpdated.toLocaleDateString(undefined, dateOptions);
    
    elements.lastUpdatedText.textContent = `Synced: ${dateStr} at ${timeStr}`;
}

// Filter notes locally based on state
function applyFilters() {
    appState.filteredNotes = appState.notes.filter(note => {
        // Category Filter
        const matchesType = (appState.selectedType === 'all' || note.type.toLowerCase() === appState.selectedType.toLowerCase());
        
        // Search Filter
        const matchesSearch = (!appState.searchQuery || 
            note.text_content.toLowerCase().includes(appState.searchQuery) ||
            note.date.toLowerCase().includes(appState.searchQuery) ||
            note.type.toLowerCase().includes(appState.searchQuery)
        );
        
        return matchesType && matchesSearch;
    });
    
    renderNotes();
}

// Render dynamic content elements
function renderNotes() {
    elements.releaseList.innerHTML = '';
    
    // Update Stats counters
    elements.totalCount.textContent = appState.notes.length;
    elements.filteredCount.textContent = appState.filteredNotes.length;
    
    if (appState.filteredNotes.length === 0) {
        elements.emptyState.style.display = 'flex';
        return;
    }
    
    elements.emptyState.style.display = 'none';
    
    // Render list
    appState.filteredNotes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'release-card';
        card.setAttribute('data-id', note.id);
        
        // Determine category lower class
        const categoryClass = note.type.toLowerCase();
        
        card.innerHTML = `
            <div class="release-card-header">
                <div class="card-meta">
                    <span class="badge ${categoryClass}">${note.type}</span>
                    <span class="card-date">${note.date}</span>
                </div>
                <div class="card-actions">
                    <button class="btn-icon copy-btn" title="Copy to clipboard">
                        <i class="fa-regular fa-copy"></i>
                    </button>
                    <button class="btn-icon tweet-btn tweet" title="Tweet about this update">
                        <i class="fa-brands fa-x-twitter"></i>
                    </button>
                    <a href="${note.link}" target="_blank" class="btn-icon docs-link" title="Open source documentation">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                </div>
            </div>
            <div class="release-card-body">
                ${note.content}
            </div>
        `;
        
        // Event Listeners for action buttons inside card
        card.querySelector('.copy-btn').addEventListener('click', (e) => copyNoteText(note, e.currentTarget));
        card.querySelector('.tweet-btn').addEventListener('click', () => showTweetModal(note));
        
        elements.releaseList.appendChild(card);
    });
}

// UI State Switchers
function showLoading(isLoading) {
    if (isLoading) {
        elements.loadingSkeleton.style.display = 'block';
        elements.releaseList.style.display = 'none';
        elements.errorMessage.style.display = 'none';
        elements.emptyState.style.display = 'none';
        
        // Spin refresh button
        elements.refreshIcon.classList.add('spin');
        elements.refreshBtn.disabled = true;
    } else {
        elements.loadingSkeleton.style.display = 'none';
        elements.releaseList.style.display = 'flex';
        
        elements.refreshIcon.classList.remove('spin');
        elements.refreshBtn.disabled = false;
    }
}

function showError(message) {
    elements.loadingSkeleton.style.display = 'none';
    elements.releaseList.style.display = 'none';
    elements.emptyState.style.display = 'none';
    
    elements.errorText.textContent = message || "An unexpected error occurred.";
    elements.errorMessage.style.display = 'flex';
}

// Copy update details to clipboard
function copyNoteText(note, buttonElement) {
    // Pre-format text to copy
    const formattedText = `BigQuery Release Note (${note.date} - ${note.type}):\n"${note.text_content}"\n\nRead more: ${note.link}`;
    
    navigator.clipboard.writeText(formattedText)
        .then(() => {
            // Success animation
            const icon = buttonElement.querySelector('i');
            icon.className = 'fa-solid fa-check';
            buttonElement.style.color = '#22c55e';
            buttonElement.style.borderColor = 'rgba(34, 197, 94, 0.3)';
            buttonElement.style.backgroundColor = 'rgba(34, 197, 94, 0.1)';
            
            setTimeout(() => {
                icon.className = 'fa-regular fa-copy';
                buttonElement.style.color = '';
                buttonElement.style.borderColor = '';
                buttonElement.style.backgroundColor = '';
            }, 2000);
        })
        .catch(err => {
            console.error('Clipboard copy failed:', err);
            alert('Failed to copy to clipboard.');
        });
}

// Open custom Tweet Composer modal
function showTweetModal(note) {
    appState.activeTweetNote = note;
    
    // Set up original note previews
    elements.modalNoteBadge.textContent = note.type;
    elements.modalNoteBadge.className = `preview-badge badge ${note.type.toLowerCase()}`;
    elements.modalNoteDate.textContent = note.date;
    elements.modalNoteText.textContent = note.text_content;
    
    // Create initial tweet text
    // Twitter character limit is 280.
    // Standard template elements:
    // BigQuery Update (Date): "..."
    //
    // Link: https://...
    // #BigQuery #GoogleCloud
    const hashtagText = "\n\n#BigQuery #GoogleCloud";
    const linkText = `\n🔗 ${note.link}`;
    const headerText = `BigQuery Release (${note.type}): `;
    
    // Calculate space left for the excerpt text
    const extraLen = headerText.length + linkText.length + hashtagText.length + 4; // quotes + spacing
    const maxExcerptLen = 280 - extraLen;
    
    let excerpt = note.text_content;
    if (excerpt.length > maxExcerptLen) {
        excerpt = excerpt.substring(0, maxExcerptLen - 3) + "...";
    }
    
    const defaultTweetText = `${headerText}"${excerpt}"${linkText}${hashtagText}`;
    
    elements.tweetTextarea.value = defaultTweetText;
    updateCharCount();
    
    // Show Modal
    elements.tweetModal.style.display = 'flex';
    elements.tweetTextarea.focus();
}

function hideTweetModal() {
    elements.tweetModal.style.display = 'none';
    appState.activeTweetNote = null;
}

// Check tweet length, trigger warnings
function updateCharCount() {
    const textLength = elements.tweetTextarea.value.length;
    elements.charCounter.textContent = `${textLength} / 280`;
    
    if (textLength > 280) {
        elements.charCounter.classList.add('warning');
        elements.charWarning.style.display = 'inline';
        elements.postTweetBtn.disabled = true;
    } else {
        elements.charCounter.classList.remove('warning');
        elements.charWarning.style.display = 'none';
        elements.postTweetBtn.disabled = false;
    }
}

// Trigger X/Twitter Web Intent
function executeTweet() {
    const tweetText = elements.tweetTextarea.value;
    if (tweetText.length > 280) {
        return; // safeguard
    }
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(intentUrl, '_blank');
    
    hideTweetModal();
}
