const express = require('express')
const router = express.Router()

const Timetable = require('../models/Timetable')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest, forbidden } = require('../utils/http')

// GET /api/timetable/:semester (all logged in; student locked to own)
router.get('/:semester', protect, async (req, res) => {
  try {
    const sem = Number(req.params.semester)
    if (!sem) return badRequest(res, 'Invalid semester')
    if (req.user.role === 'student' && Number(req.user.semester) !== sem) return forbidden(res, 'Access denied')

    const rows = await Timetable.find({ semester: sem }).sort({ date: 1, time: 1 })
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// POST /api/timetable (admin)
router.post('/', protect, allowRoles('admin'), async (req, res) => {
  try {
    const { semester, exam_type, subject, date, time, room, academic_year } = req.body
    const sem = Number(semester)
    const d = date ? new Date(date) : null
    if (!sem || !exam_type || !subject || !d || !time || !academic_year)
      return badRequest(res, 'Missing required fields')

    const row = await Timetable.create({
      semester: sem,
      exam_type: String(exam_type),
      subject: String(subject),
      date: d,
      time: String(time),
      room: room ? String(room) : '',
      academic_year: String(academic_year),
    })
    res.status(201).json({ message: 'Timetable entry added', entry: row })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

