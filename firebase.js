// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyAkIpdM_DnAEabA9X8OB-Me7RzzTe3aAmc",
    authDomain: "team-assignment-tool.firebaseapp.com",
    projectId: "team-assignment-tool",
    storageBucket: "team-assignment-tool.firebasestorage.app",
    messagingSenderId: "114776347357",
    appId: "1:114776347357:web:e92170553c0a43f5db8134"
};

// Initialize Firebase
let app, auth, db;
let currentUser = null;
let userRole = null; // 'team_creator' or 'invigilator'

// API base URL
const API_BASE_URL = 'http://localhost:3000/api';

// Initialize Firebase services
function initializeFirebase() {
    try {
        app = firebase.initializeApp(firebaseConfig);
        auth = firebase.auth();
        // We'll use localStorage instead of Firestore (no payment needed)
        db = null;
        
        // Listen for auth state changes
        auth.onAuthStateChanged(handleAuthStateChange);
    } catch (error) {
        console.error("Firebase initialization error:", error);
    }
}

// Handle authentication state changes
function handleAuthStateChange(user) {
    if (user) {
        currentUser = user;
        console.log("User signed in:", user.email);
        
        // Check if user has a role stored
        checkUserRole(user.uid);
    } else {
        currentUser = null;
        userRole = null;
        showLoginView();
    }
}

// Check if user has a role in MongoDB
async function checkUserRole(uid) {
    console.log('=== checkUserRole called ===');
    console.log('UID:', uid);
    console.log('API_BASE_URL:', API_BASE_URL);
    
    try {
        // Get user data from MongoDB
        const url = `${API_BASE_URL}/users/${uid}`;
        console.log('Fetching user from:', url);
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('User data response:', data);
        
        if (data.success && data.user && data.user.role) {
            userRole = data.user.role;
            console.log('User role found:', userRole);
            console.log('Calling showDashboard()');
            showDashboard();
            return;
        }
        
        console.log('No role found, showing role selection');
        // User needs to select a role
        showRoleSelection();
    } catch (error) {
        console.error("Error checking user role:", error);
        // Fallback to role selection
        showRoleSelection();
    }
}

// Get selected role from login page
function getSelectedRole() {
    const roleInput = document.querySelector('input[name="role"]:checked');
    return roleInput ? roleInput.value : 'team_creator';
}

// Sign in with Email/Password
async function signInWithEmail() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    
    if (!email || !password) {
        alert("Please enter both email and password");
        return;
    }
    
    try {
        await auth.signInWithEmailAndPassword(email, password);
        // Role will be checked in handleAuthStateChange
    } catch (error) {
        console.error("Sign-in error:", error);
        alert("Sign-in failed: " + error.message);
    }
}

// Sign up with Email/Password
async function signUpWithEmail() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    
    if (!email || !password) {
        alert("Please enter both email and password");
        return;
    }
    
    if (password.length < 6) {
        alert("Password must be at least 6 characters long");
        return;
    }
    
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        // After signup, save the selected role
        const selectedRole = getSelectedRole();
        await saveUserRoleDirectly(userCredential.user.uid, email, email.split('@')[0], selectedRole);
    } catch (error) {
        console.error("Sign-up error:", error);
        alert("Sign-up failed: " + error.message);
    }
}

// Sign in with Google
async function signInWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
        await auth.signInWithPopup(provider);
        // Role will be checked in handleAuthStateChange
    } catch (error) {
        console.error("Sign-in error:", error);
        alert("Sign-in failed: " + error.message);
    }
}

// Sign out
async function signOut() {
    try {
        await auth.signOut();
        userRole = null;
        showLoginView();
    } catch (error) {
        console.error("Sign-out error:", error);
    }
}

// Save user role to MongoDB (called from role selection card if needed)
async function saveUserRole(role) {
    if (!currentUser) {
        console.error("No current user!");
        alert("Please sign in first.");
        return;
    }
    
    await saveUserRoleDirectly(
        currentUser.uid,
        currentUser.email,
        currentUser.displayName || currentUser.email.split('@')[0],
        role
    );
}

