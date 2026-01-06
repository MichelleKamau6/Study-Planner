// Analytics functionality

class StudyAnalytics {
    constructor() {
        this.currentPeriod = 'week';
        this.charts = {};
        
        this.initializeCharts();
        this.bindEvents();
        this.loadData();
    }
    
    bindEvents() {
        document.getElementById('period-week').addEventListener('click', () => {
            this.changePeriod('week');
        });
        
        document.getElementById('period-month').addEventListener('click', () => {
            this.changePeriod('month');
        });
        
        document.getElementById('period-year').addEventListener('click', () => {
            this.changePeriod('year');
        });
    }
    
    changePeriod(period) {
        this.currentPeriod = period;
        
        // Update button states
        document.querySelectorAll('.period-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(`period-${period}`).classList.add('active');
        
        this.loadData();
    }
    
    async loadData() {
        try {
            const response = await fetch(`/api/analytics/overview?period=${this.currentPeriod}`);
            const data = await response.json();
            
            this.updateOverviewStats(data);
            this.updateSubjectChart(data.by_subject);
            this.updateDailyChart(data.daily);
            
        } catch (error) {
            console.error('Error loading analytics data:', error);
        }
    }
    
    updateOverviewStats(data) {
        document.getElementById('total-hours').textContent = data.total_hours;
        document.getElementById('total-sessions').textContent = data.by_subject.length;
        document.getElementById('avg-session').textContent = data.avg_session_minutes;
    }
    
    initializeCharts() {
        // Subject Distribution Pie Chart
        const subjectCtx = document.getElementById('subject-chart').getContext('2d');
        this.charts.subject = new Chart(subjectCtx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: []
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const hours = (value / 60).toFixed(1);
                                return `${label}: ${hours} hours`;
                            }
                        }
                    }
                }
            }
        });
        
        // Daily Study Time Line Chart
        const dailyCtx = document.getElementById('daily-chart').getContext('2d');
        this.charts.daily = new Chart(dailyCtx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Study Time (minutes)',
                    data: [],
                    borderColor: '#3B82F6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return Math.floor(value / 60) + 'h';
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const minutes = context.parsed.y;
                                const hours = Math.floor(minutes / 60);
                                const mins = minutes % 60;
                                return `${hours}h ${mins}m`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    updateSubjectChart(subjectData) {
        const labels = subjectData.map(s => s.name);
        const data = subjectData.map(s => s.minutes);
        const colors = subjectData.map(s => s.color);
        
        this.charts.subject.data.labels = labels;
        this.charts.subject.data.datasets[0].data = data;
        this.charts.subject.data.datasets[0].backgroundColor = colors;
        this.charts.subject.update();
    }
    
    updateDailyChart(dailyData) {
        const labels = dailyData.map(d => {
            const date = new Date(d.session_date);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        const data = dailyData.map(d => d.minutes);
        
        this.charts.daily.data.labels = labels;
        this.charts.daily.data.datasets[0].data = data;
        this.charts.daily.update();
    }
}

// Initialize analytics when page loads
document.addEventListener('DOMContentLoaded', () => {
    const analytics = new StudyAnalytics();
});