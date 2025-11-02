// Global variables
let students = [];
let teams = [];
let selectedStudents = new Set();
let teamConfigurations = [];
let availableClasses = [7, 8, 9, 10, 11]; // Default classes, will be updated from CSV
let currentSkillFilter = 'all'; // Current skill filter for analysis
let editingStudentId = null; // Track which student is being edited
let editingSkill = null; // Track which skill is being edited

// DOM elements
const studentCsvFileInput = document.getElementById('student-csv-file');
const teamCsvFileInput = document.getElementById('team-csv-file');
const fileInfo = document.getElementById('file-info');
const studentCount = document.getElementById('student-count');
const classStats = document.getElementById('class-stats');
const csvPreview = document.getElementById('csv-preview');
const classSelectDropdown = document.getElementById('class-select-dropdown');
const classSelectOptions = document.getElementById('class-select-options');
const selectedClassesContainer = document.getElementById('selected-classes');
const teamCountInput = document.getElementById('team-count');
const addClassTeamsBtn = document.getElementById('add-class-teams');
const teamConfigList = document.getElementById('team-config-list');
const generateTeamsBtn = document.getElementById('generate-teams');
const resetTeamsBtn = document.getElementById('reset-teams');
const teamsSection = document.getElementById('teams-section');
const teamsContainer = document.getElementById('teams-container');
const bulkActions = document.getElementById('bulk-actions');
const targetTeamSelect = document.getElementById('target-team');
const moveStudentsBtn = document.getElementById('move-students');
const clearSelectionBtn = document.getElementById('clear-selection');
const exportCsvBtn = document.getElementById('export-csv');
const analysisSection = document.getElementById('analysis-section');
const skillFilter = document.getElementById('skill-filter');
const analysisGrid = document.getElementById('analysis-grid');

// Event listeners
studentCsvFileInput.addEventListener('change', handleStudentFileUpload);
teamCsvFileInput.addEventListener('change', handleTeamFileUpload);
classSelectDropdown.addEventListener('click', toggleClassSelect);
addClassTeamsBtn.addEventListener('click', addClassTeams);
generateTeamsBtn.addEventListener('click', generateTeams);
resetTeamsBtn.addEventListener('click', resetTeams);
moveStudentsBtn.addEventListener('click', moveSelectedStudents);
clearSelectionBtn.addEventListener('click', clearSelection);
exportCsvBtn.addEventListener('click', exportTeamsToCSV);

// Initialize class selection
updateClassSelectOptions();

// Close class dropdown when clicking outside
document.addEventListener('click', function(e) {
    if (!classSelectDropdown.contains(e.target) && !classSelectOptions.contains(e.target)) {
        classSelectOptions.classList.remove('show');
    }
});

// Functions
function handleStudentFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const csvText = e.target.result;
        parseStudentCSV(csvText);
    };
    reader.readAsText(file);
}

function handleTeamFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const csvText = e.target.result;
        parseTeamCSV(csvText);
    };
    reader.readAsText(file);
}

function parseStudentCSV(csvText) {
    const lines = csvText.split('\n').filter(line => line.trim() !== '');
    if (lines.length < 2) {
        alert('CSV file is empty or has no data rows');
        return;
    }
    const headers = parseCSVLine(lines[0]);
    students = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line === '') continue;
        const values = parseCSVLine(line);
        if (values.length < 4) continue;
        const student = {
            id: i,
            timestamp: values[0] || '',
            firstName: values[1] || '',
            lastName: values[2] || '',
            class: parseInt(values[3]) || 0,
            skills: {}
        };
        for (let j = 4; j < Math.min(headers.length, values.length); j++) {
            const skillName = extractSkillName(headers[j]);
            if (skillName) {
                student.skills[skillName] = parseInt(values[j]) || 1;
            }
        }
        students.push(student);
    }
    updateAvailableClasses();
    updateClassStats();
    studentCount.textContent = students.length;
    fileInfo.classList.remove('hidden');
    showCSVPreview();
    resetTeams();
}