// Show login view
function showLoginView() {
    // Hide all main content
    document.querySelectorAll('.card').forEach(card => card.classList.add('hidden'));
    document.getElementById('teams-section')?.classList.add('hidden');
    document.getElementById('analysis-section')?.classList.add('hidden');
    
    // Show login card
    const loginCard = document.getElementById('login-card');
    if (loginCard) {
        loginCard.classList.remove('hidden');
    }
    
    // Hide dashboard and role selection
    document.getElementById('dashboard-card')?.classList.add('hidden');
    document.getElementById('role-selection-card')?.classList.add('hidden');
}

// Show role selection view
function showRoleSelection() {
    // For new users (Google sign-in without role), save the role from login page
    if (currentUser) {
        const selectedRole = getSelectedRole();
        saveUserRoleDirectly(
            currentUser.uid, 
            currentUser.email, 
            currentUser.displayName || currentUser.email.split('@')[0],
            selectedRole
        );
    }
}

// Save user role directly (helper function)
async function saveUserRoleDirectly(uid, email, displayName, role) {
    try {
        console.log("Saving role to MongoDB...", role);
        
        const response = await fetch(`${API_BASE_URL}/users/${uid}/role`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email,
                displayName: displayName,
                role: role
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            userRole = role;
            console.log("Role saved successfully:", role);
            showDashboard();
        } else {
            throw new Error(data.error || 'Failed to save role');
        }
    } catch (error) {
        console.error("Error saving user role:", error);
        alert("Failed to save role: " + error.message);
    }
}

// Show dashboard based on role
function showDashboard() {
    // Hide login and role selection
    document.getElementById('login-card')?.classList.add('hidden');
    document.getElementById('role-selection-card')?.classList.add('hidden');
    
    // Show dashboard
    const dashboardCard = document.getElementById('dashboard-card');
    if (dashboardCard) {
        dashboardCard.classList.remove('hidden');
        
        // Update user info in header
        updateDashboardHeader();
        
        // Load appropriate dashboard content
        if (userRole === 'team_creator') {
            loadTeamCreatorDashboard();
        } else if (userRole === 'invigilator') {
            loadInvigilatorDashboard();
        }
    }
}

// Update dashboard header with user info
function updateDashboardHeader() {
    const userNameEl = document.getElementById('dashboard-user-name');
    const userRoleEl = document.getElementById('dashboard-user-role');
    
    if (currentUser && userNameEl) {
        userNameEl.textContent = currentUser.displayName || currentUser.email;
    }
    
    if (userRoleEl) {
        userRoleEl.textContent = userRole === 'team_creator' ? 'Team Creator' : 'Invigilator';
    }
}

// Load Team Creator Dashboard
function loadTeamCreatorDashboard() {
    // Show team creator specific sections
    document.getElementById('team-creator-view')?.classList.remove('hidden');
    document.getElementById('invigilator-view')?.classList.add('hidden');
    
    // Load tournaments
    loadMyTournaments();
}

// Load Invigilator Dashboard
function loadInvigilatorDashboard() {
    console.log('=== loadInvigilatorDashboard called ===');
    console.log('Current user:', currentUser);
    console.log('User role:', userRole);
    
    // Show invigilator specific sections
    document.getElementById('invigilator-view')?.classList.remove('hidden');
    document.getElementById('team-creator-view')?.classList.add('hidden');
    
    console.log('About to call loadMyMatches()');
    // Load assigned matches
    loadMyMatches();
    console.log('loadMyMatches() called');
}

