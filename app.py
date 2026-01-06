from flask import Flask, render_template, request, redirect, session, jsonify, make_response
from flask_session import Session
from werkzeug.security import check_password_hash, generate_password_hash
from helpers import login_required, apology, get_db, calculate_streak, check_achievements, get_or_create_subject
from datetime import datetime, timedelta
import csv
from io import StringIO

app = Flask(__name__)
app.config["SESSION_PERMANENT"] = False
app.config["SESSION_TYPE"] = "filesystem"
Session(app)

# Authentication Routes
@app.route("/register", methods=["GET", "POST"])
def register():
    """Register new user"""
    if request.method == "POST":
        username = request.form.get("username")
        password = request.form.get("password")
        confirmation = request.form.get("confirmation")
        email = request.form.get("email")
        
        if not username or not password or not confirmation:
            return apology("must provide username and password", 400)
        
        if password != confirmation:
            return apology("passwords must match", 400)
        
        hash_pw = generate_password_hash(password)
        
        db = get_db()
        try:
            cursor = db.execute(
                "INSERT INTO users (username, hash, email) VALUES (?, ?, ?)",
                (username, hash_pw, email)
            )
            db.commit()
            user_id = cursor.lastrowid
            
            db.execute("INSERT INTO user_settings (user_id) VALUES (?)", (user_id,))
            db.commit()
            
            session["user_id"] = user_id
            return redirect("/")
        except Exception:
            return apology("username already exists", 400)
        finally:
            db.close()
    
    return render_template("register.html")

@app.route("/login", methods=["GET", "POST"])
def login():
    """Log user in"""
    session.clear()
    
    if request.method == "POST":
        username = request.form.get("username")
        password = request.form.get("password")
        
        if not username or not password:
            return apology("must provide username and password", 403)
        
        db = get_db()
        user = db.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()
        db.close()
        
        if user is None or not check_password_hash(user["hash"], password):
            return apology("invalid username and/or password", 403)
        
        session["user_id"] = user["id"]
        return redirect("/")
    
    return render_template("login.html")

@app.route("/logout")
def logout():
    """Log user out"""
    session.clear()
    return redirect("/")

# Main Dashboard
@app.route("/")
@login_required
def index():
    """Show dashboard"""
    db = get_db()
    
    subjects = db.execute(
        "SELECT * FROM subjects WHERE user_id = ? ORDER BY name",
        (session["user_id"],)
    ).fetchall()
    
    today = datetime.now().date()
    sessions_today = db.execute(
        """SELECT s.*, sub.name as subject_name, sub.color 
           FROM sessions s 
           JOIN subjects sub ON s.subject_id = sub.id 
           WHERE s.user_id = ? AND s.session_date = ?
           ORDER BY s.created_at DESC""",
        (session["user_id"], today)
    ).fetchall()
    
    planned_today = db.execute(
        """SELECT p.*, sub.name as subject_name, sub.color 
           FROM planned_sessions p 
           JOIN subjects sub ON p.subject_id = sub.id 
           WHERE p.user_id = ? AND p.planned_date = ? AND p.completed = 0
           ORDER BY p.planned_time""",
        (session["user_id"], today)
    ).fetchall()
    
    total_today = db.execute(
        """SELECT SUM(duration_minutes) as total 
           FROM sessions 
           WHERE user_id = ? AND session_date = ?""",
        (session["user_id"], today)
    ).fetchone()["total"] or 0
    
    streak = calculate_streak(session["user_id"], db)
    
    settings = db.execute(
        "SELECT * FROM user_settings WHERE user_id = ?",
        (session["user_id"],)
    ).fetchone()
    
    db.close()
    
    return render_template(
        "index.html",
        subjects=subjects,
        sessions_today=sessions_today,
        planned_today=planned_today,
        total_today=total_today,
        streak=streak,
        dark_mode=settings["dark_mode"] if settings else 0
    )

# Timer Routes
@app.route("/timer")
@login_required
def timer():
    """Study timer page"""
    db = get_db()
    
    subjects = db.execute(
        "SELECT * FROM subjects WHERE user_id = ? ORDER BY name",
        (session["user_id"],)
    ).fetchall()
    
    db.close()
    return render_template("timer.html", subjects=subjects)