function updateClassStats() {
    const classCounts = {};
    students.forEach(student => {
        if (student.class) {
            classCounts[student.class] = (classCounts[student.class] || 0) + 1;
        }
    });
    const sortedClasses = Object.keys(classCounts).sort((a, b) => a - b);
    classStats.innerHTML = '';
    sortedClasses.forEach(classNum => {
        const statItem = document.createElement('div');
        statItem.className = 'class-stat-item';
        statItem.innerHTML = `
            <span class="class-stat-label">Class ${classNum}:</span>
            <span class="class-stat-value">${classCounts[classNum]} students</span>
        `;
        classStats.appendChild(statItem);
    });
}

function parseTeamCSV(csvText) {
    const lines = csvText.split('\n').filter(line => line.trim() !== '');
    if (lines.length < 2) {
        alert('Team CSV file is empty or has no data rows');
        return;
    }
    const headers = parseCSVLine(lines[0]);
    teams = [];
    teamConfigurations = [];
    selectedStudents.clear();
    const teamMap = new Map();
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line === '') continue;
        const values = parseCSVLine(line);
        if (values.length < 5) continue;
        const teamName = values[0];
        const teamClasses = values[1] ? values[1].split(',').map(c => parseInt(c.trim())) : [];
        const firstName = values[2];
        const lastName = values[3];
        const studentClass = parseInt(values[4]);
        const student = {
            id: i,
            firstName: firstName,
            lastName: lastName,
            class: studentClass,
            skills: {}
        };
        for (let j = 5; j < Math.min(headers.length, values.length); j++) {
            const skillName = headers[j];
            if (skillName && skillName !== 'Team' && skillName !== 'Classes' && 
                skillName !== 'First Name' && skillName !== 'Last Name' && skillName !== 'Class') {
                student.skills[skillName] = parseInt(values[j]) || 1;
            }
        }
        if (!teamMap.has(teamName)) {
            teamMap.set(teamName, {
                name: teamName,
                classes: teamClasses,
                students: []
            });
        }
        teamMap.get(teamName).students.push(student);
        students.push(student);
    }
    teams = Array.from(teamMap.values()).map((team, index) => ({
        id: index,
        name: team.name,
        classes: team.classes,
        students: team.students
    }));
    const configMap = new Map();
    teams.forEach(team => {
        const configKey = team.classes.sort((a, b) => a - b).join(',');
        if (!configMap.has(configKey)) {
            configMap.set(configKey, {
                key: configKey,
                classes: team.classes,
                teamCount: 0
            });
        }
        configMap.get(configKey).teamCount++;
    });
    teamConfigurations = Array.from(configMap.values());
    updateAvailableClasses();
    updateClassStats();
    studentCount.textContent = students.length;
    fileInfo.classList.remove('hidden');
    teamsSection.classList.remove('hidden');
    showCSVPreview();
    renderTeamConfigurations();
    renderTeams();
    renderAnalysis();
}

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    let quoteChar = '';
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if ((char === '"' || char === "'") && !inQuotes) {
            inQuotes = true;
            quoteChar = char;
        } else if (char === quoteChar && inQuotes) {
            inQuotes = false;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
}

function extractSkillName(header) {
    const match = header.match(/\[(.*?)\]/);
    return match ? match[1] : header;
}