// Load tournaments for team creator
async function loadMyTournaments() {
    if (!currentUser) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/tournaments/user/${currentUser.uid}`);
        const data = await response.json();
        
        if (data.success) {
            displayTournamentsList(data.tournaments);
        } else {
            throw new Error(data.error || 'Failed to load tournaments');
        }
    } catch (error) {
        console.error("Error loading tournaments:", error);
        const tournamentsList = document.getElementById('tournaments-list');
        if (tournamentsList) {
            tournamentsList.innerHTML = '<p style="color: #e74c3c;">Failed to load tournaments. Please try again.</p>';
        }
    }
}

// Display tournaments list
function displayTournamentsList(tournaments) {
    const tournamentsList = document.getElementById('tournaments-list');
    if (!tournamentsList) return;
    
    if (tournaments.length === 0) {
        tournamentsList.innerHTML = '<p style="color: #7f8c8d;">No tournaments yet. Create your first tournament!</p>';
        return;
    }
    
    tournamentsList.innerHTML = tournaments.map(tournament => `
        <div class="team-config-item" style="margin-bottom: 15px;">
            <div class="team-config-details" style="flex-grow: 1;">
                <strong style="font-size: 1.1rem; color: #34495e;">${tournament.name}</strong>
                <div style="font-size: 0.9rem; color: #7f8c8d; margin-top: 5px;">
                    ${tournament.description || 'No description'}
                </div>
                <div style="font-size: 0.85rem; color: #95a5a6; margin-top: 5px;">
                    ${tournament.teams?.length || 0} teams • 
                    ${tournament.matches?.length || 0} matches • 
                    Created: ${new Date(tournament.createdAt).toLocaleDateString()}
                </div>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="loadTournament('${tournament._id}')" style="padding: 8px 15px;">
                    Load
                </button>
                <button onclick="viewTournamentMatches('${tournament._id}')" class="secondary" style="padding: 8px 15px;">
                    Matches
                </button>
                <button onclick="exportTournamentSummary('${tournament._id}')" class="secondary" style="padding: 8px 15px; background-color: #2ecc71; color: white;">
                    Export
                </button>
                <button onclick="deleteTournament('${tournament._id}', '${tournament.name.replace(/'/g, "\\'")}')" class="secondary" style="padding: 8px 15px; background-color: #e74c3c; color: white;">
                    Delete
                </button>
            </div>
        </div>
    `).join('');
}

// Load matches for invigilator
async function loadMyMatches() {
    if (!currentUser) {
        console.error('No current user!');
        return;
    }
    
    console.log('=== Loading matches for invigilator ===');
    console.log('Current user email:', currentUser.email);
    console.log('Current user UID:', currentUser.uid);
    
    try {
        // Use email-based endpoint to find matches
        const email = encodeURIComponent(currentUser.email);
        const url = `${API_BASE_URL}/matches/invigilator-email/${email}`;
        console.log('Fetching from URL:', url);
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('API Response:', data);
        console.log('Number of matches found:', data.matches?.length || 0);
        
        if (data.matches && data.matches.length > 0) {
            console.log('Match details:', data.matches);
        }
        
        if (data.success) {
            displayInvigilatorMatches(data.matches);
        } else {
            throw new Error(data.error || 'Failed to load matches');
        }
    } catch (error) {
        console.error("Error loading matches:", error);
        const matchesList = document.getElementById('matches-list');
        if (matchesList) {
            matchesList.innerHTML = '<p style="color: #e74c3c;">Failed to load matches. Please try again.</p>';
        }
    }
}

// Display invigilator matches
function displayInvigilatorMatches(matches) {
    const matchesList = document.getElementById('matches-list');
    if (!matchesList) return;
    
    if (matches.length === 0) {
        matchesList.innerHTML = '<p style="color: #7f8c8d;">No matches assigned yet. Wait for a tournament organizer to invite you.</p>';
        return;
    }
    
    matchesList.innerHTML = matches.map(match => `
        <div class="team-config-item" style="margin-bottom: 15px;">
            <div class="team-config-details" style="flex-grow: 1;">
                <strong style="font-size: 1.1rem; color: #34495e;">${match.name}</strong>
                <div style="font-size: 0.9rem; color: #7f8c8d; margin-top: 5px;">
                    ${match.teams?.length || 0} teams • 
                    Status: <span style="color: ${match.status === 'completed' ? '#2ecc71' : '#f39c12'};">${match.status}</span>
                </div>
            </div>
            <div style="display: flex; gap: 10px;">
                <button onclick="openScoreEntryModal('${match._id}')" style="padding: 8px 15px;">
                    ${match.status === 'completed' ? 'View/Edit Scores' : 'Enter Scores'}
                </button>
            </div>
        </div>
    `).join('');
}

// Open score entry modal
async function openScoreEntryModal(matchId) {
    try {
        const response = await fetch(`${API_BASE_URL}/matches/${matchId}`);
        const data = await response.json();
        
        if (data.success) {
            displayScoreEntryModal(data.match);
        } else {
            throw new Error('Failed to load match');
        }
    } catch (error) {
        console.error('Error loading match:', error);
        alert('Failed to load match: ' + error.message);
    }
}

// Display score entry modal
function displayScoreEntryModal(match) {
    const modal = document.createElement('div');
    modal.id = 'score-entry-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        padding: 20px;
    `;
    
    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background: white;
        border-radius: 8px;
        padding: 30px;
        max-width: 900px;
        width: 100%;
        max-height: 80vh;
        overflow-y: auto;
    `;
    
    // Collect all students from all teams
    const allStudents = [];
    match.teams.forEach((team, teamIndex) => {
        team.students?.forEach(student => {
            allStudents.push({
                ...student,
                teamName: team.name,
                teamIndex: teamIndex
            });
        });
    });
    
    const studentsHTML = allStudents.map(student => `
        <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 10px;">${student.firstName} ${student.lastName}</td>
            <td style="padding: 10px;">Class ${student.class}</td>
            <td style="padding: 10px; color: ${['#3498db', '#2ecc71', '#e74c3c', '#f39c12'][student.teamIndex % 4]};">
                ${student.teamName}
            </td>
            <td style="padding: 10px;">
                <input 
                    type="number" 
                    id="score-${student.id}" 
                    min="0" 
                    max="100" 
                    value="${match.scores && match.scores[student.id] ? match.scores[student.id] : ''}"
                    placeholder="0-100"
                    style="width: 100px; padding: 8px; border: 1px solid #ddd; border-radius: 4px;"
                >
            </td>
        </tr>
    `).join('');
    
    modalContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h2 style="margin: 0; color: #34495e;">Enter Scores - ${match.name}</h2>
            <button onclick="closeScoreEntryModal()" class="secondary" style="padding: 8px 15px;">Close</button>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 4px; margin-bottom: 20px;">
            <p style="margin: 0; color: #7f8c8d;">
                <strong>Instructions:</strong> Enter scores (0-100) for each student. Leave blank if not applicable.
            </p>
        </div>
        
        <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background-color: #f8f9fa;">
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">Student Name</th>
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">Class</th>
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">Team</th>
                        <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">Score</th>
                    </tr>
                </thead>
                <tbody>
                    ${studentsHTML}
                </tbody>
            </table>
        </div>
        
        <div style="display: flex; gap: 10px; margin-top: 20px; justify-content: flex-end;">
            <button onclick="closeScoreEntryModal()" class="secondary" style="padding: 10px 20px;">Cancel</button>
            <button onclick="submitScores('${match._id}', ${JSON.stringify(allStudents.map(s => s.id))})" style="padding: 10px 20px;">
                Submit Scores
            </button>
        </div>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
}

// Close score entry modal
function closeScoreEntryModal() {
    const modal = document.getElementById('score-entry-modal');
    if (modal) {
        modal.remove();
    }
}

// Submit scores
async function submitScores(matchId, studentIds) {
    const scores = {};
    let hasErrors = false;
    
    studentIds.forEach(studentId => {
        const input = document.getElementById(`score-${studentId}`);
        if (input && input.value.trim() !== '') {
            const score = parseFloat(input.value);
            if (isNaN(score) || score < 0 || score > 100) {
                alert(`Invalid score for student ID ${studentId}. Please enter a number between 0 and 100.`);
                hasErrors = true;
                return;
            }
            scores[studentId] = score;
        }
    });
    
    if (hasErrors) return;
    
    if (Object.keys(scores).length === 0) {
        alert('Please enter at least one score.');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/matches/${matchId}/scores`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scores })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Scores submitted successfully!');
            closeScoreEntryModal();
            loadMyMatches(); // Refresh the list
        } else {
            throw new Error(data.error || 'Failed to submit scores');
        }
    } catch (error) {
        console.error('Error submitting scores:', error);
        alert('Failed to submit scores: ' + error.message);
    }
}

// Initialize Firebase when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeFirebase);
} else {
    initializeFirebase();
}
