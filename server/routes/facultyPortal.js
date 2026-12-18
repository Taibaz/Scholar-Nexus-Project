const express = require('express')
const router = express.Router()
const Note = require('../models/Note')
const PYQ = require('../models/PYQ')
const Syllabus = require('../models/Syllabus')
const Announcement = require('../models/Announcement')
const Subject = require('../models/Subject')
const User = require('../models/User')
const { protect, allowRoles } = require('../middleware/auth')
const { badRequest } = require('../utils/http')

const facultyOnly = [protect, allowRoles('faculty')]

// GET /api/faculty/dashboard-stats
router.get('/dashboard-stats', ...facultyOnly, async (req, res) => {
  try {
    const id = req.user.id
    const me = await User.findById(id).select('subjects semesters')
    const semesters = me?.semesters?.length ? me.semesters : [1, 2, 3, 4, 5, 6]

    const [notes, pyq, syllabus, announcements, students] = await Promise.all([
      Note.countDocuments({ faculty_id: id }),
      PYQ.countDocuments({ faculty_id: id }),
      Syllabus.countDocuments({ faculty_id: id }),
      Announcement.countDocuments({ posted_by: id }),
      User.countDocuments({ role: 'student', status: 'approved', semester: { $in: semesters } }),
    ])

    res.json({
      uploads: { notes, pyq, syllabus },
      announcements,
      students,
      profile_complete: Boolean(me?.subjects?.length && me?.semesters?.length),
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/faculty/assigned-subjects — profile + admin-assigned subjects
router.get('/assigned-subjects', ...facultyOnly, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select('subjects semesters')
    const fromDb = await Subject.find({ faculty_id: req.user.id }).select('subject_name semester')
    const profileSubjects = me?.subjects || []
    const dbNames = fromDb.map(s => s.subject_name)
    const subjects = [...new Set([...profileSubjects, ...dbNames])].filter(Boolean).sort()
    const semesters = me?.semesters?.length
      ? [...me.semesters].sort((a, b) => a - b)
      : [...new Set(fromDb.map(s => s.semester))].filter(Boolean).sort((a, b) => a - b)
    res.json({ subjects, semesters: semesters.length ? semesters : [1, 2, 3, 4, 5, 6] })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/faculty/announcements — my posts
router.get('/announcements', ...facultyOnly, async (req, res) => {
  try {
    const rows = await Announcement.find({ posted_by: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/faculty/uploads/:type — notes | pyq | syllabus (own only)
router.get('/uploads/:type', ...facultyOnly, async (req, res) => {
  try {
    const type = String(req.params.type)
    const Model = { notes: Note, pyq: PYQ, syllabus: Syllabus }[type]
    if (!Model) return badRequest(res, 'Invalid type')
    const rows = await Model.find({ faculty_id: req.user.id }).sort({ createdAt: -1 })
    res.json(rows)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