function showCSVPreview() {
    if (students.length === 0) {
        csvPreview.innerHTML = '<p>No students loaded. Check CSV format.</p>';
        return;
    }
    let previewHTML = '<div style="margin-top: 10px; max-height: 200px; overflow-y: auto; border: 1px solid #ddd; padding: 10px; border-radius: 4px;">';
    previewHTML += '<p><strong>Loaded students:</strong></p>';
    previewHTML += '<table style="width: 100%; border-collapse: collapse;">';
    previewHTML += '<thead><tr><th style="border: 1px solid #ddd; padding: 5px;">Name</th><th style="border: 1px solid #ddd; padding: 5px;">Class</th><th style="border: 1px solid #ddd; padding: 5px;">Skills</th></tr></thead>';
    previewHTML += '<tbody>';
    students.slice(0, 10).forEach(student => {
        const skillsList = Object.entries(student.skills).map(([skill, level]) => `${skill}: ${level}`).join(', ');
        previewHTML += `<tr>
            <td style="border: 1px solid #ddd; padding: 5px;">${student.firstName} ${student.lastName}</td>
            <td style="border: 1px solid #ddd; padding: 5px;">${student.class}</td>
            <td style="border: 1px solid #ddd; padding: 5px;">${skillsList}</td>
        </tr>`;
    });
    if (students.length > 10) {
        previewHTML += `<tr><td colspan="3" style="text-align: center; border: 1px solid #ddd; padding: 5px;">... and ${students.length - 10} more students</td></tr>`;
    }
    previewHTML += '</tbody></table></div>';
    csvPreview.innerHTML = previewHTML;
}

function updateAvailableClasses() {
    const classSet = new Set();
    students.forEach(student => {
        if (student.class) {
            classSet.add(student.class);
        }
    });
    availableClasses = Array.from(classSet).sort((a, b) => a - b);
    updateClassSelectOptions();
}

function updateClassSelectOptions() {
    classSelectOptions.innerHTML = '';
    availableClasses.forEach(classValue => {
        const option = document.createElement('div');
        option.className = 'class-option';
        option.innerHTML = `
            <input type="checkbox" id="class-${classValue}" value="${classValue}">
            <label for="class-${classValue}">Class ${classValue}</label>
        `;
        option.addEventListener('change', function() {
            updateSelectedClasses();
        });
        classSelectOptions.appendChild(option);
    });
}

function toggleClassSelect() {
    classSelectOptions.classList.toggle('show');
}

function updateSelectedClasses() {
    const checkboxes = classSelectOptions.querySelectorAll('input[type="checkbox"]');
    const selected = [];
    checkboxes.forEach(checkbox => {
        if (checkbox.checked) {
            selected.push(parseInt(checkbox.value));
        }
    });
    selectedClassesContainer.innerHTML = '';
    if (selected.length === 0) {
        classSelectDropdown.querySelector('span').textContent = 'Select classes';
    } else {
        classSelectDropdown.querySelector('span').textContent = `${selected.length} classes selected`;
        selected.forEach(classValue => {
            const classTag = document.createElement('div');
            classTag.className = 'selected-class';
            classTag.innerHTML = `
                Class ${classValue}
                <span class="remove-class" data-class="${classValue}">×</span>
            `;
            selectedClassesContainer.appendChild(classTag);
        });
        document.querySelectorAll('.remove-class').forEach(button => {
            button.addEventListener('click', function() {
                const classValue = parseInt(this.getAttribute('data-class'));
                const checkbox = document.getElementById(`class-${classValue}`);
                if (checkbox) {
                    checkbox.checked = false;
                    updateSelectedClasses();
                }
            });
        });
    }
}

function getSelectedClasses() {
    const checkboxes = classSelectOptions.querySelectorAll('input[type="checkbox"]');
    const selected = [];
    checkboxes.forEach(checkbox => {
        if (checkbox.checked) {
            selected.push(parseInt(checkbox.value));
        }
    });
    return selected;
}

function addClassTeams() {
    const selectedClasses = getSelectedClasses();
    const teamCount = parseInt(teamCountInput.value);
    if (selectedClasses.length === 0) {
        alert('Please select at least one class');
        return;
    }
    if (isNaN(teamCount) || teamCount < 1) {
        alert('Please enter a valid number of teams');
        return;
    }
    const configKey = selectedClasses.sort((a, b) => a - b).join(',');
    const existingConfigIndex = teamConfigurations.findIndex(config => config.key === configKey);
    if (existingConfigIndex !== -1) {
        teamConfigurations[existingConfigIndex].teamCount = teamCount;
    } else {
        teamConfigurations.push({
            key: configKey,
            classes: [...selectedClasses],
            teamCount: teamCount
        });
    }
    renderTeamConfigurations();
    const checkboxes = classSelectOptions.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        checkbox.checked = false;
    });
    updateSelectedClasses();
}