@app.route("/api/session/save", methods=["POST"])
@login_required
def save_session():
    """Save completed study session"""
    data = request.get_json()
    
    subject_name = data.get("subject_name")
    duration = data.get("duration_minutes")
    notes = data.get("notes", "")
    session_date = data.get("date", str(datetime.now().date()))
    
    if not subject_name or not duration:
        return jsonify({"error": "Missing required fields"}), 400
    
    db = get_db()
    subject_id = get_or_create_subject(session["user_id"], subject_name, db)
    
    cursor = db.execute(
        """INSERT INTO sessions 
           (user_id, subject_id, session_date, duration_minutes, session_type, notes, completed)
           VALUES (?, ?, ?, ?, 'timer', ?, 1)""",
        (session["user_id"], subject_id, session_date, duration, notes)
    )
    db.commit()
    
    session_id = cursor.lastrowid
    check_achievements(session["user_id"], db)
    
    db.close()
    
    return jsonify({"success": True, "session_id": session_id})

# Planner Routes
@app.route("/planner")
@login_required
def planner():
    """Study planner page"""
    db = get_db()
    
    subjects = db.execute(
        "SELECT * FROM subjects WHERE user_id = ? ORDER BY name",
        (session["user_id"],)
    ).fetchall()
    
    db.close()
    return render_template("planner.html", subjects=subjects)

@app.route("/api/planner/sessions", methods=["GET"])
@login_required
def get_planned_sessions():
    """Get planned sessions for calendar"""
    start_date = request.args.get("start")
    end_date = request.args.get("end")
    
    db = get_db()
    sessions = db.execute(
        """SELECT p.*, sub.name as subject_name, sub.color
           FROM planned_sessions p
           JOIN subjects sub ON p.subject_id = sub.id
           WHERE p.user_id = ? AND p.planned_date BETWEEN ? AND ?""",
        (session["user_id"], start_date, end_date)
    ).fetchall()
    
    db.close()
    
    return jsonify([dict(row) for row in sessions])

