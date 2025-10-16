# Team Assignment Tool

A comprehensive web application for creating balanced teams based on student skills. This tool helps educators and organizers distribute students into fair teams considering multiple skill areas.

## 🌟 Features

### Core Functionality
- **CSV Import/Export**: Load student data from CSV files and export team assignments
- **Multi-Class Team Creation**: Create teams that span multiple classes (e.g., 4 teams with classes 10, 9)
- **Skill-Based Balancing**: Automatically distribute students to create teams with balanced skill levels
- **Manual Team Management**: Move students between teams with bulk selection
- **Team Analysis**: Detailed breakdown of team strengths and fairness across different skill areas

### Student Management
- **Class-wise Statistics**: View student counts per class
- **Skill Editing**: Modify individual student skill levels (1-5 scale)
- **Visual Skill Indicators**: Color-coded skill dots for quick assessment
- **Bulk Operations**: Select multiple students and move them between teams

### Team Analysis
- **Skill Filtering**: Analyze teams by specific skills (Maths, English, Science, etc.)
- **Individual Student Breakdown**: View each student's skill level for filtered skills
- **Fairness Indicators**: Color-coded ratings (GOOD/FAIR/POOR) for team balance
- **Visual Progress Bars**: Graphical representation of team and individual skill levels

## 📋 Prerequisites

- Modern web browser (Chrome, Firefox, Safari, Edge)
- No server or installation required - runs entirely in the browser

## 🚀 Quick Start

1. **Upload Student Data**
   - Prepare a CSV file with student information and skill ratings
   - Use the provided sample format or your own data
   - Upload via "Choose Student CSV File"

2. **Configure Teams**
   - Select classes to include in teams
   - Specify number of teams for each class combination
   - Add multiple configurations for different class groups

3. **Generate Teams**
   - Click "Generate Teams" to automatically create balanced teams
   - Teams are balanced across all skill areas

4. **Review and Adjust**
   - View team assignments in Section 3
   - Use analysis in Section 4 to assess team balance
   - Move students between teams as needed

5. **Export Results**
   - Download team assignments as CSV for record-keeping
   - Import previous team configurations to continue editing

## 📊 CSV Format

### Student Data Import
Required columns:
- Timestamp
- First Name
- Last Name
- Class
- Skills (format: "Skills rate yourself (1 = Beginner, 5 = Expert) [SkillName]")

Example:
```csv
Timestamp,First Name,Last Name,Class,"Skills rate yourself (1 = Beginner, 5 = Expert) [Maths]","Skills rate yourself (1 = Beginner, 5 = Expert) [English]"
10/14/2025 14:50:03,Ravi,Kumar,10,1,2
10/14/2025 14:51:17,Priya,Sharma,9,4,5
```

Team Configuration Export/Import
The tool exports teams in this format:
```
Team,Classes,First Name,Last Name,Class,Maths,English,Science
"Team 1 (Classes 9, 10)","9, 10","Ravi","Kumar",10,1,2,3
```

🎯 Skill Rating Scale
1: Beginner

2: Basic

3: Intermediate

4: Advanced

5: Expert

🔧 Advanced Features
Skill Editing
Click the ✏️ icon next to any student to edit their skill levels

Changes instantly update team analysis and balance indicators

Team Analysis Filters
View overall team performance or filter by specific skills

See individual student contributions to each skill area

Fairness indicators help identify unbalanced teams

Bulk Student Movement
Select multiple students using checkboxes or clicks

Move them to different teams in one operation

Useful for manual team balancing

🔄 Workflow
Initial Setup: Upload student CSV with skills

Team Configuration: Define class combinations and team counts

Generation: Auto-balance teams based on skills

Analysis: Review team composition and fairness

Adjustment: Manually fine-tune team assignments

Export: Save final team configuration
