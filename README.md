# StudyFlow - Smart Study Session Planner & Tracker


#### Description:

StudyFlow is a comprehensive web-based study management application designed to help students maximize their productivity and track their learning progress. Built as my final project for my AI course, this application combines modern web development technologies to create an intuitive, feature-rich platform for managing study sessions, planning schedules, and analyzing study habits.

## Overview

In today's fast-paced educational environment, students often struggle to maintain consistent study habits and track their progress effectively. StudyFlow addresses this challenge by providing a centralized platform that combines essential study management features: a flexible study timer, a visual calendar-based planner for scheduling, and comprehensive analytics for understanding study patterns.

The application was built with a focus on user experience, offering both light and dark modes, responsive design for mobile and desktop use, and an intuitive interface that requires minimal learning curve. Unlike simple timer apps or basic planners, StudyFlow integrates multiple productivity tools into a cohesive ecosystem that adapts to each user's unique study needs.

## Key Features

### 1. Flexible Study Timer
- **Customizable Duration**: Choose from preset durations (15min to 2 hours) or set custom time
- **Progress Visualization**: Circular progress ring with real-time countdown
- **Audio Notifications**: Sound alerts when sessions complete
- **Browser Notifications**: Desktop notifications (with permission)
- **Session Logging**: Automatically log completed sessions with subject and notes

### 2. Study Planner
- **Interactive Calendar**: Monthly view with session indicators
- **Easy Scheduling**: Add study sessions with hours:minutes duration format
- **Subject Management**: Type any subject name - automatically creates new subjects
- **Session Tracking**: Mark planned sessions as complete
- **Visual Organization**: Color-coded subjects for easy identification
- **Session Editing**: Edit or delete both planned and completed sessions
- **Comprehensive View**: View both planned and completed sessions for any date

### 3. Analytics Dashboard
- **Study Statistics**: Total hours, session count, average session length
- **Subject Distribution**: Pie chart showing time allocation across subjects
- **Daily Progress**: Line graph tracking study duration over time
- **Period Views**: Switch between week, month, and year analytics
- **Data Export**: Export study sessions to CSV format

### 4. Subject Management
- **Auto-Creation**: Subjects are created automatically when you type new names
- **Color Coding**: Random colors assigned for visual distinction
- **Progress Tracking**: Weekly hour goals with progress bars
- **Flexible Input**: No need to pre-create subjects - just start studying
- **Edit & Delete**: Modify subject names, colors, and goals or remove subjects entirely

### 5. User Experience
- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Mobile Navigation**: Hamburger menu for mobile devices
- **Toast Notifications**: Success/error messages with icons
- **Loading States**: Visual feedback during operations

## Technical Architecture

### Backend (Python/Flask)
- **Framework**: Flask - lightweight and flexible
- **Database**: SQLite with proper constraints and indexes
- **Security**: Password hashing, SQL injection prevention, session management
- **API Design**: RESTful endpoints for frontend communication

### Frontend (HTML/CSS/JavaScript)
- **Vanilla JavaScript**: No frameworks - pure JS for better performance
- **CSS Grid/Flexbox**: Modern layout techniques
- **Chart.js**: Data visualization library
- **Responsive Design**: Mobile-first approach

### Database Schema
- **users**: User authentication and profiles
- **subjects**: Study subjects with colors and goals
- **sessions**: Completed study sessions
- **planned_sessions**: Future study plans
- **user_settings**: Customizable preferences
- **achievements**: Gamification milestones

## File Structure
```
cs50project/
├── app.py                 # Main Flask application
├── helpers.py             # Utility functions
├── schema.sql             # Database structure
├── studyflow.db          # SQLite database
├── requirements.txt       # Python dependencies
├── static/
│   ├── styles.css        # Complete stylesheet
│   ├── main.js           # General utilities
│   ├── timer.js          # Study timer logic
│   ├── planner.js        # Calendar functionality
│   └── analytics.js      # Charts and data viz
├── templates/
│   ├── layout.html       # Base template
│   ├── index.html        # Dashboard
│   ├── timer.html        # Study timer
│   ├── planner.html      # Study planner
│   ├── subjects.html     # Subject management
│   ├── analytics.html    # Analytics dashboard
│   ├── settings.html     # User settings
│   ├── login.html        # Authentication
│   ├── register.html     # User registration
│   └── apology.html      # Error handling
└── README.md             # This file
```