function renderTeamConfigurations() {
    teamConfigList.innerHTML = '';
    if (teamConfigurations.length === 0) {
        teamConfigList.innerHTML = '<p>No team configurations added yet.</p>';
        return;
    }
    teamConfigurations.forEach((config, index) => {
        const configElement = document.createElement('div');
        configElement.className = 'team-config-item';
        configElement.innerHTML = `
            <div class="team-config-details">
                <div>${config.teamCount} teams for classes: ${config.classes.join(', ')}</div>
                <div class="team-config-classes">Classes: ${config.classes.map(c => `Class ${c}`).join(', ')}</div>
            </div>
            <button type="button" class="remove-config secondary" data-index="${index}">Remove</button>
        `;
        teamConfigList.appendChild(configElement);
    });
    document.querySelectorAll('.remove-config').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            teamConfigurations.splice(index, 1);
            renderTeamConfigurations();
        });
    });
}

function generateTeams() {
    if (students.length === 0) {
        alert('Please upload student data first');
        return;
    }
    if (teamConfigurations.length === 0) {
        alert('Please add at least one team configuration');
        return;
    }
    teams = [];
    teamConfigurations.forEach(config => {
        const classStudents = students.filter(student => config.classes.includes(student.class));
        if (classStudents.length === 0) {
            alert(`No students found for classes ${config.classes.join(', ')}`);
            return;
        }
        for (let i = 0; i < config.teamCount; i++) {
            teams.push({
                id: teams.length,
                name: `Team ${teams.length + 1} (Classes ${config.classes.join(', ')})`,
                classes: [...config.classes],
                students: []
            });
        }
        distributeStudents(classStudents, teams.slice(-config.teamCount));
    });
    renderTeams();
    teamsSection.classList.remove('hidden');
    renderAnalysis();
}

function distributeStudents(students, targetTeams) {
    const sortedStudents = [...students].sort((a, b) => {
        const aAvg = calculateAverageSkill(a);
        const bAvg = calculateAverageSkill(b);
        return bAvg - aAvg;
    });
    for (let i = 0; i < sortedStudents.length; i++) {
        const student = sortedStudents[i];
        const teamIndex = i % targetTeams.length;
        targetTeams[teamIndex].students.push(student);
    }
    optimizeTeamBalance(targetTeams);
}

function calculateAverageSkill(student) {
    const skills = Object.values(student.skills);
    if (skills.length === 0) return 0;
    return skills.reduce((sum, skill) => sum + skill, 0) / skills.length;
}

function optimizeTeamBalance(teams) {
    const maxIterations = 100;
    let iterations = 0;
    while (iterations < maxIterations) {
        let improved = false;
        const teamAverages = teams.map(team => {
            if (team.students.length === 0) return {};
            const skillSums = {};
            const skillCounts = {};
            team.students.forEach(student => {
                Object.entries(student.skills).forEach(([skill, value]) => {
                    skillSums[skill] = (skillSums[skill] || 0) + value;
                    skillCounts[skill] = (skillCounts[skill] || 0) + 1;
                });
            });
            const averages = {};
            Object.keys(skillSums).forEach(skill => {
                averages[skill] = skillSums[skill] / skillCounts[skill];
            });
            return averages;
        });
        for (let i = 0; i < teams.length; i++) {
            for (let j = i + 1; j < teams.length; j++) {
                for (let si = 0; si < teams[i].students.length; si++) {
                    for (let sj = 0; sj < teams[j].students.length; sj++) {
                        const studentI = teams[i].students[si];
                        const studentJ = teams[j].students[sj];
                        if (Math.abs(calculateAverageSkill(studentI) - calculateAverageSkill(studentJ)) < 0.5) {
                            continue;
                        }
                        const currentImbalance = calculateTeamImbalance(teamAverages[i], teamAverages[j]);
                        const newAvgI = calculateNewTeamAverage(teamAverages[i], teams[i].students.length, studentI, studentJ);
                        const newAvgJ = calculateNewTeamAverage(teamAverages[j], teams[j].students.length, studentJ, studentI);
                        const potentialImbalance = calculateTeamImbalance(newAvgI, newAvgJ);
                        if (potentialImbalance < currentImbalance) {
                            teams[i].students[si] = studentJ;
                            teams[j].students[sj] = studentI;
                            improved = true;
                            break;
                        }
                    }
                    if (improved) break;
                }
                if (improved) break;
            }
            if (improved) break;
        }
        if (!improved) break;
        iterations++;
    }
}

