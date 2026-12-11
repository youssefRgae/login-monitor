/**
 * Synthetic student directory for the SIS and LMS demo systems.
 * Every name, ID and record here is invented. The usernames match the
 * synthetic accounts in mockEvents.js (student01 to student28).
 *
 * Profiles are deterministic: the same username always gets the same record.
 */

/** Demo password for every synthetic student account. Never a real password. */
export const DEMO_PASSWORD = 'Campus@2026'

export const CURRENT_TERM = 'Fall 2026'
export const PREVIOUS_TERM = 'Spring 2026'

const NAMES = [
  'Mariam Adel', 'Omar Khaled', 'Nour Hassan', 'Youssef Samir', 'Salma Tarek',
  'Karim Mostafa', 'Habiba Ashraf', 'Ali Mahmoud', 'Farida Hany', 'Seif Ibrahim',
  'Malak Ahmed', 'Hamza Walid', 'Jana Sherif', 'Mohamed Ayman', 'Rawan Essam',
  'Ziad Hossam', 'Laila Magdy', 'Adam Fathy', 'Nada Sameh', 'Mostafa Reda',
  'Hana Gamal', 'Amr Nabil', 'Yara Osama', 'Marwan Ehab', 'Dina Kamal',
  'Tamer Saad', 'Lina Yasser', 'Khaled Emad',
]

const TRACKS = ['Cloud and Networks', 'Cybersecurity', 'Software Systems']
const ADVISORS = ['Dr. Hesham Fouad', 'Dr. Rania Lotfy', 'Dr. Ahmed Zaki', 'Dr. Mona Saber']

const CURRENT_COURSES = [
  { code: 'CET322', title: 'Introduction to Cloud Computing', credits: 3, instructor: 'Dr. Hesham Fouad', day: 'Sunday', time: '09:00–11:00', room: 'Lab C204' },
  { code: 'CET314', title: 'Network Security', credits: 3, instructor: 'Dr. Rania Lotfy', day: 'Monday', time: '11:00–13:00', room: 'Hall B102' },
  { code: 'CET331', title: 'Database Systems', credits: 3, instructor: 'Dr. Ahmed Zaki', day: 'Tuesday', time: '09:00–11:00', room: 'Lab C110' },
  { code: 'CET341', title: 'Operating Systems', credits: 3, instructor: 'Dr. Mona Saber', day: 'Wednesday', time: '13:00–15:00', room: 'Hall A201' },
  { code: 'MTH221', title: 'Probability and Statistics', credits: 3, instructor: 'Dr. Sherif Anwar', day: 'Thursday', time: '09:00–11:00', room: 'Hall A105' },
  { code: 'HUM201', title: 'Technical Writing', credits: 2, instructor: 'Ms. Aya Fahmy', day: 'Thursday', time: '12:00–14:00', room: 'Room D012' },
]

const PREVIOUS_COURSES = [
  { code: 'CET221', title: 'Computer Networks I', credits: 3 },
  { code: 'CET231', title: 'Data Structures', credits: 3 },
  { code: 'CET241', title: 'Digital Logic Design', credits: 3 },
  { code: 'CET251', title: 'Web Development', credits: 3 },
  { code: 'MTH211', title: 'Linear Algebra', credits: 3 },
]

const GRADE_POINTS = { A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2 }
const GRADES = Object.keys(GRADE_POINTS)

/** Coursework in the LMS, due relative to "now" so the demo never goes stale. */
const COURSEWORK = [
  { code: 'CET331', title: 'Quiz 4: Normalization', kind: 'Quiz', dueInHours: 26 },
  { code: 'CET322', title: 'Stage 1 report: VM deployment', kind: 'Assignment', dueInHours: 50 },
  { code: 'MTH221', title: 'Problem set 6', kind: 'Assignment', dueInHours: 74 },
  { code: 'CET314', title: 'Lab 5: Firewall rules', kind: 'Lab', dueInHours: 98 },
  { code: 'HUM201', title: 'Project proposal draft', kind: 'Assignment', dueInHours: 122 },
  { code: 'CET341', title: 'Process scheduling exercise', kind: 'Assignment', dueInHours: 146 },
  { code: 'CET322', title: 'Lab 3: Docker network and volume', kind: 'Lab', dueInHours: 218 },
]

