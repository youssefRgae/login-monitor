from flask import Blueprint, abort, current_app, jsonify, session

from .db import connection
from .sessions import reject_sign_in, session_account, sign_in, sign_out


campus = Blueprint('campus', __name__, url_prefix='/api')
GRADE_POINTS = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D+': 1.3, 'D': 1.0, 'F': 0.0,
}
SYSTEM_ROUTE = '/<any(sis,lms):system>'


@campus.post(SYSTEM_ROUTE + '/sign-in')
def campus_sign_in(system):
    account, status = sign_in(system.upper(), 'student')
    if status:
        reject_sign_in(status)
    return jsonify(username=account['username'])


@campus.get(SYSTEM_ROUTE + '/me')
def campus_me(system):
    account = session_account(system.upper(), 'student')
    if account is None:
        abort(401)
    with connection() as db:
        record = student_record(db, account)
        if record is None:
            abort(404)
        history = db.execute(
            '''SELECT occurred_at, source_ip FROM login_events
               WHERE account_id = %s AND system = %s AND success AND id <= %s
               ORDER BY id DESC LIMIT 2''',
            (account['id'], system.upper(), session['event_id']),
        ).fetchall()
    sign_ins = [
        {'occurred_at': row['occurred_at'].isoformat(), 'source_ip': str(row['source_ip'])}
        for row in history
    ]
    return jsonify(
        **record, currentSignIn=sign_ins[0] if sign_ins else None,
        previousSignIn=sign_ins[1] if len(sign_ins) == 2 else None,
    )


@campus.post(SYSTEM_ROUTE + '/sign-out')
def campus_sign_out(system):
    sign_out(system.upper())
    return '', 204


def student_record(db, account):
    account_id = account['id']
    current = current_app.config['ACADEMIC_CURRENT_TERM']
    previous = current_app.config['ACADEMIC_PREVIOUS_TERM']
    student = db.execute('SELECT * FROM students WHERE account_id = %s', (account_id,)).fetchone()
    if student is None:
        return None
    courses = db.execute(
        '''SELECT c.code, c.title, c.credits, c.instructor, c.meeting_day AS day,
                  c.meeting_time AS time, c.room, e.progress
           FROM enrollments e JOIN courses c ON c.code = e.course_code
           WHERE e.account_id = %s AND e.term = %s ORDER BY c.code''',
        (account_id, current),
    ).fetchall()
    completed = db.execute(
        '''SELECT c.code, c.title, c.credits, e.grade
           FROM enrollments e JOIN courses c ON c.code = e.course_code
           WHERE e.account_id = %s AND e.term = %s ORDER BY c.code''',
        (account_id, previous),
    ).fetchall()
    tuition = db.execute(
        'SELECT total, paid, due_date FROM tuition WHERE account_id = %s AND term = %s',
        (account_id, current),
    ).fetchone()
    progress = {course['code']: course.pop('progress') or 0 for course in courses}
    return {
        'username': account['username'], 'name': account['full_name'], 'email': account['email'],
        'studentId': student['student_number'], 'program': student['program'], 'track': student['track'],
        'level': f"Level {student['level']}", 'status': student['status'], 'advisor': student['advisor'],
        'cumulativeGpa': float(student['cumulative_gpa'] or 0),
        'creditsCompleted': student['credits_completed'], 'creditsRequired': student['credits_required'],
        'courses': courses, 'previous': completed, 'termGpa': term_gpa(completed), 'progress': progress,
        'tuition': {
            'total': float(tuition['total']) if tuition else 0,
            'paid': float(tuition['paid']) if tuition else 0,
            'dueDate': tuition['due_date'].isoformat() if tuition and tuition['due_date'] else None,
        },
        'recentGrades': [],
    }


def term_gpa(courses):
    graded = [course for course in courses if course['grade'] in GRADE_POINTS]
    credits = sum(course['credits'] for course in graded)
    if not credits:
        return 0.0
    return round(sum(GRADE_POINTS[course['grade']] * course['credits'] for course in graded) / credits, 2)