## Setup Instructions

### Prerequisites
- Python 3.7+
- pip (Python package manager)

### Installation
1. **Clone or download the project**
   ```bash
   cd cs50project
   ```

2. **Install dependencies**
   ```bash
   pip3 install -r requirements.txt
   ```

3. **Initialize database** (if not already created)
   ```bash
   sqlite3 studyflow.db < schema.sql
   ```

4. **Run the application**
   ```bash
   python3 app.py
   ```

5. **Open in browser**
   ```
   http://localhost:5000
   ```

## Usage Guide

### Getting Started
1. **Register** a new account or **login**
2. **Start studying** with the timer - just select duration and click start
3. **Log sessions** by typing any subject name when timer completes
4. **Plan ahead** using the calendar to schedule future study sessions
5. **Track progress** in the analytics dashboard

### Study Timer
- Select duration from dropdown or enter custom time
- Click Start to begin countdown
- Pause/resume as needed
- When complete, enter subject name and optional notes
- Session is automatically saved

### Study Planner
- Click any date on the calendar
- Add session with subject, time, and duration (hours:minutes)
- View both planned and completed sessions in the right panel
- Edit any session (planned or completed) to modify subject, date, time, duration, or notes
- Delete sessions you no longer need
- Mark planned sessions complete when finished

### Analytics
- View study statistics and charts
- Switch between week/month/year views
- Export data to CSV for external analysis

## Design Decisions

### Why Flexible Timer?
Moved away from rigid Pomodoro (25min) to customizable durations because different subjects and tasks require different time blocks. Users can still choose 25 minutes if they prefer Pomodoro technique.

### Why Auto-Create Subjects?
Eliminated the need to pre-manage subjects. Users can simply type "Mathematics", "History", or any subject when logging sessions. The system automatically creates and color-codes new subjects.

### Why Hours:Minutes Format?
Changed from minutes-only to hours:minutes (e.g., "1:30" for 90 minutes) because it's more intuitive for longer study sessions.

### Why SQLite?
Chose SQLite for simplicity and portability. Perfect for a single-user application that can be easily deployed without complex database setup.

## Security Features
- Password hashing with Werkzeug
- SQL injection prevention with parameterized queries
- Session management with Flask-Session
- Input validation on both frontend and backend
- Database constraints for data integrity

## Future Enhancements
- Study reminders and notifications
- Collaborative study groups
- Integration with calendar apps
- Mobile app version
- Advanced analytics with ML insights
- Study material attachments

## Technologies Used
- **Backend**: Python 3, Flask, SQLite3
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Libraries**: Chart.js, Flask-Session, Werkzeug
- **Tools**: VS Code, Git, Chrome DevTools

## Testing
Manually tested across:
- Multiple browsers (Chrome, Firefox, Safari)
- Different screen sizes (desktop, tablet, mobile)
- Various user workflows and edge cases
- Dark mode functionality
- Form validation and error handling

## Lessons Learned
1. **User Experience Matters**: Small details like loading states and toast notifications significantly improve perceived quality
2. **Flexibility Over Rigidity**: Allowing custom durations and auto-creating subjects made the app more user-friendly
3. **Progressive Enhancement**: Started with core functionality, then added polish and advanced features
4. **Database Design**: Proper constraints and indexes are crucial for data integrity and performance

## Conclusion

StudyFlow represents a complete full-stack web application that solves real problems for students. It demonstrates proficiency in database design, backend development, frontend interactivity, and user experience design. The project successfully combines multiple technologies to create a cohesive, useful tool that I personally use for tracking my own study sessions.

---

**Author**: Michelle Kamau  
**GitHub**: MichelleKamau6  
