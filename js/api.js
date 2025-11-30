/**
 * API integration for workout exercises
 * Uses Wger Workout API
 * 
 * Note: Wger API requires proper CORS headers. If running locally,
 * make sure to use a local HTTP server (not file:// protocol)
 */

// Cache for exercises (simple version)
window.cachedExercises = null;

/**
 * Fetch exercises from Wger API
 * Fetches exercises and randomly selects 5
 * @returns {Promise<Array>} Promise that resolves to array of 5 exercise objects
 */
function fetchExercisesFromAPI() {
    // Primary endpoint - Wger API
    const apiUrl = "https://wger.de/api/v2/exercise/?language=2&limit=100";
    
    console.log('Fetching exercises from:', apiUrl);
    
    return fetch(apiUrl, {
        method: 'GET',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        mode: 'cors' // Explicitly set CORS mode
    })
    .then(response => {
        console.log('API Response Status:', response.status, response.statusText);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status} ${response.statusText}`);
        }
        return response.json();
    })
    .then(data => {
        console.log('API Response received:', data);
        console.log('Results count:', data.results?.length || 0);
        
        // Check if results exist
        if (!data.results || !Array.isArray(data.results) || data.results.length === 0) {
            console.warn('No results from API');
            return null;
        }
        
        // Randomly select 5 exercises
        const shuffled = [...data.results].sort(() => 0.5 - Math.random());
        const fiveExercises = shuffled.slice(0, 5);
        console.log('Selected 5 random exercises:', fiveExercises);
        
        // Cache the exercises
        window.cachedExercises = fiveExercises;
        
        return fiveExercises;
    })
    .catch(err => {
        console.error('Error fetching exercises:', err);
        console.error('Error details:', {
            message: err.message,
            stack: err.stack,
            name: err.name
        });
        
        // If it's a CORS error, provide helpful message
        if (err.message.includes('CORS') || 
            err.message.includes('Failed to fetch') || 
            err.message.includes('NetworkError') ||
            err.name === 'TypeError') {
            console.error('⚠️ CORS/Network Error Detected!');
            console.error('Solution: Make sure you are running the app via HTTP server (not file://)');
            console.error('Run this command: python -m http.server 8000');
            console.error('Then open: http://localhost:8000/index.html');
        }
        
        // Return null to indicate failure
        return null;
    });
}
