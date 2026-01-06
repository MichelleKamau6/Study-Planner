// Planner functionality

class StudyPlanner {
    constructor() {
        this.currentDate = new Date();
        this.selectedDate = null;
        this.plannedSessions = [];
        
        this.initializeCalendar();
        this.bindEvents();
    }
    
    initializeCalendar() {
        this.calendarEl = document.getElementById('calendar');
        this.monthYearDisplay = document.getElementById('month-year');
        this.renderCalendar();
    }
    
    bindEvents() {
        document.getElementById('prev-month').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderCalendar();
        });
        
        document.getElementById('next-month').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderCalendar();
        });
        
        document.getElementById('add-session-btn').addEventListener('click', () => {
            this.showAddSessionModal();
        });
        
        document.getElementById('save-planned-session').addEventListener('click', () => {
            this.savePlannedSession();
        });
        
        // Modal close buttons
        document.querySelectorAll('.modal .close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });
    }
    
    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
        this.monthYearDisplay.textContent = `${monthNames[month]} ${year}`;
        
        this.calendarEl.innerHTML = '';
        
        // Add day headers
        const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        dayHeaders.forEach(day => {
            const headerEl = document.createElement('div');
            headerEl.className = 'calendar-day-header';
            headerEl.textContent = day;
            this.calendarEl.appendChild(headerEl);
        });
        
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        // Add empty cells for days before month starts
        for (let i = 0; i < firstDay; i++) {
            const emptyEl = document.createElement('div');
            emptyEl.className = 'calendar-day empty';
            this.calendarEl.appendChild(emptyEl);
        }
        
        // Add days of month
        for (let day = 1; day <= daysInMonth; day++) {
            const dayEl = document.createElement('div');
            dayEl.className = 'calendar-day';
            
            const dateObj = new Date(year, month, day);
            const today = new Date();
            
            if (dateObj.toDateString() === today.toDateString()) {
                dayEl.classList.add('today');
            }
            
            dayEl.innerHTML = `<div class="day-number">${day}</div>`;
            
            const sessionsContainer = document.createElement('div');
            sessionsContainer.className = 'day-sessions';
            dayEl.appendChild(sessionsContainer);
            
            dayEl.addEventListener('click', () => {
                this.selectDate(dateObj);
            });
            
            this.calendarEl.appendChild(dayEl);
        }
        
        this.loadPlannedSessions();
    }
    
    async loadPlannedSessions() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        const startDate = new Date(year, month, 1).toISOString().split('T')[0];
        const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];
        
        try {
            const response = await fetch(`/api/planner/sessions?start=${startDate}&end=${endDate}`);
            this.plannedSessions = await response.json();
            
            this.displayPlannedSessions();
        } catch (error) {
            console.error('Error loading planned sessions:', error);
        }
    }
    
    displayPlannedSessions() {
        document.querySelectorAll('.day-sessions').forEach(el => el.innerHTML = '');
        
        this.plannedSessions.forEach(session => {
            const sessionDate = new Date(session.planned_date);
            const dayEl = this.getDayElement(sessionDate);
            
            if (dayEl) {
                const sessionsContainer = dayEl.querySelector('.day-sessions');
                const sessionEl = document.createElement('div');
                sessionEl.className = 'planned-session';
                sessionEl.style.borderLeftColor = session.color;
                
                const time = session.planned_time ? 
                    new Date(`2000-01-01T${session.planned_time}`).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                    }) : '';
                
                sessionEl.innerHTML = `
                    <span class="session-subject">${session.subject_name}</span>
                    <span class="session-time">${time}</span>
                `;
                
                if (session.completed) {
                    sessionEl.classList.add('completed');
                }
                
                sessionEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.showSessionDetails(session);
                });
                
                sessionsContainer.appendChild(sessionEl);
            }
        });
    }
    
    getDayElement(date) {
        const year = date.getFullYear();
        const month = date.getMonth();
        const day = date.getDate();
        
        if (year !== this.currentDate.getFullYear() || 
            month !== this.currentDate.getMonth()) {
            return null;
        }
        
        const dayElements = this.calendarEl.querySelectorAll('.calendar-day:not(.empty)');
        return dayElements[day - 1];
    }
    
    selectDate(date) {
        document.querySelectorAll('.calendar-day').forEach(el => {
            el.classList.remove('selected');
        });
        
        const dayEl = this.getDayElement(date);
        if (dayEl) {
            dayEl.classList.add('selected');
        }
        
        this.selectedDate = date;
        this.showDateDetails(date);
    }
    
    async showDateDetails(date) {
        const detailsPanel = document.getElementById('date-details');
        const dateDisplay = document.getElementById('selected-date-display');
        
        dateDisplay.textContent = date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        const dateStr = date.toISOString().split('T')[0];
        
        try {
            const response = await fetch(`/api/sessions?date=${dateStr}`);
            const data = await response.json();
            
            const sessionsList = document.getElementById('date-sessions-list');
            sessionsList.innerHTML = '';
            
            // Show completed sessions
            if (data.completed.length > 0) {
                const completedHeader = document.createElement('h3');
                completedHeader.textContent = 'Completed Sessions';
                sessionsList.appendChild(completedHeader);
                
                data.completed.forEach(session => {
                    const sessionItem = this.createSessionItem(session, 'completed');
                    sessionsList.appendChild(sessionItem);
                });
            }
            
            // Show planned sessions
            if (data.planned.length > 0) {
                const plannedHeader = document.createElement('h3');
                plannedHeader.textContent = 'Planned Sessions';
                sessionsList.appendChild(plannedHeader);
                
                data.planned.forEach(session => {
                    const sessionItem = this.createSessionItem(session, 'planned');
                    sessionsList.appendChild(sessionItem);
                });
            }
            
            if (data.completed.length === 0 && data.planned.length === 0) {
                sessionsList.innerHTML = '<p class="no-sessions">No sessions for this day</p>';
            }
            
        } catch (error) {
            console.error('Error loading sessions:', error);
        }
        
        detailsPanel.style.display = 'block';
    }
    
    createSessionItem(session, type) {
        const sessionItem = document.createElement('div');
        sessionItem.className = 'session-item';
        if (session.completed) {
            sessionItem.classList.add('completed');
        }
        
        const time = session.planned_time || session.start_time;
        const timeStr = time ? 
            new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            }) : 'No time set';
        
        const duration = type === 'completed' ? session.duration_minutes : session.planned_duration;
        
        sessionItem.innerHTML = `
            <div class="session-color-bar" style="background-color: ${session.color}"></div>
            <div class="session-info">
                <h4>${session.subject_name}</h4>
                <p>${timeStr} • ${formatDuration(duration)}</p>
                ${session.title ? `<p class="session-title">${session.title}</p>` : ''}
                ${session.notes ? `<p class="session-notes">${session.notes}</p>` : ''}
            </div>
            <div class="session-actions">
                <button class="btn-small" onclick="planner.editSession(${session.id}, '${type}')">Edit</button>
                <button class="btn-small btn-danger" onclick="planner.deleteSession(${session.id}, '${type}')">Delete</button>
            </div>
        `;
        
        return sessionItem;
    }
    
    showAddSessionModal() {
        if (!this.selectedDate) {
            showToast('Please select a date first', 'error');
            return;
        }
        
        const modal = document.getElementById('add-session-modal');
        modal.style.display = 'block';
        
        document.getElementById('planned-date').value = 
            this.selectedDate.toISOString().split('T')[0];
        
        // Focus on subject input
        setTimeout(() => document.getElementById('planned-subject').focus(), 100);
    }
    
    async savePlannedSession() {
        const subjectName = document.getElementById('planned-subject').value.trim();
        const date = document.getElementById('planned-date').value;
        const time = document.getElementById('planned-time').value;
        const duration = document.getElementById('planned-duration').value.trim();
        const title = document.getElementById('planned-title').value.trim();
        
        if (!subjectName || !date || !duration) {
            showToast('Please fill in all required fields', 'error');
            return;
        }
        
        try {
            const response = await fetch('/api/planner/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    subject_name: subjectName,
                    date: date,
                    time: time,
                    duration: duration,
                    title: title
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                document.getElementById('add-session-modal').style.display = 'none';
                this.loadPlannedSessions();
                this.showDateDetails(this.selectedDate);
                showToast('Session planned successfully!', 'success');
                
                // Clear form
                document.getElementById('planned-subject').value = '';
                document.getElementById('planned-time').value = '';
                document.getElementById('planned-duration').value = '';
                document.getElementById('planned-title').value = '';
            }
        } catch (error) {
            console.error('Error saving planned session:', error);
            showToast('Failed to save session', 'error');
        }
    }
    
    editSession(sessionId, type) {
        // Implementation for editing sessions
        const modal = document.getElementById('edit-session-modal');
        const modalTitle = document.getElementById('edit-modal-title');
        
        modalTitle.textContent = type === 'completed' ? 'Edit Completed Session' : 'Edit Planned Session';
        
        // Show/hide appropriate fields
        const notesGroup = document.getElementById('edit-notes-group');
        const titleGroup = document.getElementById('edit-title-group');
        
        if (type === 'completed') {
            notesGroup.style.display = 'block';
            titleGroup.style.display = 'none';
        } else {
            notesGroup.style.display = 'none';
            titleGroup.style.display = 'block';
        }
        
        modal.style.display = 'block';
        
        // Store session info for saving
        modal.dataset.sessionId = sessionId;
        modal.dataset.sessionType = type;
    }
    
    async deleteSession(sessionId, type) {
        if (!confirm('Are you sure you want to delete this session?')) {
            return;
        }
        
        try {
            const endpoint = type === 'completed' ? 
                `/api/sessions/${sessionId}` : 
                `/api/planned/${sessionId}`;
            
            const response = await fetch(endpoint, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                this.loadPlannedSessions();
                this.showDateDetails(this.selectedDate);
                showToast('Session deleted', 'success');
            }
        } catch (error) {
            console.error('Error deleting session:', error);
            showToast('Failed to delete session', 'error');
        }
    }
}

// Initialize planner when page loads
let planner;
document.addEventListener('DOMContentLoaded', () => {
    planner = new StudyPlanner();
});