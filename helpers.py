from flask import redirect, session, render_template
from functools import wraps
import sqlite3
from datetime import datetime, timedelta
import random

def login_required(f):
    """Decorate routes to require login."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if session.get("user_id") is None:
            return redirect("/login")
        return f(*args, **kwargs)
    return decorated_function

def apology(message, code=400):
    """Render apology message to user."""
    return render_template("apology.html", message=message, code=code), code

def get_db():
    """Get database connection."""
    conn = sqlite3.connect('studyflow.db')
    conn.row_factory = sqlite3.Row
    return conn

def calculate_streak(user_id, db):
    """Calculate current study streak."""
    today = datetime.now().date()
    streak = 0
    current_date = today
    
    while True:
        session_exists = db.execute(
            """SELECT COUNT(*) as count FROM sessions 
               WHERE user_id = ? AND session_date = ?""",
            (user_id, current_date)
        ).fetchone()["count"]
        
        if session_exists > 0:
            streak += 1
            current_date = current_date - timedelta(days=1)
        else:
            break
        
        if streak > 365:
            break
    
    return streak

def check_achievements(user_id, db):
    """Check and award achievements."""
    session_count = db.execute(
        "SELECT COUNT(*) as count FROM sessions WHERE user_id = ?",
        (user_id,)
    ).fetchone()["count"]
    
    total_hours = db.execute(
        "SELECT SUM(duration_minutes) / 60.0 as hours FROM sessions WHERE user_id = ?",
        (user_id,)
    ).fetchone()["hours"] or 0
    
    streak = calculate_streak(user_id, db)
    
    achievements = [
        (session_count >= 1, 'first_session', 'Getting Started', 'Completed your first study session! 🎯'),
        (session_count >= 10, '10_sessions', 'Consistent Learner', 'Completed 10 study sessions! 📚'),
        (total_hours >= 1, '1_hour', 'First Hour', 'Studied for 1 hour total! ⏰'),
        (total_hours >= 10, '10_hours', '10 Hour Scholar', 'Studied for 10 hours total! 🏆'),
        (total_hours >= 50, '50_hours', 'Dedicated Student', 'Studied for 50 hours total! 🌟'),
        (streak >= 3, '3_day_streak', 'Building Habits', '3 day study streak! 🔥'),
        (streak >= 7, '7_day_streak', 'Week Warrior', '7 day study streak! 💪'),
        (streak >= 30, '30_day_streak', 'Study Master', '30 day study streak! 👑')
    ]
    
    for condition, achievement_type, name, description in achievements:
        if condition:
            existing = db.execute(
                "SELECT COUNT(*) as count FROM achievements WHERE user_id = ? AND achievement_type = ?",
                (user_id, achievement_type)
            ).fetchone()["count"]
            
            if existing == 0:
                db.execute(
                    "INSERT INTO achievements (user_id, achievement_type, achievement_name, description) VALUES (?, ?, ?, ?)",
                    (user_id, achievement_type, name, description)
                )
    
    db.commit()

def get_or_create_subject(user_id, subject_name, db):
    """Get existing subject or create new one."""
    # Check if subject exists
    subject = db.execute(
        "SELECT * FROM subjects WHERE user_id = ? AND name = ?",
        (user_id, subject_name)
    ).fetchone()
    
    if subject:
        return subject["id"]
    
    # Create new subject with random color
    colors = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16']
    color = random.choice(colors)
    
    cursor = db.execute(
        "INSERT INTO subjects (user_id, name, color) VALUES (?, ?, ?)",
        (user_id, subject_name, color)
    )
    db.commit()
    return cursor.lastrowid