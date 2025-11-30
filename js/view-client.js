/**
 * View Client Page JavaScript
 */

let currentClient = null;

/**
 * Initialize the view client page
 */
function init() {
    const urlParams = new URLSearchParams(window.location.search);
    const clientId = urlParams.get('id');
    
    if (!clientId) {
        showError('No client ID provided');
        return;
    }
    
    loadClient(clientId);
}

/**
 * Load client data
 * @param {string} id - Client ID
 */
function loadClient(id) {
    const client = getClientById(id);
    
    if (!client) {
        showError('Client not found');
        return;
    }
    
    currentClient = client;
    renderClientDetails(client);
    renderTrainingHistory(client.trainingHistory || []);
    loadExercises();
}

/**
 * Render client details
 * @param {Object} client - Client object
 */
function renderClientDetails(client) {
    const container = document.getElementById('clientDetails');
    if (!container) return;
    
    container.innerHTML = `
        <h2 style="margin-bottom: 1.5rem;">${escapeHtml(client.name)}</h2>
        <div class="detail-row">
            <div class="detail-label">Name:</div>
            <div class="detail-value">${escapeHtml(client.name)}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Email:</div>
            <div class="detail-value">${escapeHtml(client.email)}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Phone:</div>
            <div class="detail-value">${escapeHtml(client.phone)}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Fitness Goal:</div>
            <div class="detail-value">${escapeHtml(client.fitnessGoal)}</div>
        </div>
        <div class="detail-row">
            <div class="detail-label">Membership Start Date:</div>
            <div class="detail-value">${formatDate(client.membershipStart)}</div>
        </div>
    `;
}

/**
 * Render training history
 * @param {Array} history - Training history array
 */
function renderTrainingHistory(history) {
    const container = document.getElementById('trainingHistoryList');
    if (!container) return;
    
    if (!history || history.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">No training history recorded yet.</p>';
        return;
    }
    
    container.innerHTML = history.map(session => `
        <div class="history-item">
            <div class="history-date">${formatDate(session.date)}</div>
            <div class="history-notes">${escapeHtml(session.notes || 'No notes')}</div>
        </div>
    `).join('');
}

/**
 * Load exercises from API
 * Follows the assignment steps exactly
 */
function loadExercises() {
    const container = document.getElementById('exercisesList');
    if (!container) return;
    
    container.innerHTML = '<div class="loading">Fetching exercises from API...</div>';
    
    // Check cache first
    if (window.cachedExercises && window.cachedExercises.length > 0) {
        displayExercises(window.cachedExercises, container);
        return;
    }
    
    // Fetch from API
    fetchExercisesFromAPI()
        .then(fiveExercises => {
            console.log('Fetched exercises:', fiveExercises);
            if (fiveExercises && fiveExercises.length > 0) {
                displayExercises(fiveExercises, container);
                
                // Optional: Save to client object in localStorage
                if (currentClient) {
                    const updatedClient = updateClient(currentClient.id, {
                        nextSessionExercises: fiveExercises
                    });
                    if (updatedClient) {
                        currentClient = updatedClient;
                    }
                }
            } else {
                // API failed - show error message with fallback
                console.warn('API returned no exercises, showing fallback');
                showFallbackExercises(container, 'API returned no exercises');
            }
        })
        .catch(err => {
            console.error('Error loading exercises:', err);
            let errorMsg = 'Could not connect to exercise API.';
            if (err.message && err.message.includes('CORS')) {
                errorMsg = 'CORS Error: Please run via HTTP server (not file://). See console for details.';
            }
            showFallbackExercises(container, errorMsg);
        });
}

/**
 * Display exercises on the page
 * @param {Array} exercises - Array of exercise objects
 * @param {HTMLElement} container - Container element
 */
function displayExercises(exercises, container) {
    // Clear container
    container.innerHTML = '';
    
    // Validate exercises array
    if (!exercises || !Array.isArray(exercises) || exercises.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">Could not load exercises. Please add exercises manually.</p>';
        return;
    }
    
    // Create exercise cards
    exercises.forEach((ex, index) => {
        // Handle different possible structures from API
        // Wger API structure: exercises have 'name' property
        let exerciseName = 'Unnamed Exercise';
        let exerciseDescription = '';
        
        if (typeof ex === 'string') {
            exerciseName = ex;
        } else if (ex && typeof ex === 'object') {
            exerciseName = ex.name || ex.name_en || ex.name_de || ex.title || `Exercise ${index + 1}`;
            // Get description if available (Wger API has 'description' field)
            exerciseDescription = ex.description || ex.description_en || '';
        }
        
        // Create exercise card
        const card = document.createElement('div');
        card.className = 'exercise-card';
        
        const nameDiv = document.createElement('div');
        nameDiv.className = 'exercise-name';
        nameDiv.textContent = `${index + 1}. ${exerciseName}`;
        
        card.appendChild(nameDiv);
        
        // Add description if available (limit length for display)
        if (exerciseDescription) {
            // Remove HTML tags and limit length
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = exerciseDescription;
            const textDescription = tempDiv.textContent || tempDiv.innerText || '';
            const shortDescription = textDescription.length > 150 
                ? textDescription.substring(0, 150) + '...' 
                : textDescription;
            
            if (shortDescription.trim()) {
                const descDiv = document.createElement('div');
                descDiv.className = 'exercise-description';
                descDiv.textContent = shortDescription;
                card.appendChild(descDiv);
            }
        }
        
        container.appendChild(card);
    });
}

/**
 * Show fallback exercises when API fails
 * @param {HTMLElement} container - Container element
 * @param {string} errorMessage - Optional error message to display
 */
function showFallbackExercises(container, errorMessage = 'Could not load exercises from API.') {
    const fallbackExercises = [
        { name: 'Push-ups', description: 'Classic upper body exercise targeting chest, shoulders, and triceps' },
        { name: 'Squats', description: 'Lower body exercise targeting quadriceps, glutes, and hamstrings' },
        { name: 'Plank', description: 'Core strengthening exercise that targets abdominal muscles' },
        { name: 'Lunges', description: 'Lower body exercise that works quadriceps, glutes, and calves' },
        { name: 'Pull-ups', description: 'Upper body exercise targeting back, biceps, and shoulders' }
    ];
    
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = 'color: var(--text-light); margin-bottom: 1rem; padding: 0.75rem; background: #FEF3C7; border-left: 3px solid #F59E0B; border-radius: 4px;';
    errorDiv.innerHTML = `<strong>⚠️ ${errorMessage}</strong><br>Showing fallback exercises:`;
    container.innerHTML = '';
    container.appendChild(errorDiv);
    displayExercises(fallbackExercises, container);
}

/**
 * Format date for display
 * @param {string} dateString - Date string
 * @returns {string} - Formatted date
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} - Escaped text
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Show error message
 * @param {string} message - Error message
 */
function showError(message) {
    const container = document.getElementById('clientDetails');
    if (container) {
        container.innerHTML = `
            <div class="error-message">
                ${escapeHtml(message)}
            </div>
        `;
    }
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
