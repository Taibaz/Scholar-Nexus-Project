const express = require('express')
const router = express.Router()

const Marks = require('../models/Marks')
const User = require('../models/User')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest, forbidden } = require('../utils/http')
const { uploadExcel } = require('../middleware/uploadExcel')
const { parseUploadBuffer, toCsv } = require('../utils/excelImport')
const { toObjectId } = require('../utils/facultyId')

function fid(req) {
  return toObjectId(req.user.id)
}

// GET /api/marks/template
router.get('/template', protect, allowRoles('faculty'), (req, res) => {
  const csv = toCsv(['usn', 'marks_obtained'], ['SG23BCA160', '18'])
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename=marks_upload_template.csv')
  res.send(csv)
})

// GET /api/marks/grid?subject=&semester=&test_type=
router.get('/grid', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const subject = String(req.query.subject || '')
    const sem = Number(req.query.semester)
    const test_type = String(req.query.test_type || '')
    if (!subject || !sem || !test_type) return badRequest(res, 'subject, semester, test_type required')

    const students = await User.find({ role: 'student', status: 'approved', semester: sem })
      .select('full_name usn')
      .sort({ usn: 1 })

    const facultyId = fid(req)
    const existing = await Marks.find({
      $or: [{ faculty_id: facultyId }, { faculty_id: req.user.id }],
      subject,
      semester: sem,
      test_type,
    })
    const byStudent = new Map(existing.map(m => [String(m.student_id), m]))

    res.json({
      students,
      marks: students.map(s => {
        const m = byStudent.get(String(s._id))
        return {
          student_id: s._id,
          usn: s.usn,
          full_name: s.full_name,
          marks_obtained: m ? m.marks_obtained : null,
          max_marks: m ? m.max_marks : null,
          published: m ? m.published : false,
        }
      }),
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/marks/bulk — save many at once (manual or parsed excel on client)
router.post('/bulk', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const { subject, semester, test_type, max_marks, entries, publish } = req.body
    const sem = Number(semester)
    const mm = Number(max_marks)
    if (!subject || !sem || !test_type || Number.isNaN(mm))
      return badRequest(res, 'subject, semester, test_type, max_marks required')
    if (!Array.isArray(entries) || entries.length === 0)
      return badRequest(res, 'entries array required')

    const results = { saved: 0, skipped: 0, errors: [] }

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      let studentId = e.student_id
      if (!studentId && e.usn) {
        const st = await User.findOne({ usn: String(e.usn).toUpperCase(), role: 'student', semester: sem })
        if (!st) {
          results.errors.push({ row: i + 1, message: `Student not found: ${e.usn}` })
          results.skipped++
          continue
        }
        studentId = st._id
      }
      const mo = Number(e.marks_obtained)
      if (!studentId || Number.isNaN(mo)) {
        results.skipped++
        continue
      }
      if (mo < 0 || mo > mm) {
        results.errors.push({ row: i + 1, message: `Marks out of range (0-${mm})` })
        results.skipped++
        continue
      }

      await Marks.findOneAndUpdate(
        { student_id: studentId, subject: String(subject), test_type: String(test_type) },
        {
          $set: {
            student_id: studentId,
            faculty_id: fid(req),
            subject: String(subject),
            semester: sem,
            test_type: String(test_type),
            marks_obtained: mo,
            max_marks: mm,
            published: Boolean(publish),
          },
        },
        { upsert: true }
      )
      results.saved++
    }

    res.json({ message: `Saved ${results.saved} marks`, ...results })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/marks/bulk-file — Excel upload
router.post('/bulk-file', protect, allowRoles('faculty'), uploadExcel.single('file'), async (req, res) => {
  try {
    const subject = String(req.body.subject || '')
    const sem = Number(req.body.semester)
    const test_type = String(req.body.test_type || '')
    const mm = Number(req.body.max_marks)
    const publish = req.body.publish === 'true' || req.body.publish === true
    if (!subject || !sem || !test_type || Number.isNaN(mm))
      return badRequest(res, 'subject, semester, test_type, max_marks required')
    if (!req.file) return badRequest(res, 'Excel/CSV file required')

    const rows = parseUploadBuffer(req.file.buffer)
    const entries = rows
      .map(r => ({
        usn: String(r.usn || r.USN || '').trim().toUpperCase(),
        marks_obtained: r.marks_obtained ?? r.marks ?? r.mark ?? '',
      }))
      .filter(r => r.usn && r.marks_obtained !== '')

    req.body = { subject, semester: sem, test_type, max_marks: mm, entries, publish }
    // delegate logic inline
    const results = { saved: 0, skipped: 0, errors: [] }
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      const st = await User.findOne({ usn: e.usn, role: 'student', semester: sem })
      if (!st) {
        results.errors.push({ row: i + 2, message: `USN not found in Sem ${sem}: ${e.usn}` })
        results.skipped++
        continue
      }
      const mo = Number(e.marks_obtained)
      if (Number.isNaN(mo) || mo < 0 || mo > mm) {
        results.errors.push({ row: i + 2, message: 'Invalid marks value' })
        results.skipped++
        continue
      }
      await Marks.findOneAndUpdate(
        { student_id: st._id, subject, test_type },
        {
          $set: {
            student_id: st._id,
            faculty_id: fid(req),
            subject,
            semester: sem,
            test_type,
            marks_obtained: mo,
            max_marks: mm,
            published: publish,
          },
        },
        { upsert: true }
      )
      results.saved++
    }
    res.json({ message: `Uploaded ${results.saved} marks from file`, ...results })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/marks (faculty) upsert — single
router.post('/', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const { student_id, subject, semester, test_type, marks_obtained, max_marks } = req.body
    const sem = Number(semester)
    const mo = Number(marks_obtained)
    const mm = Number(max_marks)
    if (!student_id || !subject || !sem || !test_type || Number.isNaN(mo) || Number.isNaN(mm))
      return badRequest(res, 'Missing required fields')

    const doc = await Marks.findOneAndUpdate(
      { student_id, subject: String(subject), test_type: String(test_type) },
      {
        $set: {
          student_id,
          faculty_id: fid(req),
          subject: String(subject),
          semester: sem,
          test_type: String(test_type),
          marks_obtained: mo,
          max_marks: mm,
        },
      },
      { new: true, upsert: true }
    )
    res.json({ message: 'Marks saved', marks: doc })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PATCH /api/marks/publish/:subject/:test_type (faculty)
router.patch('/publish/:subject/:test_type', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const subject = String(req.params.subject)
    const test_type = String(req.params.test_type)
    await Marks.updateMany({ faculty_id: fid(req), subject, test_type }, { published: true })
    res.json({ message: 'Marks published' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/marks/my (student) only published
router.get('/my', protect, allowRoles('student'), async (req, res) => {
  try {
    const sem = Number(req.user.semester)
    const rows = await Marks.find({ student_id: req.user.id, semester: sem, published: true })
      .select('-__v')
      .sort({ subject: 1, test_type: 1 })
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/marks/subject/:subject (faculty) all marks for subject
router.get('/subject/:subject', protect, allowRoles('faculty'), async (req, res) => {
  try {
    const subject = String(req.params.subject)
    const query = { faculty_id: fid(req), subject }
    if (req.query.test_type) query.test_type = String(req.query.test_type)
    if (req.query.semester) query.semester = Number(req.query.semester)
    const rows = await Marks.find(query)
      .populate('student_id', 'full_name usn semester')
      .sort({ test_type: 1, 'student_id.usn': 1 })
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PATCH /api/marks/unpublish/:subject/:test_type
router.patch('/unpublish/:subject/:test_type', protect, allowRoles('faculty'), async (req, res) => {
  try {
    await Marks.updateMany(
      { faculty_id: fid(req), subject: String(req.params.subject), test_type: String(req.params.test_type) },
      { published: false }
    )
    res.json({ message: 'Marks unpublished (hidden from students)' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

