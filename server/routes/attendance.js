const express = require('express')
const router = express.Router()

const Attendance = require('../models/Attendance')
const ClassSession = require('../models/ClassSession')
const User = require('../models/User')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest, notFound } = require('../utils/http')
const { toObjectId } = require('../utils/facultyId')
const { uploadExcel } = require('../middleware/uploadExcel')
const { parseUploadBuffer, toCsv } = require('../utils/excelImport')

function dayStart(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function fid(req) {
  return toObjectId(req.user.id)
}

// GET /api/attendance/template
router.get('/template', protect, allowRoles('faculty'), (req, res) => {
  const csv = toCsv(['usn', 'status'], ['SG23BCA160', 'P'])
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename=attendance_upload_template.csv')
  res.send(csv)
})

// GET /api/attendance/students/:semester (faculty)
router.get('/students/:semester', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const sem = Number(req.params.semester)
    if (!sem) return badRequest(res, 'Invalid semester')
    const students = await User.find({ role: 'student', status: 'approved', semester: sem })
      .select('full_name usn semester')
      .sort({ usn: 1 })
    res.json(students)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/attendance/sessions?subject=&semester= (faculty) — class history
router.get('/sessions', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const facultyId = fid(req)
    const query = { faculty_id: facultyId }
    if (req.query.subject) query.subject = String(req.query.subject)
    if (req.query.semester) query.semester = Number(req.query.semester)
    const sessions = await ClassSession.find(query).sort({ date: -1 }).limit(100)
    
    // Get detailed attendance for each session
    const sessionsWithDetails = await Promise.all(sessions.map(async (session) => {
      const attendance = await Attendance.find({
        faculty_id: facultyId,
        subject: session.subject,
        date: session.date,
      }).populate('student_id', 'full_name usn semester').sort({ 'student_id.usn': 1 })
      
      return {
        ...session.toObject(),
        attendance: attendance,
      }
    }))
    
    res.json(sessionsWithDetails)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/attendance/sheet/:subject/:date (faculty)
router.get('/sheet/:subject/:date', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const subject = String(req.params.subject)
    const d = dayStart(req.params.date)
    if (Number.isNaN(d.getTime())) return badRequest(res, 'Invalid date')

    const session = await ClassSession.findOne({
      faculty_id: fid(req),
      subject,
      date: d,
    })

    const items = await Attendance.find({ faculty_id: fid(req), subject, date: d })
      .populate('student_id', 'full_name usn semester')
      .sort({ 'student_id.usn': 1 })

    res.json({ session, entries: items })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/attendance/mark (faculty) bulk
router.post('/mark', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const { subject, semester, date, entries, topic } = req.body
    const sem = Number(semester)
    const d = dayStart(date)
    const facultyId = fid(req)
    if (!subject || !sem || !d || !Array.isArray(entries)) return badRequest(res, 'Missing required fields')

    const existing = await ClassSession.findOne({ faculty_id: facultyId, subject: String(subject), date: d })
    if (existing?.session_type === 'cancelled')
      return badRequest(res, 'This class was marked as cancelled. Re-open it from history or pick another date.')

    const ops = entries
      .filter(e => e && e.student_id && e.status)
      .map(e => ({
        updateOne: {
          filter: { student_id: e.student_id, subject: String(subject), date: d },
          update: {
            $set: {
              student_id: e.student_id,
              faculty_id: facultyId,
              subject: String(subject),
              semester: sem,
              date: d,
              status: String(e.status),
            },
          },
          upsert: true,
        },
      }))

    if (ops.length === 0) return badRequest(res, 'No entries to save')
    await Attendance.bulkWrite(ops, { ordered: false })

    let present = 0
    let absent = 0
    let late = 0
    for (const e of entries) {
      if (e.status === 'P') present += 1
      else if (e.status === 'A') absent += 1
      else if (e.status === 'L') late += 1
    }

    await ClassSession.findOneAndUpdate(
      { faculty_id: facultyId, subject: String(subject), date: d },
      {
        $set: {
          faculty_id: facultyId,
          subject: String(subject),
          semester: sem,
          date: d,
          session_type: 'regular',
          cancel_reason: '',
          topic: topic ? String(topic) : '',
          present_count: present,
          absent_count: absent,
          late_count: late,
          total_students: entries.length,
        },
      },
      { upsert: true, new: true }
    )

    res.json({ message: 'Attendance saved' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/attendance/bulk-file — Excel upload
router.post('/bulk-file', protect, allowRoles('faculty'), uploadExcel.single('file'), async (req, res) => {
  try {
    const subject = String(req.body.subject || '')
    const sem = Number(req.body.semester)
    const date = req.body.date
    const topic = req.body.topic || ''
    const d = dayStart(date)
    const facultyId = fid(req)
    if (!subject || !sem || !d) return badRequest(res, 'subject, semester, and date required')
    if (!req.file) return badRequest(res, 'Excel/CSV file required')

    const existing = await ClassSession.findOne({ faculty_id: facultyId, subject: String(subject), date: d })
    if (existing?.session_type === 'cancelled')
      return badRequest(res, 'This class was marked as cancelled. Re-open it from history or pick another date.')

    const rows = parseUploadBuffer(req.file.buffer)
    const entries = rows
      .map(r => ({
        usn: String(r.usn || r.USN || '').trim().toUpperCase(),
        status: String(r.status || r.Status || 'P').trim().toUpperCase(),
      }))
      .filter(r => r.usn && ['P', 'A', 'L'].includes(r.status))

    const results = { saved: 0, skipped: 0, errors: [] }
    const validStatuses = ['P', 'A', 'L']

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      const st = await User.findOne({ usn: e.usn, role: 'student', semester: sem })
      if (!st) {
        results.errors.push({ row: i + 2, message: `USN not found in Sem ${sem}: ${e.usn}` })
        results.skipped++
        continue
      }
      if (!validStatuses.includes(e.status)) {
        results.errors.push({ row: i + 2, message: `Invalid status (use P, A, or L): ${e.status}` })
        results.skipped++
        continue
      }

      await Attendance.findOneAndUpdate(
        { student_id: st._id, subject: String(subject), date: d },
        {
          $set: {
            student_id: st._id,
            faculty_id: facultyId,
            subject: String(subject),
            semester: sem,
            date: d,
            status: e.status,
          },
        },
        { upsert: true }
      )
      results.saved++
    }

    // Update class session counts
    let present = 0
    let absent = 0
    let late = 0
    for (const e of entries) {
      if (e.status === 'P') present += 1
      else if (e.status === 'A') absent += 1
      else if (e.status === 'L') late += 1
    }

    await ClassSession.findOneAndUpdate(
      { faculty_id: facultyId, subject: String(subject), date: d },
      {
        $set: {
          faculty_id: facultyId,
          subject: String(subject),
          semester: sem,
          date: d,
          session_type: 'regular',
          cancel_reason: '',
          topic: String(topic),
          present_count: present,
          absent_count: absent,
          late_count: late,
          total_students: entries.length,
        },
      },
      { upsert: true, new: true }
    )

    res.json({ message: `Uploaded ${results.saved} attendance records from file`, ...results })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/attendance/cancel — mark class cancelled (no attendance counted)
router.post('/cancel', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const { subject, semester, date, cancel_reason, topic } = req.body
    const sem = Number(semester)
    const d = dayStart(date)
    const facultyId = fid(req)
    if (!subject || !sem || !d) return badRequest(res, 'Subject, semester, and date are required')

    await Attendance.deleteMany({ faculty_id: facultyId, subject: String(subject), date: d })

    await ClassSession.findOneAndUpdate(
      { faculty_id: facultyId, subject: String(subject), date: d },
      {
        $set: {
          faculty_id: facultyId,
          subject: String(subject),
          semester: sem,
          date: d,
          session_type: 'cancelled',
          cancel_reason: cancel_reason ? String(cancel_reason) : 'Class cancelled',
          topic: topic ? String(topic) : '',
          present_count: 0,
          absent_count: 0,
          late_count: 0,
          total_students: 0,
        },
      },
      { upsert: true, new: true }
    )

    res.json({ message: 'Class marked as cancelled' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/attendance/reopen — undo cancel so faculty can mark again
router.post('/reopen', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const { subject, date } = req.body
    const d = dayStart(date)
    const facultyId = fid(req)
    if (!subject || !d) return badRequest(res, 'Subject and date are required')

    const session = await ClassSession.findOne({
      faculty_id: facultyId,
      subject: String(subject),
      date: d,
    })
    if (!session) return notFound(res, 'No session found for this date')
    if (session.session_type !== 'cancelled')
      return badRequest(res, 'Session is not cancelled')

    session.session_type = 'regular'
    session.cancel_reason = ''
    await session.save()
    res.json({ message: 'Session reopened — you can mark attendance now' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/attendance/my (student) summary per subject
router.get('/my', protect, allowRoles('student'), async (req, res) => {
  try {
    const studentId = req.user.id
    const sem = Number(req.user.semester)
    if (!sem) return badRequest(res, 'Semester not set')

    const all = await Attendance.find({ student_id: studentId, semester: sem })
      .select('subject status date')
      .sort({ date: 1 })

    const cancelled = await ClassSession.find({
      semester: sem,
      session_type: 'cancelled',
    }).select('subject date')

    const cancelledKeys = new Set(
      cancelled.map(c => `${c.subject}|${dayStart(c.date).toISOString()}`)
    )

    const bySubject = {}
    for (const a of all) {
      const key = `${a.subject}|${dayStart(a.date).toISOString()}`
      if (cancelledKeys.has(key)) continue

      const s = a.subject
      if (!bySubject[s]) bySubject[s] = { subject: s, total: 0, present: 0, absent: 0, late: 0, cancelled_days: 0 }
      bySubject[s].total += 1
      if (a.status === 'P') bySubject[s].present += 1
      else if (a.status === 'A') bySubject[s].absent += 1
      else if (a.status === 'L') bySubject[s].late += 1
    }

    for (const c of cancelled) {
      const s = c.subject
      if (!bySubject[s]) bySubject[s] = { subject: s, total: 0, present: 0, absent: 0, late: 0, cancelled_days: 0 }
      bySubject[s].cancelled_days = (bySubject[s].cancelled_days || 0) + 1
    }

    res.json(Object.values(bySubject))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/attendance/my/:subject (student) date-wise
router.get('/my/:subject', protect, allowRoles('student'), async (req, res) => {
  try {
    const subject = String(req.params.subject)
    const sem = Number(req.user.semester)
    const items = await Attendance.find({
      student_id: req.user.id,
      semester: sem,
      subject,
    }).select('date status').sort({ date: 1 })

    const cancelled = await ClassSession.find({
      semester: sem,
      subject,
      session_type: 'cancelled',
    }).select('date cancel_reason')

    const cancelMap = {}
    for (const c of cancelled) {
      cancelMap[dayStart(c.date).toISOString()] = c.cancel_reason || 'Cancelled'
    }

    res.json({
      records: items,
      cancelled_dates: cancelMap,
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