@app.route("/api/planner/add", methods=["POST"])
@login_required
def add_planned_session():
    """Add new planned session"""
    data = request.get_json()
    
    subject_name = data.get("subject_name")
    date = data.get("date")
    time = data.get("time")
    duration_str = data.get("duration")
    title = data.get("title", "")
    
    # Parse duration (format: "1:30" for 90 minutes)
    if ":" in duration_str:
        hours, minutes = map(int, duration_str.split(":"))
        duration = hours * 60 + minutes
    else:
        duration = int(duration_str)
    
    db = get_db()
    subject_id = get_or_create_subject(session["user_id"], subject_name, db)
    
    cursor = db.execute(
        """INSERT INTO planned_sessions 
           (user_id, subject_id, planned_date, planned_time, planned_duration, title)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (session["user_id"], subject_id, date, time, duration, title)
    )
    db.commit()
    
    planned_id = cursor.lastrowid
    db.close()
    
    return jsonify({"success": True, "id": planned_id})

@app.route("/api/sessions", methods=["GET"])
@login_required
def get_sessions():
    """Get sessions for a specific date"""
    date = request.args.get("date")
    
    db = get_db()
    
    # Get completed sessions
    completed = db.execute(
        """SELECT s.*, sub.name as subject_name, sub.color, 'completed' as type
           FROM sessions s
           JOIN subjects sub ON s.subject_id = sub.id
           WHERE s.user_id = ? AND s.session_date = ?
           ORDER BY s.created_at""",
        (session["user_id"], date)
    ).fetchall()
    
    # Get planned sessions
    planned = db.execute(
        """SELECT p.*, sub.name as subject_name, sub.color, 'planned' as type
           FROM planned_sessions p
           JOIN subjects sub ON p.subject_id = sub.id
           WHERE p.user_id = ? AND p.planned_date = ?
           ORDER BY p.planned_time""",
        (session["user_id"], date)
    ).fetchall()
    
    db.close()
    
    return jsonify({
        "completed": [dict(row) for row in completed],
        "planned": [dict(row) for row in planned]
    })

@app.route("/api/sessions/<int:session_id>", methods=["PUT", "DELETE"])
@login_required
def edit_session(session_id):
    """Edit or delete a session"""
    db = get_db()
    
    if request.method == "DELETE":
        db.execute("DELETE FROM sessions WHERE id = ? AND user_id = ?", 
                  (session_id, session["user_id"]))
        db.commit()
        db.close()
        return jsonify({"success": True})
    
    elif request.method == "PUT":
        data = request.get_json()
        subject_name = data.get("subject_name")
        date = data.get("date")
        time = data.get("time")
        duration = data.get("duration")
        notes = data.get("notes", "")
        
        subject_id = get_or_create_subject(session["user_id"], subject_name, db)
        
        db.execute(
            """UPDATE sessions 
               SET subject_id = ?, session_date = ?, start_time = ?, 
                   duration_minutes = ?, notes = ?
               WHERE id = ? AND user_id = ?""",
            (subject_id, date, time, duration, notes, session_id, session["user_id"])
        )
        db.commit()
        db.close()
        return jsonify({"success": True})

@app.route("/api/planned/<int:planned_id>", methods=["PUT", "DELETE"])
@login_required
def edit_planned_session(planned_id):
    """Edit or delete a planned session"""
    db = get_db()
    
    if request.method == "DELETE":
        db.execute("DELETE FROM planned_sessions WHERE id = ? AND user_id = ?", 
                  (planned_id, session["user_id"]))
        db.commit()
        db.close()
        return jsonify({"success": True})
    
    elif request.method == "PUT":
        data = request.get_json()
        subject_name = data.get("subject_name")
        date = data.get("date")
        time = data.get("time")
        duration_str = data.get("duration")
        title = data.get("title", "")
        
        # Parse duration
        if ":" in duration_str:
            hours, minutes = map(int, duration_str.split(":"))
            duration = hours * 60 + minutes
        else:
            duration = int(duration_str)
        
        subject_id = get_or_create_subject(session["user_id"], subject_name, db)
        
        db.execute(
            """UPDATE planned_sessions 
               SET subject_id = ?, planned_date = ?, planned_time = ?, 
                   planned_duration = ?, title = ?
               WHERE id = ? AND user_id = ?""",
            (subject_id, date, time, duration, title, planned_id, session["user_id"])
        )
        db.commit()
        db.close()
        return jsonify({"success": True})

# Analytics Routes
@app.route("/analytics")
@login_required
def analytics():
    """Analytics dashboard"""
    return render_template("analytics.html")

@app.route("/api/analytics/overview", methods=["GET"])
@login_required
def analytics_overview():
    """Get analytics overview data"""
    period = request.args.get("period", "week")
    
    db = get_db()
    
    if period == "week":
        date_filter = "date('now', '-7 days')"
    elif period == "month":
        date_filter = "date('now', '-30 days')"
    else:
        date_filter = "date('now', '-365 days')"
    
    total = db.execute(
        f"""SELECT SUM(duration_minutes) as total 
            FROM sessions 
            WHERE user_id = ? AND session_date >= {date_filter}""",
        (session["user_id"],)
    ).fetchone()["total"] or 0
    
    by_subject = db.execute(
        f"""SELECT sub.name, sub.color, SUM(s.duration_minutes) as minutes
            FROM sessions s
            JOIN subjects sub ON s.subject_id = sub.id
            WHERE s.user_id = ? AND s.session_date >= {date_filter}
            GROUP BY sub.id
            ORDER BY minutes DESC""",
        (session["user_id"],)
    ).fetchall()
    
    daily = db.execute(
        f"""SELECT session_date, SUM(duration_minutes) as minutes
            FROM sessions
            WHERE user_id = ? AND session_date >= {date_filter}
            GROUP BY session_date
            ORDER BY session_date""",
        (session["user_id"],)
    ).fetchall()
    
    avg_session = db.execute(
        f"""SELECT AVG(duration_minutes) as avg
            FROM sessions
            WHERE user_id = ? AND session_date >= {date_filter}""",
        (session["user_id"],)
    ).fetchone()["avg"] or 0
    
    db.close()
    
    return jsonify({
        "total_minutes": total,
        "total_hours": round(total / 60, 1),
        "by_subject": [dict(row) for row in by_subject],
        "daily": [dict(row) for row in daily],
        "avg_session_minutes": round(avg_session, 1)
    })

# Export functionality
@app.route("/export/sessions")
@login_required
def export_sessions():
    """Export study sessions as CSV"""
    db = get_db()
    
    sessions = db.execute(
        """SELECT s.session_date, sub.name as subject, s.duration_minutes, s.notes, s.session_type
           FROM sessions s
           JOIN subjects sub ON s.subject_id = sub.id
           WHERE s.user_id = ?
           ORDER BY s.session_date DESC""",
        (session["user_id"],)
    ).fetchall()
    
    db.close()
    
    si = StringIO()
    writer = csv.writer(si)
    writer.writerow(['Date', 'Subject', 'Duration (minutes)', 'Type', 'Notes'])
    
    for session_row in sessions:
        writer.writerow([
            session_row['session_date'],
            session_row['subject'],
            session_row['duration_minutes'],
            session_row['session_type'],
            session_row['notes'] or ''
        ])
    
    output = make_response(si.getvalue())
    output.headers["Content-Disposition"] = "attachment; filename=study_sessions.csv"
    output.headers["Content-type"] = "text/csv"
    
    return output

@app.route("/api/achievements")
@login_required
def get_achievements():
    """Get user achievements"""
    db = get_db()
    
    achievements = db.execute(
        "SELECT * FROM achievements WHERE user_id = ? ORDER BY earned_at DESC",
        (session["user_id"],)
    ).fetchall()
    
    db.close()
    return jsonify([dict(row) for row in achievements])

# Settings
@app.route("/settings", methods=["GET", "POST"])
@login_required
def settings():
    """User settings"""
    db = get_db()
    
    if request.method == "POST":
        dark_mode = 1 if request.form.get("dark_mode") else 0
        
        db.execute(
            "UPDATE user_settings SET dark_mode = ? WHERE user_id = ?",
            (dark_mode, session["user_id"])
        )
        db.commit()
        db.close()
        return redirect("/settings")
    
    user_settings = db.execute(
        "SELECT * FROM user_settings WHERE user_id = ?",
        (session["user_id"],)
    ).fetchone()
    
    db.close()
    return render_template("settings.html", settings=user_settings)

@app.route("/api/settings/dark-mode", methods=["POST"])
@login_required
def update_dark_mode():
    """Update dark mode setting"""
    data = request.get_json()
    dark_mode = 1 if data.get("dark_mode") else 0
    
    db = get_db()
    db.execute(
        "UPDATE user_settings SET dark_mode = ? WHERE user_id = ?",
        (dark_mode, session["user_id"])
    )
    db.commit()
    db.close()
    
    return jsonify({"success": True})

# Subject management
@app.route("/subjects")
@login_required
def subjects():
    """Subject management page"""
    db = get_db()
    
    subjects = db.execute(
        """SELECT s.*, 
           COALESCE(SUM(ses.duration_minutes), 0) as total_minutes
           FROM subjects s
           LEFT JOIN sessions ses ON s.id = ses.subject_id 
               AND ses.session_date >= date('now', '-7 days')
           WHERE s.user_id = ?
           GROUP BY s.id
           ORDER BY s.name""",
        (session["user_id"],)
    ).fetchall()
    
    db.close()
    return render_template("subjects.html", subjects=subjects)

@app.route("/api/subjects/<int:subject_id>", methods=["PUT"])
@login_required
def update_subject(subject_id):
    """Update a subject"""
    data = request.get_json()
    
    name = data.get("name")
    color = data.get("color")
    goal_hours = data.get("goal_hours", 0)
    
    db = get_db()
    db.execute(
        """UPDATE subjects 
           SET name = ?, color = ?, goal_hours_per_week = ?
           WHERE id = ? AND user_id = ?""",
        (name, color, goal_hours, subject_id, session["user_id"])
    )
    db.commit()
    db.close()
    
    return jsonify({"success": True})

@app.route("/api/planner/complete/<int:planned_id>", methods=["POST"])
@login_required
def complete_planned_session(planned_id):
    """Mark planned session as completed"""
    data = request.get_json()
    actual_duration = data.get("actual_duration")
    
    db = get_db()
    
    # Get planned session details
    planned = db.execute(
        "SELECT * FROM planned_sessions WHERE id = ? AND user_id = ?",
        (planned_id, session["user_id"])
    ).fetchone()
    
    if not planned:
        db.close()
        return jsonify({"error": "Session not found"}), 404
    
    # Create actual session
    cursor = db.execute(
        """INSERT INTO sessions 
           (user_id, subject_id, session_date, duration_minutes, session_type, completed)
           VALUES (?, ?, ?, ?, 'planned', 1)""",
        (session["user_id"], planned["subject_id"], planned["planned_date"], 
         actual_duration or planned["planned_duration"])
    )
    
    session_id = cursor.lastrowid
    
    # Mark planned session as completed
    db.execute(
        """UPDATE planned_sessions 
           SET completed = 1, actual_session_id = ?
           WHERE id = ?""",
        (session_id, planned_id)
    )
    
    db.commit()
    db.close()
    
    return jsonify({"success": True})

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return render_template("apology.html", message="Page not found", code=404), 404

@app.errorhandler(500)
def internal_error(error):
    return render_template("apology.html", message="Internal server error", code=500), 500

@app.errorhandler(400)
def bad_request(error):
    return render_template("apology.html", message="Bad request", code=400), 400

@app.errorhandler(403)
def forbidden(error):
    return render_template("apology.html", message="Access forbidden", code=403), 403

if __name__ == "__main__":
    app.run(debug=True)