function calculateTeamImbalance(avg1, avg2) {
    let imbalance = 0;
    const allSkills = new Set([...Object.keys(avg1), ...Object.keys(avg2)]);
    allSkills.forEach(skill => {
        const val1 = avg1[skill] || 0;
        const val2 = avg2[skill] || 0;
        imbalance += Math.abs(val1 - val2);
    });
    return imbalance;
}

function calculateNewTeamAverage(currentAvg, teamSize, removeStudent, addStudent) {
    const newAvg = {...currentAvg};
    Object.keys(removeStudent.skills).forEach(skill => {
        const currentSum = (newAvg[skill] || 0) * teamSize;
        newAvg[skill] = (currentSum - removeStudent.skills[skill]) / teamSize;
    });
    Object.keys(addStudent.skills).forEach(skill => {
        const currentSum = (newAvg[skill] || 0) * teamSize;
        newAvg[skill] = (currentSum + addStudent.skills[skill]) / teamSize;
    });
    return newAvg;
}

function renderTeams() {
    teamsContainer.innerHTML = '';
    targetTeamSelect.innerHTML = '';
    teams.forEach(team => {
        const teamCard = document.createElement('div');
        teamCard.className = 'team-card';
        const teamStrength = calculateTeamStrength(team);
        teamCard.innerHTML = `
            <div class="team-header">
                <div class="team-name">${team.name}</div>
                <div class="team-strength">
                    <div class="strength-bar">
                        <div class="strength-fill" style="width: ${teamStrength.percentage}%; background-color: ${teamStrength.color};"></div>
                    </div>
                    <span>${teamStrength.text}</span>
                </div>
            </div>
            <div class="team-students">
                ${team.students.map(student => `
                    <div class="student-item" data-student-id="${student.id}" data-team-id="${team.id}">
                        <input type="checkbox" class="student-checkbox" data-student-id="${student.id}">
                        <div class="student-info">
                            <div class="student-name">${student.firstName} ${student.lastName}</div>
                            <div class="student-class">Class ${student.class}</div>
                            <div class="student-skills">
                                ${Object.entries(student.skills).map(([skill, level]) => 
                                    `<div class="skill-dot skill-${level}" title="${skill}: ${level}"></div>`
                                ).join('')}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="stats">
                <span>${team.students.length} students</span>
                <span>Avg: ${teamStrength.average.toFixed(1)}</span>
            </div>
        `;
        teamsContainer.appendChild(teamCard);
        const option = document.createElement('option');
        option.value = team.id;
        option.textContent = team.name;
        targetTeamSelect.appendChild(option);
    });
    document.querySelectorAll('.student-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const studentId = parseInt(this.getAttribute('data-student-id'));
            if (this.checked) {
                selectedStudents.add(studentId);
            } else {
                selectedStudents.delete(studentId);
            }
            updateSelectionUI();
        });
    });
    document.querySelectorAll('.student-item').forEach(item => {
        item.addEventListener('click', function(e) {
            if (e.target.type === 'checkbox') return;
            const studentId = parseInt(this.getAttribute('data-student-id'));
            const checkbox = this.querySelector('.student-checkbox');
            if (selectedStudents.has(studentId)) {
                selectedStudents.delete(studentId);
                checkbox.checked = false;
            } else {
                selectedStudents.add(studentId);
                checkbox.checked = true;
            }
            updateSelectionUI();
        });
    });
    addEditSkillFunctionality();
}

function addEditSkillFunctionality() {
    document.querySelectorAll('.student-item').forEach(item => {
        const studentId = parseInt(item.getAttribute('data-student-id'));
        const student = findStudentById(studentId);
        if (student) {
            const editButton = document.createElement('button');
            editButton.className = 'edit-skill-btn';
            editButton.innerHTML = '✏️';
            editButton.title = 'Edit Skills';
            editButton.addEventListener('click', (e) => {
                e.stopPropagation();
                openSkillEditor(student);
            });
            item.querySelector('.student-info').appendChild(editButton);
        }
    });
}

function openSkillEditor(student) {
    const modal = document.createElement('div');
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.backgroundColor = 'rgba(0,0,0,0.5)';
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.style.zIndex = '1000';
    const modalContent = document.createElement('div');
    modalContent.style.backgroundColor = 'white';
    modalContent.style.padding = '20px';
    modalContent.style.borderRadius = '8px';
    modalContent.style.width = '400px';
    modalContent.style.maxWidth = '90%';
    modalContent.style.maxHeight = '80%';
    modalContent.style.overflowY = 'auto';
    modalContent.innerHTML = `
        <h3>Edit Skills for ${student.firstName} ${student.lastName}</h3>
        <div class="student-skill-list">
            ${Object.entries(student.skills).map(([skill, level]) => `
                <div class="student-skill-item">
                    <div class="student-skill-name">${skill}</div>
                    <div class="student-skill-value">
                        <input type="number" class="skill-edit-input" min="1" max="5" value="${level}" data-skill="${skill}">
                    </div>
                </div>
            `).join('')}
        </div>
        <div style="margin-top: 20px; display: flex; gap: 10px; justify-content: flex-end;">
            <button class="save-skill-btn">Save Changes</button>
            <button class="cancel-skill-btn">Cancel</button>
        </div>
    `;
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    modalContent.querySelector('.save-skill-btn').addEventListener('click', () => {
        saveSkillChanges(student, modalContent);
        modal.remove();
        renderTeams();
        renderAnalysis();
    });
    modalContent.querySelector('.cancel-skill-btn').addEventListener('click', () => {
        modal.remove();
    });
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

function saveSkillChanges(student, modalContent) {
    const inputs = modalContent.querySelectorAll('.skill-edit-input');
    inputs.forEach(input => {
        const skill = input.getAttribute('data-skill');
        const newValue = parseInt(input.value);
        if (newValue >= 1 && newValue <= 5) {
            student.skills[skill] = newValue;
        }
    });
}

function findStudentById(studentId) {
    for (const team of teams) {
        for (const student of team.students) {
            if (student.id === studentId) {
                return student;
            }
        }
    }
    return null;
}

function calculateTeamStrength(team) {
    if (team.students.length === 0) {
        return {
            average: 0,
            percentage: 0,
            color: '#95a5a6',
            text: 'No students'
        };
    }
    let totalSkill = 0;
    let skillCount = 0;
    team.students.forEach(student => {
        Object.values(student.skills).forEach(skill => {
            totalSkill += skill;
            skillCount++;
        });
    });
    const average = totalSkill / skillCount;
    const percentage = (average / 5) * 100;
    let color, text;
    if (average >= 4) {
        color = '#27ae60';
        text = 'Strong';
    } else if (average >= 3) {
        color = '#2ecc71';
        text = 'Good';
    } else if (average >= 2) {
        color = '#f39c12';
        text = 'Average';
    } else {
        color = '#e74c3c';
        text = 'Weak';
    }
    return { average, percentage, color, text };
}

function updateSelectionUI() {
    if (selectedStudents.size > 0) {
        bulkActions.classList.remove('hidden');
    } else {
        bulkActions.classList.add('hidden');
    }
    document.querySelectorAll('.student-item').forEach(item => {
        const studentId = parseInt(item.getAttribute('data-student-id'));
        if (selectedStudents.has(studentId)) {
            item.classList.add('selected');
        } else {
            item.classList.remove('selected');
        }
    });
}

function moveSelectedStudents() {
    if (selectedStudents.size === 0) {
        alert('Please select students to move');
        return;
    }
    const targetTeamId = parseInt(targetTeamSelect.value);
    if (isNaN(targetTeamId)) {
        alert('Please select a target team');
        return;
    }
    const targetTeam = teams.find(team => team.id === targetTeamId);
    if (!targetTeam) {
        alert('Target team not found');
        return;
    }
    teams.forEach(team => {
        team.students = team.students.filter(student => {
            if (selectedStudents.has(student.id)) {
                targetTeam.students.push(student);
                return false;
            }
            return true;
        });
    });
    clearSelection();
    renderTeams();
    renderAnalysis();
}

function clearSelection() {
    selectedStudents.clear();
    updateSelectionUI();
}

function resetTeams() {
    teams = [];
    teamConfigurations = [];
    selectedStudents.clear();
    teamsSection.classList.add('hidden');
    analysisSection.classList.add('hidden');
    renderTeamConfigurations();
    updateSelectionUI();
}

function exportTeamsToCSV() {
    if (teams.length === 0) {
        alert('No teams to export');
        return;
    }
    let csvContent = 'Team,Classes,First Name,Last Name,Class';
    if (students.length > 0) {
        const skills = Object.keys(students[0].skills);
        skills.forEach(skill => {
            csvContent += `,${skill}`;
        });
    }
    csvContent += '\n';
    teams.forEach(team => {
        team.students.forEach(student => {
            csvContent += `"${team.name}","${team.classes.join(', ')}","${student.firstName}","${student.lastName}",${student.class}`;
            if (students.length > 0) {
                const skills = Object.keys(students[0].skills);
                skills.forEach(skill => {
                    csvContent += `,${student.skills[skill] || ''}`;
                });
            }
            csvContent += '\n';
        });
    });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'teams.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function renderAnalysis() {
    if (teams.length === 0) return;
    analysisSection.classList.remove('hidden');
    const allSkills = new Set();
    students.forEach(student => {
        Object.keys(student.skills).forEach(skill => {
            allSkills.add(skill);
        });
    });
    const skillsArray = Array.from(allSkills);
    renderSkillFilter(skillsArray);
    renderTeamAnalysis(skillsArray);
}

function renderSkillFilter(skills) {
    skillFilter.innerHTML = '';
    const allButton = document.createElement('button');
    allButton.className = `skill-filter-btn ${currentSkillFilter === 'all' ? 'active' : ''}`;
    allButton.textContent = 'All Skills';
    allButton.addEventListener('click', () => {
        currentSkillFilter = 'all';
        renderSkillFilter(skills);
        renderTeamAnalysis(skills);
    });
    skillFilter.appendChild(allButton);
    skills.forEach(skill => {
        const button = document.createElement('button');
        button.className = `skill-filter-btn ${currentSkillFilter === skill ? 'active' : ''}`;
        button.textContent = skill;
        button.addEventListener('click', () => {
            currentSkillFilter = skill;
            renderSkillFilter(skills);
            renderTeamAnalysis(skills);
        });
        skillFilter.appendChild(button);
    });
}

function renderTeamAnalysis(skills) {
    analysisGrid.innerHTML = '';
    const teamSkillAverages = teams.map(team => {
        const averages = {};
        skills.forEach(skill => {
            const skillValues = team.students.map(student => student.skills[skill] || 0);
            averages[skill] = skillValues.length > 0 ?
                skillValues.reduce((sum, val) => sum + val, 0) / skillValues.length : 0;
        });
        return averages;
    });
    const fairness = calculateFairness(teamSkillAverages, skills);
    teams.forEach((team, index) => {
        const analysisCard = document.createElement('div');
        analysisCard.className = 'team-analysis-card';
        const teamAverages = teamSkillAverages[index];
        let skillBarsHTML = '';
        if (currentSkillFilter === 'all') {
            skills.forEach(skill => {
                const value = teamAverages[skill];
                const percentage = (value / 5) * 100;
                const color = getSkillColor(value);
                skillBarsHTML += `
                    <div class="skill-bar">
                        <div class="skill-label">${skill}</div>
                        <div class="skill-progress">
                            <div class="skill-progress-fill" style="width: ${percentage}%; background-color: ${color};"></div>
                        </div>
                        <div class="skill-value">${value.toFixed(1)}</div>
                    </div>
                `;
            });
        } else {
            const value = teamAverages[currentSkillFilter];
            const percentage = (value / 5) * 100;
            const color = getSkillColor(value);
            skillBarsHTML += `
                <div class="skill-bar">
                    <div class="skill-label">${currentSkillFilter}</div>
                    <div class="skill-progress">
                        <div class="skill-progress-fill" style="width: ${percentage}%; background-color: ${color};"></div>
                    </div>
                    <div class="skill-value">${value.toFixed(1)}</div>
                </div>
            `;
        }
        const fairnessRating = getFairnessRating(teamAverages, teamSkillAverages, currentSkillFilter);
        let studentAnalysisHTML = '';
        if (currentSkillFilter !== 'all') {
            studentAnalysisHTML = `
                <div class="student-skill-list">
                    <h4>Individual ${currentSkillFilter} Skills:</h4>
                    ${team.students.map(student => {
                        const skillValue = student.skills[currentSkillFilter] || 0;
                        const color = getSkillColor(skillValue);
                        return `
                            <div class="student-analysis-item">
                                <div class="student-analysis-name">${student.firstName} ${student.lastName}</div>
                                <div class="student-analysis-skill">
                                    <div class="skill-progress" style="width: 100px;">
                                        <div class="skill-progress-fill" style="width: ${(skillValue/5)*100}%; background-color: ${color};"></div>
                                    </div>
                                    <div class="student-analysis-value">${skillValue}</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }
        analysisCard.innerHTML = `
            <div class="team-analysis-header">
                <div class="team-analysis-name">${team.name}</div>
            </div>
            <div class="skill-bars">
                ${skillBarsHTML}
            </div>
            ${studentAnalysisHTML}
            <div class="fairness-indicator">
                Fairness: <span class="fairness-${fairnessRating}">${fairnessRating.toUpperCase()}</span>
            </div>
        `;
        analysisGrid.appendChild(analysisCard);
    });
}

function getSkillColor(value) {
    if (value >= 4) return '#27ae60';
    if (value >= 3) return '#2ecc71';
    if (value >= 2) return '#f39c12';
    return '#e74c3c';
}

function calculateFairness(teamSkillAverages, skills) {
    const fairness = {};
    skills.forEach(skill => {
        const values = teamSkillAverages.map(avg => avg[skill]);
        const max = Math.max(...values);
        const min = Math.min(...values);
        const range = max - min;
        if (range <= 0.5) fairness[skill] = 'good';
        else if (range <= 1.0) fairness[skill] = 'fair';
        else fairness[skill] = 'poor';
    });
    return fairness;
}

function getFairnessRating(teamAverages, allTeamAverages, skillFilter) {
    if (skillFilter === 'all') {
        const ranges = Object.keys(teamAverages).map(skill => {
            const values = allTeamAverages.map(avg => avg[skill]);
            return Math.max(...values) - Math.min(...values);
        });
        const avgRange = ranges.reduce((sum, range) => sum + range, 0) / ranges.length;
        if (avgRange <= 0.5) return 'good';
        if (avgRange <= 1.0) return 'fair';
        return 'poor';
    } else {
        const values = allTeamAverages.map(avg => avg[skillFilter]);
        const range = Math.max(...values) - Math.min(...values);
        if (range <= 0.5) return 'good';
        if (range <= 1.0) return 'fair';
        return 'poor';
    }
}
