// Timer functionality

class StudyTimer {
    constructor() {
        this.timeLeft = 25 * 60; // Default 25 minutes
        this.totalTime = 25 * 60;
        this.isRunning = false;
        this.intervalId = null;
        
        this.initializeUI();
        this.bindEvents();
    }
    
    initializeUI() {
        this.timerDisplay = document.getElementById('timer-display');
        this.startBtn = document.getElementById('start-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.resetBtn = document.getElementById('reset-btn');
        this.progressRing = document.getElementById('progress-ring');
        this.durationSelect = document.getElementById('duration-select');
        this.customDuration = document.getElementById('custom-duration');
        
        this.updateDisplay();
    }
    
    bindEvents() {
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());
        
        this.durationSelect.addEventListener('change', (e) => {
            if (e.target.value === 'custom') {
                this.customDuration.style.display = 'block';
                this.customDuration.focus();
            } else {
                this.customDuration.style.display = 'none';
                this.setDuration(parseInt(e.target.value));
            }
        });
        
        this.customDuration.addEventListener('change', (e) => {
            const minutes = parseInt(e.target.value);
            if (minutes > 0) {
                this.setDuration(minutes);
            }
        });
    }
    
    setDuration(minutes) {
        if (!this.isRunning) {
            this.timeLeft = minutes * 60;
            this.totalTime = minutes * 60;
            this.updateDisplay();
        }
    }
    
    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.startBtn.style.display = 'none';
            this.pauseBtn.style.display = 'inline-flex';
            
            this.intervalId = setInterval(() => {
                this.timeLeft--;
                this.updateDisplay();
                
                if (this.timeLeft <= 0) {
                    this.complete();
                }
            }, 1000);
        }
    }
    
    pause() {
        if (this.isRunning) {
            this.isRunning = false;
            clearInterval(this.intervalId);
            this.startBtn.style.display = 'inline-flex';
            this.pauseBtn.style.display = 'none';
        }
    }
    
    reset() {
        this.pause();
        this.timeLeft = this.totalTime;
        this.updateDisplay();
    }
    
    complete() {
        this.pause();
        this.playSound();
        this.showNotification();
        this.showCompletionModal();
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        this.timerDisplay.textContent = 
            `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        
        // Update progress ring
        const progress = ((this.totalTime - this.timeLeft) / this.totalTime) * 100;
        this.updateProgressRing(progress);
        
        // Update page title
        document.title = `${this.timerDisplay.textContent} - StudyFlow`;
    }
    
    updateProgressRing(progress) {
        const circumference = 2 * Math.PI * 120;
        const offset = circumference - (progress / 100) * circumference;
        this.progressRing.style.strokeDashoffset = offset;
    }
    
    showCompletionModal() {
        const modal = document.getElementById('completion-modal');
        const subjectInput = document.getElementById('session-subject');
        const notesInput = document.getElementById('session-notes');
        const saveBtn = document.getElementById('save-session-btn');
        
        modal.style.display = 'block';
        
        const studyMinutes = Math.floor(this.totalTime / 60);
        document.getElementById('session-duration-display').textContent = 
            `${studyMinutes} minutes`;
        
        saveBtn.onclick = () => {
            const subjectName = subjectInput.value.trim();
            const notes = notesInput.value.trim();
            
            if (!subjectName) {
                showToast('Please enter a subject name', 'error');
                return;
            }
            
            this.saveSession(subjectName, studyMinutes, notes);
            modal.style.display = 'none';
            subjectInput.value = '';
            notesInput.value = '';
        };
        
        // Close modal functionality
        const closeBtn = modal.querySelector('.close');
        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };
        
        // Focus on subject input
        setTimeout(() => subjectInput.focus(), 100);
    }
    
    async saveSession(subjectName, duration, notes) {
        try {
            const response = await fetch('/api/session/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    subject_name: subjectName,
                    duration_minutes: duration,
                    notes: notes,
                    date: new Date().toISOString().split('T')[0]
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showToast('Study session saved!', 'success');
                this.reset();
            } else {
                showToast('Failed to save session', 'error');
            }
        } catch (error) {
            console.error('Error saving session:', error);
            showToast('Network error', 'error');
        }
    }
    
    playSound() {
        // Create simple beep sound
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
            console.log('Audio not supported');
        }
    }
    
    showNotification() {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('StudyFlow', { 
                body: 'Study session complete! Time for a break.',
                icon: '/static/favicon.ico'
            });
        }
    }
}

// Initialize timer when page loads
document.addEventListener('DOMContentLoaded', () => {
    const timer = new StudyTimer();
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
});