const ANNOUNCEMENTS = [
  { code: 'CET322', author: 'Dr. Hesham Fouad', hoursAgo: 3, text: 'Stage 1 VM images must use the snapshot from Lab 2. Bring your notes to Sunday’s lab.' },
  { code: 'CET314', author: 'Dr. Rania Lotfy', hoursAgo: 20, text: 'Lab 5 is open. Test every firewall rule from the host-only network before you submit.' },
  { code: 'CET331', author: 'Dr. Ahmed Zaki', hoursAgo: 46, text: 'Quiz 4 covers 1NF to BCNF. The practice set is in the course files.' },
]

const RECENT_GRADES = [
  { code: 'CET331', title: 'Quiz 3', outOf: 10 },
  { code: 'CET322', title: 'Lab 2: VM cloning', outOf: 20 },
  { code: 'CET314', title: 'Lab 4: Packet capture', outOf: 15 },
  { code: 'MTH221', title: 'Problem set 5', outOf: 25 },
]

function seededRandom(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round = (value, places) => Math.round(value * 10 ** places) / 10 ** places

export const STUDENT_USERNAMES = NAMES.map((_, i) => `student${String(i + 1).padStart(2, '0')}`)

/** Returns the student's record, or null when the username is not a student. */
export function findStudent(username) {
  const index = STUDENT_USERNAMES.indexOf(username.trim().toLowerCase())
  if (index === -1) return null

  const rand = seededRandom(9000 + index)
  const ability = 0.35 + rand() * 0.65
  const dropped = Math.floor(rand() * CURRENT_COURSES.length)
  const courses = CURRENT_COURSES.filter((_, i) => i !== dropped || i === 0)
  const previous = PREVIOUS_COURSES.map((course) => {
    const step = Math.min(GRADES.length - 1, Math.max(0, Math.floor((1 - ability) * 6 + rand() * 2)))
    return { ...course, grade: GRADES[step] }
  })
  const termCredits = previous.reduce((sum, c) => sum + c.credits, 0)
  const termGpa = previous.reduce((sum, c) => sum + GRADE_POINTS[c.grade] * c.credits, 0) / termCredits
  const tuition = 52000
  const paid = rand() < 0.6 ? tuition : tuition / 2

  return {
    username: STUDENT_USERNAMES[index],
    name: NAMES[index],
    studentId: String(240110100 + index * 37),
    email: `${STUDENT_USERNAMES[index]}@students.sutech.example`,
    program: 'Information Technology',
    track: TRACKS[index % TRACKS.length],
    level: 'Level 3',
    status: 'Enrolled',
    advisor: ADVISORS[index % ADVISORS.length],
    cumulativeGpa: round(Math.min(4, termGpa * 0.6 + (2.2 + ability * 1.7) * 0.4), 2),
    creditsCompleted: 66 + Math.floor(rand() * 4) * 3,
    creditsRequired: 136,
    courses,
    previous,
    termGpa: round(termGpa, 2),
    tuition: { total: tuition, paid, dueDate: '2027-01-15' },
    progress: Object.fromEntries(courses.map((c) => [c.code, 35 + Math.floor(rand() * 50)])),
    recentGrades: RECENT_GRADES.filter((g) => courses.some((c) => c.code === g.code)).map((g) => ({
      ...g,
      score: round(g.outOf * Math.min(1, 0.55 + ability * 0.4 + rand() * 0.1), 1),
    })),
  }
}

/** LMS coursework for the student's courses, soonest first. */
export function courseworkFor(student, now = Date.now()) {
  const codes = new Set(student.courses.map((c) => c.code))
  return COURSEWORK.filter((w) => codes.has(w.code)).map((w) => ({
    ...w,
    dueAt: new Date(now + w.dueInHours * 3_600_000).toISOString(),
  }))
}

export function announcementsFor(student, now = Date.now()) {
  const codes = new Set(student.courses.map((c) => c.code))
  return ANNOUNCEMENTS.filter((a) => codes.has(a.code)).map((a) => ({
    ...a,
    postedAt: new Date(now - a.hoursAgo * 3_600_000).toISOString(),
  }))
}
